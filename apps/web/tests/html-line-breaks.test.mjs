import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { bundleWithOwnedService } from "./helpers/esbuild-owned-bundle.mjs";

// Bundle the actual generator, resolving its production aliases without changing runtime imports.
const { result: bundled, lifecycle } = await bundleWithOwnedService({
  stdin: { contents: 'export * from "./lib/html-generators.ts"; export * from "./lib/workspace-formatters.ts";', resolveDir: fileURLToPath(new URL("../", import.meta.url)), loader: "ts" },
  tsconfig: fileURLToPath(new URL("../tsconfig.json", import.meta.url)),
  bundle: true, write: false, platform: "node", format: "esm",
});
const { generatedHtml, digestHtml, digestEmoji, escapeMultilineHtml, makeNews, makeSubmission, blankBookstore, displayLabelBackground, DISPLAY_LABELS } = await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString("base64")}`);

function fixture() {
  const bookstore = { ...blankBookstore(), id: 1, name: "테스트 책방", region: "테스트 지역" };
  const submission = { ...makeSubmission(1, "2026-06"), id: 2, news: [{ ...makeNews(3), title: "테스트 행사" }] };
  return { bookstore, submission, news: submission.news[0] };
}

test("HTML-LINES-01 all newline styles, blank lines, emoji and special characters", () => {
  assert.equal(escapeMultilineHtml('첫줄\r\n둘째\r셋째\n\n📚 & < > " \''), '첫줄<br>둘째<br>셋째<br><br>📚 &amp; &lt; &gt; &quot; &#039;');
  assert.equal(escapeMultilineHtml(""), "");
  assert.equal(escapeMultilineHtml("\n끝\n"), "<br>끝<br>");
});

test("HTML-LINES-02 actual generated body and every multiline value use explicit breaks", () => {
  const { bookstore, submission, news } = fixture();
  const fields = ["description", "scheduleText", "place", "fee", "applicationInfo"];
  for (const field of fields) news[field] = `${field} 첫줄\r\n둘째\n\n마지막`;
  news.extraFields = [{ id: 4, label: "추가", value: "extra 첫줄\r둘째" }];
  submission.monthlyNotice = "notice 첫줄\n둘째";
  for (const field of ["address", "hours", "phone", "introduction"]) bookstore[field] = `${field} 첫줄\n둘째`;
  bookstore.contacts = [{ id: 5, label: "담당", value: "contact 첫줄\n둘째" }];
  const html = generatedHtml(submission, bookstore);
  for (const field of fields) assert.ok(html.includes(`${field} 첫줄<br>둘째<br><br>마지막`));
  for (const field of ["address", "hours", "phone", "introduction", "notice", "extra", "contact"]) assert.ok(html.includes(`${field} 첫줄<br>둘째`));
  assert.ok(!html.includes("white-space:pre-line"));
});

test("HTML-LINES-03 literal HTML is escaped before converting newlines", () => {
  const { bookstore, submission, news } = fixture();
  news.description = '<script>alert("x")</script>\n<img src=x onerror=alert(1)>\n<br> &amp;';
  const html = generatedHtml(submission, bookstore);
  assert.ok(html.includes('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;<br>&lt;img src=x onerror=alert(1)&gt;<br>&lt;br&gt; &amp;amp;'));
  assert.ok(!html.includes("<script>"));
  assert.ok(!html.includes("<img src=x"));
});

test("HTML-LINES-04 preview and copy share body; captions convert but attributes and labels do not", () => {
  const { bookstore, submission, news } = fixture();
  news.description = "본문\n\n다음 문단 📚";
  news.title = "행사\n제목";
  news.links = [{ id: 6, label: "링크\n제목", url: "https://example.invalid/?a=1&b=2" }];
  news.images = [{ id: 7, name: "test.jpg", originalPath: "", previewPath: "", originalUrl: "", url: "https://example.invalid/test.jpg", caption: '사진\n설명 "📚"' }];
  const preview = generatedHtml(submission, bookstore, true);
  const copy = generatedHtml(submission, bookstore, false);
  const body = (html) => html.match(/<p style="margin:0 0 14px;line-height:1.8">(.*?)<\/p>/s)[1];
  assert.equal(body(preview), body(copy));
  assert.equal(body(copy), "본문<br><br>다음 문단 📚");
  assert.match(preview, /<figcaption[^>]*>사진<br>설명 &quot;📚&quot;<\/figcaption>/);
  assert.ok(preview.includes('alt="사진\n설명 &quot;📚&quot;"'));
  assert.ok(preview.includes("행사\n제목"));
  assert.ok(preview.includes("링크\n제목"));
  for (const attribute of preview.matchAll(/\b(?:alt|src|href)="([^"]*)"/g)) assert.ok(!attribute[1].includes("<br>"));
  assert.ok(copy.includes("<!-- IMAGE:"));
  assert.ok(!copy.includes("<figure"));
});

test("HTML-LINES-06 indentation and repeated spaces survive editors that collapse whitespace (#110)", () => {
  assert.equal(escapeMultilineHtml("- 1탄: 첫 문단\n\n- 2탄: 문단 안에서\n  들여쓰기와  연속 공백"),
    "- 1탄: 첫 문단<br><br>- 2탄: 문단 안에서<br>&nbsp;&nbsp;들여쓰기와 &nbsp;연속 공백");
  assert.equal(escapeMultilineHtml("단어 사이 한 칸"), "단어 사이 한 칸");
  assert.equal(escapeMultilineHtml("a   b"), "a &nbsp;&nbsp;b");
  assert.equal(escapeMultilineHtml("\t탭"), "&nbsp;&nbsp;&nbsp;&nbsp;탭");
  assert.equal(escapeMultilineHtml(' "<인용>"  & '), '&nbsp;&quot;&lt;인용&gt;&quot; &nbsp;&amp; ');
  const { bookstore, submission, news } = fixture();
  news.description = "  들여쓴 문단\n\n둘째  문단";
  const body = (html) => html.match(/<p style="margin:0 0 14px;line-height:1.8">(.*?)<\/p>/s)[1];
  const preview = generatedHtml(submission, bookstore, true);
  const copy = generatedHtml(submission, bookstore, false);
  assert.equal(body(preview), body(copy));
  assert.equal(body(copy), "&nbsp;&nbsp;들여쓴 문단<br><br>둘째 &nbsp;문단");
  // A plain single space never becomes &nbsp;, so long text still wraps by width.
  assert.ok(!body(copy).includes("들여쓴&nbsp;문단"));
});

test("HTML-LINES-05 generation never mutates source and the digest shows a one-line excerpt (#111)", () => {
  const { bookstore, submission, news } = fixture();
  news.description = "원본\r\n보존\n";
  news.title = "제목\n보존";
  submission.status = "completed";
  const before = structuredClone({ bookstore, submission });
  generatedHtml(submission, bookstore, false);
  generatedHtml(submission, bookstore, true);
  const digest = digestHtml([submission], [bookstore], "2026-06");
  assert.deepEqual({ bookstore, submission }, before);
  assert.ok(digest.includes("제목\n보존"));
  assert.ok(digest.includes(">원본 보존</p>"));
  assert.ok(!digest.includes("<br>"));
});

test("HTML-DIGEST-01 newsletter layout keeps order, hierarchy, optional date and excerpt (#111)", () => {
  const make = (id, name, region, news) => ({
    bookstore: { ...blankBookstore(), id, name, region },
    submission: { ...makeSubmission(id, "2026-12"), id: id * 10, bookstoreId: id, status: "completed", news },
  });
  const a = make(2, "둘째 <책방>", "강릉", [
    { ...makeNews(1), title: "긴 소개", description: `${"가".repeat(79)}📚끝\n\n다음 문단`, scheduleText: "", dates: ["2026-12-27", "2027-01-03"] },
    { ...makeNews(2), title: "날짜 없음", description: "" },
    { ...makeNews(3), title: "빠지는 소식", includeInDigest: false },
  ]);
  a.bookstore.address = "강원 강릉시\n교동 1-2  2층";
  const b = make(1, "첫째 책방", "", [{ ...makeNews(4), title: "짧은 소개", description: "  들여쓴\n소개  " }]);
  const draft = make(3, "작성 중", "속초", [{ ...makeNews(5), title: "안 보임" }]);
  draft.submission.status = "draft";
  const html = digestHtml([a.submission, b.submission, draft.submission], [b.bookstore, a.bookstore, draft.bookstore], "2026-12");
  // Caller order wins over bookstore id order; drafts and excluded news stay out.
  assert.ok(html.indexOf("둘째 &lt;책방&gt;") < html.indexOf("첫째 책방"));
  assert.ok(!html.includes("작성 중") && !html.includes("빠지는 소식"));
  assert.equal((html.match(/<h1 /g) || []).length, 1);
  assert.match(html, /<h1[^>]*><span style="display:block;[^"]*">지관서가가 전해주는<\/span>동네책방 2026년 12월 소식<\/h1>/);
  assert.match(html, /<h1 style="[^"]*Noto Serif KR/, "serif headings");
  // B9: the title shrinks with the viewport so "동네책방 YYYY년 M월 소식" stays one line on phones; editors without clamp() keep a phone-safe fallback.
  assert.match(html, /<h1 style="[^"]*font-size:1\.45em;font-size:clamp\(1\.2em, 6\.2vw, 1\.7em\)/);
  assert.equal((html.match(/<h2 /g) || []).length, 2);
  assert.equal((html.match(/<h3 /g) || []).length, 3);
  // Within one bookstore, every news item after the first is separated by a dashed line.
  assert.equal((html.match(/border-top:1px dashed/g) || []).length, 1);
  assert.ok(html.slice(html.indexOf("둘째 &lt;책방&gt;</h2>"), html.indexOf("긴 소개")).includes('<div style="margin:14px 0 0;"><table'), "first item has no divider");
  // Magazine layout: a contents line in bookstore order and one running number per news item.
  assert.ok(html.includes(">이번 호의 책방 · 둘째 &lt;책방&gt; · 첫째 책방</p>"));
  assert.deepEqual([...html.matchAll(/color:#c9a97f">(\d+)</g)].map((match) => match[1]), ["01", "02", "03"]);
  assert.ok(html.includes(">JIGWANSEOGA · 2026.12</p>"));
  // The address sits on one line right under the bookstore name; region is the fallback.
  assert.ok(html.includes(">둘째 &lt;책방&gt;</h2>\n    <p style=\"margin:2px 0 0;font-size:.88em;color:#7a5f45\">강원 강릉시 교동 1-2 2층</p>"));
  assert.ok(html.includes('<span aria-hidden="true">📚</span> 긴 소개</h3>'), "default emoji");
  assert.ok(html.includes(">첫째 책방</h2>\n    <div"), "no empty address line");
  // 80 code points then an ellipsis; the emoji is not split, newlines collapse to spaces.
  assert.ok(html.includes(`>${"가".repeat(79)}📚…</p>`));
  assert.ok(html.includes(">들여쓴 소개</p>"));
  assert.ok(html.includes(">📅 12월 27일, 2027년 1월 3일</span>"), "dates are emphasized as a chip");
  const noDate = html.slice(html.indexOf(">날짜 없음</h3>"), html.indexOf("첫째 책방</h2>"));
  assert.ok(!noDate.includes("📅") && !noDate.includes("<p"), "no empty date or excerpt paragraphs");
  assert.ok(!html.includes("<br>") && !/width:\s*\d{3,}px(?!;margin)/.test(html.replace("max-width:760px", "")), "no fixed widths that force horizontal scroll");
  assert.match(digestHtml([], [], "2026-12"), /포함된 소식이 없습니다/);
});

test("HTML-DIGEST-02 each news title gets a fitting emoji from simple keyword rules (#111)", () => {
  assert.equal(digestEmoji("12월 휴무 안내"), "📢");
  assert.equal(digestEmoji("그림책 읽기 모임"), "🧸");
  assert.equal(digestEmoji("작가와의 만남: 바다를 쓰는 사람들"), "✍️");
  assert.equal(digestEmoji("연말 낭독회"), "📖");
  assert.equal(digestEmoji("사진전 오프닝"), "🖼️");
  assert.equal(digestEmoji("12월 소식", "작은 콘서트가 열립니다"), "🎵");
  assert.equal(digestEmoji("자동차 없는 날"), "📚", "a bare 차 does not mean tea");
  assert.equal(digestEmoji("아이디어 나눔"), "📚");
  assert.equal(digestEmoji(""), "📚");
});

test("HTML-LINES-07 the owned native bundler closes before test registration", () => {
  assert.deepEqual(lifecycle, { services: 1, closed: 1 });
});

test("HTML-LABEL-01 closed labels use the gray badge while others keep the brand color", () => {
  assert.deepEqual(DISPLAY_LABELS.map((label) => [label, displayLabelBackground(label)]), [["신청 중", "#8e735b"], ["신청 마감", "#6f6f6f"], ["행사 종료", "#6f6f6f"], ["신규 모집", "#8e735b"], ["상시 운영", "#8e735b"]]);
  assert.equal(displayLabelBackground("알 수 없음"), "#8e735b");
  const { bookstore, submission, news } = fixture();
  news.displayLabel = "행사 종료";
  const preview = generatedHtml(submission, bookstore, true);
  assert.match(preview, /background:#6f6f6f;color:#fff;font-size:12px;vertical-align:middle">행사 종료<\/span>/);
  assert.equal(generatedHtml(submission, bookstore, false).match(/<h2[^]*?<\/h2>/)[0], preview.match(/<h2[^]*?<\/h2>/)[0]);
  news.displayLabel = '<b>"x"</b>';
  assert.ok(generatedHtml(submission, bookstore).includes("&lt;b&gt;&quot;x&quot;&lt;/b&gt;</span>"));
});
