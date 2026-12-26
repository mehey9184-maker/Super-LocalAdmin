import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../src/components/ControlCenterShell.tsx',import.meta.url),'utf8');
const fixture = readFileSync(new URL('admin-shop-restriction-preview.html',import.meta.url),'utf8');

test('Rider Review is directly below Shop Review and has no navigable module key',()=>{
 const list = source.split('const CONTROL_CENTER_MODULES:')[1].split('const ModuleButton')[0];
 assert.match(list,/label: 'Shop Review', icon: ClipboardCheck, enabled: true, key: 'shops' \},\s*\/\/[^\n]*\n\s*\{ label: 'Rider Review', icon: Bike, enabled: false, lockedReason: 'Coming later · Pickup-only pilot' \}/);
 assert.match(source,/\.\.\.CONTROL_CENTER_MODULES\.slice\(1,3\)/);
 assert.match(source,/if \(module\.enabled && module\.key\)/);
 assert.doesNotMatch(source,/<RiderReviewQueue|label: 'Rider Review', icon: Bike, enabled: true/);
});
test('locked explanation and lock icon remain visible in the compact mobile navigation',()=>{
 assert.match(source,/disabled=\{!module.enabled\}/);
 assert.match(source,/!module.enabled && \(!compact \|\| module.lockedReason\)/);
 assert.match(source,/\{module.lockedReason \?\? 'Backend not enabled'\}/);
 assert.match(source,/<LockKeyhole aria-hidden="true"/);
 assert.match(source,/title=\{module.enabled \? module.label :/);
});
test('static rehearsal shows disabled Rider Review and explains the lock',()=>{
 assert.match(fixture,/class="locked-nav"[^>]*disabled/);
 assert.match(fixture,/Rider Review/);
 assert.match(fixture,/Coming later · Pickup-only pilot/);
 assert.doesNotMatch(fixture,/<script\b|<form\b/);
});
