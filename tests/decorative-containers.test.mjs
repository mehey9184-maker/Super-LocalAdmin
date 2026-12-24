import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("src/components/OwnerOverview.tsx keeps static content without the redundant frame", () => {
  const source = readFileSync(new URL("../src/components/OwnerOverview.tsx", import.meta.url), "utf8");
  assert.ok(source.includes("self-center px-3 py-1 text-sm font-semibold"));
  assert.ok(!source.includes("rounded-xl bg-slate-50 p-3 text-sm font-semibold"));
});

test("src/components/ControlCenterShell.tsx keeps static content without the redundant frame", () => {
  const source = readFileSync(new URL("../src/components/ControlCenterShell.tsx", import.meta.url), "utf8");
  assert.ok(source.includes("mx-4 mt-4 flex items-center gap-3 px-3 py-2"));
  assert.ok(!source.includes("mx-4 mt-4 flex items-center gap-3 rounded-md border border-emerald-400/20 bg-emerald-400/10 px-3 py-3"));
});
