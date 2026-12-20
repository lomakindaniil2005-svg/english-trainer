import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../../migrations/20261220_pre_a1_c2_dialogue_coverage.sql", import.meta.url),
  "utf8"
);

test("Pre-A1 sample name is explicit because answers are checked deterministically", () => {
  assert.match(migration, /представься, используя учебное имя Alex/i);
  assert.match(migration, /'Hello! My name is Alex\.'/);
  assert.match(migration, /'Hi! I’m Alex\.'/);
});
