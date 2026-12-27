import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("merged Testnet branch cleanup is exact-SHA and open-PR guarded", async () => {
  const source = await readFile(
    new URL("../.github/workflows/delete-merged-pr-branch.yml", import.meta.url),
    "utf8",
  );
  assert.match(source, /types:\s*\[closed\]/);
  assert.match(source, /github\.event\.pull_request\.merged == true/);
  assert.match(source, /contents:\s*write/);
  assert.match(source, /pull-requests:\s*read/);
  assert.match(source, /pr\.head\.repo\.full_name !== fullName/);
  assert.match(source, /pr\.head\.ref === context\.payload\.repository\.default_branch/);
  assert.match(source, /current\.protected \|\| current\.commit\.sha !== pr\.head\.sha/);
  assert.match(source, /github\.rest\.pulls\.list/);
  assert.match(source, /if \(stillReferenced\)/);
  assert.match(source, /github\.rest\.git\.deleteRef/);
  assert.match(source, /heads\/\$\{pr\.head\.ref\}/);
});
