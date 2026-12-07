import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
  // Staging validates the scalar response without exposing the body.
  assert.match(workflow, /--output "\$body"/);
  assert.match(workflow, /trap 'rm -f -- "\$body"' EXIT/);
  assert.doesNotMatch(workflow, /cat "\$body"/);
  assert.equal((workflow.match(/--max-time 30/g) || []).length, 2);
});

test("KEEPALIVE-03 staging is required, pinned to staging and never uses privileged keys", () => {
  assert.match(workflow, /secrets\.STAGING_SUPABASE_PUBLISHABLE_KEY/);
  assert.doesNotMatch(workflow, /Staging keepalive skipped/);
  assert.match(workflow, /"\$STAGING_SUPABASE_URL" != "https:\/\/kriyjyyudngtibrtkylf\.supabase\.co"/);
  assert.doesNotMatch(workflow, /kdigttaghqubfjsmbngl/);
  assert.doesNotMatch(workflow, /SUPABASE_(?:SECRET|SERVICE_ROLE)_KEY|service_role/i);
});

test("KEEPALIVE-04 only GET requests are sent", () => {
  assert.doesNotMatch(workflow, /(?:-X|--request)\s+(?:POST|PUT|PATCH|DELETE)\b/i);
  assert.doesNotMatch(workflow, /--data|-d\s/);
});

test("KEEPALIVE-05 intentional failure job cannot start either external probe", () => {
  const checks = workflow.slice(workflow.indexOf("\njobs:"), workflow.indexOf("\n  notification-test:"));
  const simulation = workflow.slice(workflow.indexOf("\n  notification-test:"));
  assert.match(checks, /production:[\s\S]*?if: github\.event_name == 'schedule' \|\| inputs\.mode == 'checks'\n/);
  assert.match(checks, /staging:[\s\S]*?if: github\.event_name == 'schedule' \|\| inputs\.mode == 'checks' \|\| inputs\.mode == 'staging_only'\n/);
  assert.doesNotMatch(checks, /test_failure_notification/);
  assert.match(simulation, /github\.event_name == 'workflow_dispatch' && inputs\.mode == 'test_failure_notification'/);
  assert.match(simulation, /permissions: \{\}/);
  assert.match(simulation, /exit 1/);
  assert.doesNotMatch(simulation, /curl|https?:\/\/|secrets\.|uses:/);
});

test("KEEPALIVE-06 staging shell passes only a confirmed DB read; mock transport", async t => {
  const staging = workflow.split("\n  staging:\n")[1].split("\n  notification-test:")[0];
  const script = staging.split("        run: |\n")[1].split("\n").map(l => l.replace(/^ {10}/, "")).join("\n");
  const dir = await mkdtemp(join(tmpdir(), "keepalive-unit-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const bin = join(dir, "curl");
  await writeFile(bin, `#!/bin/bash
[[ "$*" == *' https://kriyjyyudngtibrtkylf.supabase.co/rest/v1/rpc/staging_workspace_readable' ]] || exit 67
while [[ "$#" -gt 0 ]]; do
  if [[ "$1" == --output ]]; then shift; printf '%s' "$MOCK_BODY" > "$1"; fi
  shift
done
printf '%s' "$MOCK_STATUS"
exit "$MOCK_EXIT"
`, { mode: 0o700 });
  for (const [name, status, body, result, envOverride = {}] of [
    ["actual read signal", "200", "true", 0],
    ["permission denied", "401", '{"code":"42501"}', 1],
    ["forbidden", "403", "true", 1],
    ["rate limit", "429", "true", 1],
    ["server down", "503", "true", 1],
    ["transport timeout", "000", "", 1, { MOCK_EXIT: "28" }],
    ["missing marker", "200", "false", 1],
    ["wrong type", "200", '"true"', 1],
    ["empty", "200", "", 1],
    ["multiple values", "200", "true true", 1],
    ["malformed", "200", "<html>PRIVATE_RESPONSE_SENTINEL</html>", 1],
    ["no key", "200", "true", 1, { STAGING_SUPABASE_PUBLISHABLE_KEY: "" }],
    ["wrong target", "200", "true", 1, { STAGING_SUPABASE_URL: "https://invalid.example" }],
  ]) {
    const r = spawnSync("bash", ["-e", "-o", "pipefail", "-c", script], {
      encoding: "utf8",
      env: { PATH: dir + ":" + process.env.PATH, RUNNER_TEMP: dir, MOCK_BODY: body,
        MOCK_STATUS: status, MOCK_EXIT: "0", STAGING_SUPABASE_URL: "https://kriyjyyudngtibrtkylf.supabase.co",
        STAGING_SUPABASE_PUBLISHABLE_KEY: "KEY_SENTINEL", ...envOverride },
    });
    assert.equal(r.status, result, name + ": " + r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout + r.stderr, /KEY_SENTINEL|PRIVATE_RESPONSE_SENTINEL/);
  }
});
