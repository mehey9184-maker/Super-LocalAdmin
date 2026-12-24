import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as nodeModule from 'node:module';

const read = path => readFileSync(new URL('../'+path, import.meta.url), 'utf8');
// Exercise the real API wrapper with only the Firebase/config/network boundaries replaced.
const key = Symbol.for('localeats.admin.contract.fixture');
let source = read('src/services/adminApi.ts')
  .replace("import { getLocalEatsApiBaseUrl } from '../config/runtimeConfig';", "const getLocalEatsApiBaseUrl = () => 'https://fixture.invalid';")
  .replace("import { getAdminAuth } from './adminAuth';", "const getAdminAuth = () => globalThis[Symbol.for('localeats.admin.contract.fixture')].auth;");
source = nodeModule.stripTypeScriptTypes ? nodeModule.stripTypeScriptTypes(source) :
  (await import('esbuild')).transformSync(source, {loader:'ts', format:'esm'}).code;
const {adminApi, AdminApiError} = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const account = uid => ({uid, getIdToken: async () => 'fixture-token'});
const ok = payload => new Response(JSON.stringify(payload), {status:200,headers:{'content-type':'application/json'}});
const admin = uid => ({uid,email:null,role:'super_admin'});
const run = async (fetcher, callback) => {
  const oldFetch = globalThis.fetch;
  globalThis[key] = {auth:{currentUser:account('owner-a')}};
  globalThis.fetch = fetcher;
  try { await callback(globalThis[key].auth); }
  finally { delete globalThis[key];globalThis.fetch = oldFetch; }
};

test('getMe accepts only the authenticated super_admin identity and valid response', async () => {
  for (const bad of [{}, {success:false,admin:admin('owner-a')},
    {success:true,admin:admin('owner-b')},
    {success:true,admin:{...admin('owner-a'),role:'customer'}},
    {success:true,admin:{...admin('owner-a'),email:42}},
    {success:true,admin:{...admin('owner-a'),owner_overview_enabled:'true'}}]) {
    await run(async()=>ok(bad), async () => assert.rejects(adminApi.getMe(), AdminApiError));
  }
  await run(async()=>ok({success:true,admin:admin('owner-a')}), async () =>
    assert.deepEqual(await adminApi.getMe(),admin('owner-a')));
});

test('late success or denial from a previous account cannot be attributed to the current account', async () => {
  for (const response of [ok({success:true,admin:admin('owner-a')}),
    new Response('{}',{status:403,headers:{'content-type':'application/json'}})]) {
    let release;
    let requestStarted;
    const started=new Promise(resolve=>requestStarted=resolve);
    await run(async()=>{requestStarted();return new Promise(resolve=>release=resolve)},async auth=>{
      const pending=adminApi.getMe();
      await started;
      auth.currentUser=account('owner-b');
      release(response);
      await assert.rejects(pending, error => error instanceof AdminApiError && error.status===null);
    });
  }
});

test('aborted shop reads cannot start a fetch after the token wait',async()=>{
  let fetchCount=0,release;
  await run(async()=>{fetchCount++;return ok({success:true,shops:[],pagination:{limit:25,offset:0,returned:0}})}, async auth=>{
    auth.currentUser.getIdToken=()=>new Promise(resolve=>release=resolve);
    const controller=new AbortController();
    const pending=adminApi.listShops({},controller.signal);
    controller.abort();
    release('fixture-token');
    await assert.rejects(pending);
    assert.equal(fetchCount,0);
  });
});

test('shop reads forward the request signal; current-session server denial is still authoritative',async()=>{
 const signal=new AbortController().signal;
 const denied=new Response('{}',{status:403,headers:{'content-type':'application/json'}});
 await run(async(_path,init)=>{assert.equal(init.signal,signal);return denied},async()=>{
   await assert.rejects(adminApi.getShop('shop-a',signal),e=>e instanceof AdminApiError&&e.status===403);
 });
});

test('shop module cleans up requests on unmount; stale mutations have no UI side effects',()=>{
 const queue=read('src/components/ShopReviewQueue.tsx');
 assert.match(queue,/listController\.current\?\.abort\(\)/);
 assert.match(queue,/detailController\.current\?\.abort\(\)/);
 assert.match(queue,/return \(\) => \{[\s\S]*?listController\.current\?\.abort\(\)[\s\S]*?detailController\.current\?\.abort\(\)/);
 assert.match(queue,/await adminApi\.transitionShopApproval\(shop\.id, transition\);[\s\S]*?if \(!isCurrent\(\)\) return 'error';/);
 assert.match(read('src/App.tsx'), /onAuthorizationFailure=\{\(status\) => handleAuthorizationFailure\(status, access\.sequence\)\}/);
});

test('active admin no longer loads unused Leaflet CSS',()=>assert.doesNotMatch(read('index.html'),/leaflet/));

test('shop approval actions are centralized with the exact existing state matrix', async()=>{
 const queue=read('src/components/ShopReviewQueue.tsx');
 const detail=read('src/components/ShopReviewDetail.tsx');
 assert.match(queue,/from '\.\.\/services\/shopApprovalRules'/);
 assert.match(detail,/from '\.\.\/services\/shopApprovalRules'/);
 const rules=read('src/services/shopApprovalRules.ts').replace(/^import type .*;$/m,'');
 const js=nodeModule.stripTypeScriptTypes?nodeModule.stripTypeScriptTypes(rules):(await import('esbuild')).transformSync(rules,{loader:'ts',format:'esm'}).code;
 const {getAvailableActions,isAllowedTransition}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
 const matrix={pending:['approve','reject'],approved:['suspend'],rejected:['approve'],suspended:['reinstate']};
 for (const [status,expected] of Object.entries(matrix)) {
   assert.deepEqual([...getAvailableActions(status)],expected);
   for(const action of ['approve','reject','suspend','reinstate'])assert.equal(isAllowedTransition(status,action),expected.includes(action));
 }
});
