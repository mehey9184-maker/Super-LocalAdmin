import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const preview = new URL('admin-shop-restriction-preview.html',import.meta.url);
test('shop restriction rehearsal is isolated and has no live actions',()=>{
 const html=readFileSync(preview,'utf8');
 assert.match(html,/Fictional records · Read-only preview/);
 assert.doesNotMatch(html,/<script\b|<form\b|\bfetch\s*\(|https?:\/\/|src\s*=|\baction\s*=/i);
 assert.match(html,/No approval or suspension changes are made/);
});
test('shop suspension detail is separate, reason is explicit, nav returns to list',()=>{
 const html=readFileSync(preview,'utf8');
 assert.match(html,/href="#suspended"/);
 assert.match(html,/id="suspended"[^>]*class="detail-page"/);
 assert.match(html,/Why this shop is suspended/);
 assert.match(html,/An updated food safety document is required/);
 assert.match(html,/href="#shops"/);
 assert.match(html,/#suspended:target[\s\S]*?display:\s*block/);
 assert.match(html,/\.avatar\.suspended\s*\{[^}]*border-color:\s*#b91c1c/);
});
test('unknown reason remains unknown and not invented',()=>{
 const html=readFileSync(preview,'utf8');
 assert.match(html,/href="#suspended-no-reason"/);
 assert.match(html,/Reason not available/);
 assert.match(html,/No reason has been supplied/);
});

test('owner notice is a separate preview of shareable reason and next step',()=>{
 const html=readFileSync(preview,'utf8');
 assert.match(html,/href="#owner-notice"/);
 const notice=html.split('id="owner-notice"')[1].split('id="shops"')[0];
 assert.match(notice,/Your shop is suspended/);
 assert.match(notice,/Why this happened/);
 assert.match(notice,/What to do next/);
 assert.match(notice,/An updated food safety document is required/);
 assert.doesNotMatch(notice,/admin notes|internal note|Owner ID|phone/);
});
