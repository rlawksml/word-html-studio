import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const workflow = await readFile(new URL("../../../.github/workflows/supabase-keepalive.yml", import.meta.url), "utf8");

test("KEEPALIVE-01 runs every 8 hours and on demand with read-only permissions (#69)", () => {
  assert.match(workflow, /cron: "17 \*\/8 \* \* \*"/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /permissions:\s*\n\s+contents: read/);
  assert.match(workflow, /timeout-minutes: 5/);
});

test("KEEPALIVE-02 production uses the current v11 address and discards the response body", () => {
  assert.match(workflow, /HEALTH_URL: https:\/\/bookstore-news-studio-v11\.rlawksml\.workers\.dev\/api\/workspace/);
  assert.doesNotMatch(workflow, /chatgpt\.site/);
  assert.equal((workflow.match(/--output \/dev\/null/g) || []).length, 1);
  // Staging keeps the body only to read an error code, never prints it, and deletes it.
  assert.match(workflow, /--output "\$body"/);
  assert.match(workflow, /rm -f "\$body"/);
  assert.doesNotMatch(workflow, /cat "\$body"/);
  assert.equal((workflow.match(/--max-time 30/g) || []).length, 2);
});

test("KEEPALIVE-03 staging is optional, pinned to the staging project and never uses secret keys", () => {
  assert.match(workflow, /secrets\.STAGING_SUPABASE_PUBLISHABLE_KEY/);
  assert.match(workflow, /Staging keepalive skipped/);
  assert.match(workflow, /"\$STAGING_SUPABASE_URL" != "https:\/\/kriyjyyudngtibrtkylf\.supabase\.co"/);
  assert.doesNotMatch(workflow, /kdigttaghqubfjsmbngl/);
  assert.doesNotMatch(workflow, /SUPABASE_(?:SECRET|SERVICE_ROLE)_KEY|service_role/i);
});

test("KEEPALIVE-04 only GET requests are sent", () => {
  assert.doesNotMatch(workflow, /(?:-X|--request)\s+(?:POST|PUT|PATCH|DELETE)\b/i);
  assert.doesNotMatch(workflow, /--data|-d\s/);
});
