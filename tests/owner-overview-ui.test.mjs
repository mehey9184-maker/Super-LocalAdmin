import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('owner overview only enabled by verified server capability and original review retained',()=>{
 const s=read('src/components/ControlCenterShell.tsx');
 assert.match(s,/admin\.owner_overview_enabled === true/);
 assert.match(s,/<OwnerOverview/);
 assert.match(s,/label: 'Shop Review', icon: ClipboardCheck, enabled: true, key: 'shops'/);
 assert.match(s,/label: 'Rider Review', icon: Bike, enabled: false/);
});
test('owner overview uses one explicit bounded period read and does not fabricate registration or sales numbers',()=>{
 const api=read('src/services/adminApi.ts');assert.match(api,/\/api\/v1\/admin\/overview/);
 const c=read('src/components/OwnerOverview.tsx');assert.match(c,/AbortController/);assert.match(c,/Not recorded/);assert.match(c,/Profile records/);assert.match(c,/Approved active shops/);assert.match(c,/Pickup orders created/);
 assert.doesNotMatch(c,/localStorage|setInterval|Math\.random|fake|sample/i);
});
test('account growth uses manual owner-enabled bounded read and does not refetch with chart period',()=>{
 const api=read('src/services/adminApi.ts'),s=read('src/components/OwnerOverview.tsx');
 assert.match(api,/\/api\/v1\/admin\/account-growth/);
 assert.match(s,/if\(!growthEnabled\|\|!client\.getAccountGrowth\|\|growthBusy\)return/);
 assert.match(s,/onClick=\{\(\)=>void refreshGrowth\(\)\}/);
 assert.match(s,/signup_series\.slice\(-days\)/);
});
