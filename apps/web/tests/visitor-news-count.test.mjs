import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const { visitorNewsCount, visitorNewsCountNote } = await import("../lib/visitor-news-count.ts");
const entry = (...months) => ({ items: months.map((month) => ({ submission: { month } })) });

test("VISITOR-COUNT-01 total keeps every visible item and splits this month vs other months (#112)", () => {
  // 42 published in November + 7 earlier issues whose dates touch November (8월 2, 9월 1, 10월 4).
  const entries = [entry(...Array(40).fill("2026-11"), "2026-08", "2026-08"), entry("2026-11", "2026-11", "2026-09", "2026-10", "2026-10", "2026-10", "2026-10")];
  const count = visitorNewsCount(entries, "2026-11");
  assert.deepEqual(count, { total: 49, published: 42, otherMonths: 7 });
  assert.equal(count.published + count.otherMonths, count.total);
  assert.equal(visitorNewsCountNote(count, "2026-11"), "11월호 42 · 다른 달 소식 중 11월 일정 7");
});

test("VISITOR-COUNT-02 no note without other-month items, for empty months or invalid months", () => {
  assert.equal(visitorNewsCountNote(visitorNewsCount([entry("2026-12", "2026-12")], "2026-12"), "2026-12"), "");
  assert.deepEqual(visitorNewsCount([], "2026-12"), { total: 0, published: 0, otherMonths: 0 });
  assert.equal(visitorNewsCountNote({ total: 3, published: 1, otherMonths: 2 }, "abcd-ef"), "");
  assert.equal(visitorNewsCountNote({ total: 2, published: 0, otherMonths: 2 }, "2027-01"), "1월호 0 · 다른 달 소식 중 1월 일정 2");
});

test("VISITOR-COUNT-03 the visitor hero uses the shared count and shows the note only when present", async () => {
  const source = await readFile(new URL("../components/organisms/VisitorWorkspace.tsx", import.meta.url), "utf8");
  assert.match(source, /const newsCount = visitorNewsCount\(publicEntries, month\)/);
  assert.match(source, /\{newsCountNote && <p className="visitor-kpi-note">\{newsCountNote\}<\/p>\}/);
  // The count stays month-wide; search and day filters do not change it.
  assert.doesNotMatch(source, /visitorNewsCount\(filteredEntries/);
});
