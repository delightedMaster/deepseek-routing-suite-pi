import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { aggregate, parseCsv, report } from "./pipeline.js";

test("parses quotes and normalizes records", () => {
  assert.deepEqual(parseCsv('team,owner,points\n Core ,"Doe, Jane",3\nWeb,Bob,2\nCore,Ana,4\n'), [
    { team: "Core", owner: "Doe, Jane", points: 3 },
    { team: "Web", owner: "Bob", points: 2 },
    { team: "Core", owner: "Ana", points: 4 },
  ]);
});

test("aggregates and writes deterministic output", async () => {
  assert.deepEqual(aggregate([{ team: "Web", points: 2 }, { team: "Core", points: 3 }]), { Core: 3, Web: 2 });
  const dir = await mkdtemp(join(tmpdir(), "pipeline-eval-"));
  try {
    const input = join(dir, "in.csv");
    const output = join(dir, "out.json");
    await writeFile(input, "team,owner,points\nWeb,Bob,2\nCore,Ana,3\n");
    await report(input, output);
    assert.equal(await readFile(output, "utf8"), '{\n  "Core": 3,\n  "Web": 2\n}\n');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
