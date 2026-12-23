import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('admin modules load on demand; session aggregate cache is owner-scoped and never persistent',()=>{
 const shell=read('src/components/ControlCenterShell.tsx');
 assert.match(shell,/lazy\(\(\)=>import\('\.\/OwnerOverview'\)/);
 assert.match(shell,/createOwnerViewCache\(\),\[admin\.uid\]/);
 assert.match(shell,/overviewCache\.clear\(\)/);
 const c=read('src/components/OwnerOverview.tsx');assert.match(c,/document\.visibilityState/);assert.match(c,/overviewCache\.isFresh/);assert.match(c,/Last verified/);assert.doesNotMatch(c,/setInterval|localStorage|sessionStorage/);
});
test('selective directory reads supported only by paired server capability; details requested on selection',()=>{
 const shell=read('src/components/ControlCenterShell.tsx');assert.match(shell,/user_directory_summaries_enabled===true/);
 const d=read('src/components/UserDirectory.tsx');assert.match(d,/listUserSummaries/);assert.match(d,/searchUserSummaries/);assert.match(d,/getUserDetails/);assert.match(d,/detailController/);
 const api=read('src/services/adminApi.ts');assert.match(api,/view: 'summary'/);assert.match(api,/\/api\/v1\/admin\/users\/details/);
});
