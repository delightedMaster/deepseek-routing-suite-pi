import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { TaskStore } from "./store.js";

test("persists tasks and treats absent file as empty", async () => {
  const dir = await mkdtemp(join(tmpdir(), "store-eval-"));
  try {
    const path = join(dir, "tasks.json");
    const empty = await TaskStore.load(path);
    assert.deepEqual(empty.all(), []);
    empty.add("ship");
    empty.complete(1);
    await empty.save(path);
    const loaded = await TaskStore.load(path);
    assert.deepEqual(loaded.all(), [{ id: 1, title: "ship", done: true }]);
    assert.equal(loaded.add("next").id, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
