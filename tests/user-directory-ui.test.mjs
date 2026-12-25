import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=(p)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('directory opens only with server capability, original shop review and rider lock retained',()=>{
 const s=read('src/components/ControlCenterShell.tsx');
 assert.match(s,/admin\.user_directory_enabled === true/);
 assert.match(s,/label: 'Users'/);
 assert.match(s,/<UserDirectory/);
 assert.match(s,/label: 'Shop Review', icon: ClipboardCheck, enabled: true, key: 'shops'/);
 assert.match(s,/label: 'Rider Review', icon: Bike, enabled: false/);
});
test('directory uses bounded one-page retrieval and private exact search with no persistence',()=>{
 const a=read('src/services/adminApi.ts');
 assert.match(a,/\/api\/v1\/admin\/users/);
 assert.match(a,/\/api\/v1\/admin\/users\/search/);
 assert.match(a,/method: 'POST'/);
 assert.match(a,/cache: 'no-store'/);
 const s=read('src/components/UserDirectory.tsx');
 assert.match(s,/Not recorded/); assert.match(s,/Last sign-in/);
 assert.match(s,/onAuthorizationFailure/); assert.match(s,/AbortController/);
 assert.doesNotMatch(s,/localStorage|sessionStorage|setInterval|passwordReset|refund/);
});
test('account directory concentrates detailed fields in a read-only account view',()=>{
 const s=read('src/components/UserDirectory.tsx');
 assert.match(s,/<dialog/);assert.match(s,/Account details/);
 assert.match(s,/Password recovery is self-service/);
 assert.doesNotMatch(s,/Send password reset|Confirm block|refund/i);
});
