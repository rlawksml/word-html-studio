import type { Bookstore, LabeledLink, Submission } from "@/lib/workspace-types";
import { escapeHtml, escapeMultilineHtml, formatMonth, newsImageFilename, safeHref } from "@/lib/workspace-formatters";
import { formatNewsDate } from "@/lib/news-date-selection";
import { formatNewsSchedule } from "@/lib/news-schedule";

// 마감·종료 라벨은 진행 중 소식과 구분되도록 회색으로 표시합니다. 회색은 흰 글자 대비 약 5:1입니다.
const CLOSED_DISPLAY_LABELS = new Set(["신청 마감", "행사 종료"]);
export const displayLabelBackground = (label: string) => CLOSED_DISPLAY_LABELS.has(label) ? "#6f6f6f" : "#8e735b";

/** 외부 HTML 편집기에 그대로 붙여넣을 수 있는 책방별 inline CSS HTML을 만듭니다. */
export function generatedHtml(submission: Submission, bookstore: Bookstore, includePreviewImages = false) {
  const sections = submission.news.map((news, newsIndex) => {
    const images = news.images.map((image, imageIndex) => {
      const filename = newsImageFilename(submission.month, bookstore.name, newsIndex, imageIndex, news.title, image.name);
      // 미리보기에는 공개 축소 이미지를 넣고, 다운로드 HTML에는 편집자가 교체할 파일명 표식을 남깁니다.
      if (includePreviewImages) return `<figure style="max-width:700px;margin:20px auto;text-align:center"><img src="${escapeHtml(image.url)}" alt="${escapeHtml(image.caption || news.title)}" style="display:block;width:auto;max-width:100%;height:auto;margin:0 auto">${image.caption ? `<figcaption style="margin-top:8px;color:#777;font-size:13px">${escapeMultilineHtml(image.caption)}</figcaption>` : ""}</figure>`;
      return `<!-- IMAGE: ${filename} -->`;
    }).join("\n");
    const schedule = formatNewsSchedule(news, submission.month);
    const facts = [
      schedule ? ["일정", schedule] : null,
      news.deadline ? ["신청 마감", formatNewsDate(news.deadline, submission.month)] : null,
      news.place ? ["장소", news.place] : null,
      news.fee ? ["참가비", news.fee] : null,
      news.applicationInfo ? ["신청 방법", news.applicationInfo] : null,
      ...news.extraFields.filter((field) => field.label.trim() && field.value.trim()).map((field) => [field.label, field.value]),
    ].filter((item): item is string[] => Boolean(item));
    const links = [
      news.applyUrl ? { id: -1, label: "신청 및 자세히 보기", url: news.applyUrl } : null,
      ...news.links,
    ].filter((item): item is LabeledLink => Boolean(item && item.url.trim() && safeHref(item.url)));
    return `<section style="margin:34px 0">
  <h2 style="margin:0 0 14px;color:#2c3e50;font-size:1.5em;font-weight:600">${escapeHtml(news.title)}${news.displayLabel ? ` <span style="display:inline-block;padding:3px 8px;background:${displayLabelBackground(news.displayLabel)};color:#fff;font-size:12px;vertical-align:middle">${escapeHtml(news.displayLabel)}</span>` : ""}</h2>
  ${news.regular ? '<span style="display:inline-block;margin-bottom:12px;padding:3px 8px;background:#eee;color:#555;font-size:12px">정기</span>' : ""}
  ${images}
  <div style="padding:22px;background:#f4f4f2;border:1px solid #ddd;border-radius:8px">
    <p style="margin:0 0 14px;line-height:1.8">${escapeMultilineHtml(news.description)}</p>
    ${facts.map(([label, value]) => `<p style="margin:6px 0"><strong>${escapeHtml(label)}:</strong> ${escapeMultilineHtml(value)}</p>`).join("\n    ")}
    ${links.length ? `<p style="margin:14px 0 0">${links.map((link) => `<a href="${safeHref(link.url)}" style="display:inline-block;margin:0 12px 6px 0;color:#8e735b;font-weight:600;text-decoration:none">${escapeHtml(link.label || "관련 링크")} ↗</a>`).join("")}</p>` : ""}
  </div>
</section>`;
  }).join("\n");
  const bookstoreLinks = [
    bookstore.sns ? { id: -1, label: "SNS", url: bookstore.sns } : null,
    bookstore.website ? { id: -2, label: "홈페이지", url: bookstore.website } : null,
    ...(bookstore.links || []),
  ].filter((item): item is LabeledLink => Boolean(item && item.url.trim() && safeHref(item.url)));
  const contactLines = [
    bookstore.phone ? ["연락처", bookstore.phone] : null,
    ...(bookstore.contacts || []).filter((field) => field.label.trim() && field.value.trim()).map((field) => [field.label, field.value]),
  ].filter((item): item is string[] => Boolean(item));
  return `<div style="max-width:800px;margin:0 auto;background:#fff;padding:30px;font-family:'Apple SD Gothic Neo',Arial,sans-serif;line-height:1.65;color:#222">
  <h1 style="text-align:center;font-size:1.8em;font-weight:600;margin:0 0 28px">지관서가 전해주는 ${formatMonth(submission.month)} 소식 – ${escapeHtml(bookstore.name)}</h1>
  <div style="padding:18px;border-left:4px solid #8e735b;background:#f3efe8;margin-bottom:28px">
    <p style="margin:0"><strong>${escapeHtml(bookstore.name)}</strong><br>${escapeHtml(bookstore.region)}${bookstore.address ? `<br>주소: ${escapeMultilineHtml(bookstore.address)}` : ""}${bookstore.hours ? `<br>영업시간: ${escapeMultilineHtml(bookstore.hours)}` : ""}${contactLines.map(([label, value]) => `<br>${escapeHtml(label)}: ${escapeMultilineHtml(value)}`).join("")}</p>
    ${bookstoreLinks.length ? `<p style="margin:10px 0 0">${bookstoreLinks.map((link) => `<a href="${safeHref(link.url)}" style="margin-right:12px;color:#8e735b;text-decoration:none">${escapeHtml(link.label || "관련 링크")} ↗</a>`).join("")}</p>` : ""}
    ${bookstore.introduction ? `<p style="margin:12px 0 0;color:#666">${escapeMultilineHtml(bookstore.introduction)}</p>` : ""}
  </div>
  ${submission.monthlyNotice ? `<div style="margin:0 0 28px;padding:14px 18px;background:#fff8e7;border:1px solid #ead8ad"><strong>이번 달 운영 안내</strong><p style="margin:6px 0 0">${escapeMultilineHtml(submission.monthlyNotice)}</p></div>` : ""}
  ${sections}
</div>`;
}

const DIGEST_EXCERPT_LENGTH = 80;
/** 통합본 소개는 줄바꿈·연속 공백을 한 칸으로 합치고 앞부분만 보여 줍니다. 이모지 같은 서로게이트 쌍을 자르지 않습니다. */
export function digestExcerpt(value: string, limit = DIGEST_EXCERPT_LENGTH) {
  const chars = Array.from(value.replace(/\s+/g, " ").trim());
  return chars.length > limit ? `${chars.slice(0, limit).join("").trimEnd()}…` : chars.join("");
}

/**
 * 완료된 Submission에서 선택된 소식을 모아 월 통합본 HTML(책방 소식지형, #111)을 만듭니다.
 * 책방 순서는 호출하는 쪽이 정한 순서를 따릅니다. 외부 편집기가 스타일을 지워도 h1·h2·h3·p 구조로 위계가 남습니다.
 */
export function digestHtml(submissions: Submission[], bookstores: Bookstore[], fallbackMonth: string) {
  const included = submissions.filter((submission) => submission.status === "completed");
  const blocks = included.map((submission) => {
    const bookstore = bookstores.find((item) => item.id === submission.bookstoreId);
    if (!bookstore) return "";
    const items = submission.news.filter((news) => news.includeInDigest).map((news) => {
      const schedule = formatNewsSchedule(news, submission.month);
      const excerpt = digestExcerpt(news.description || "");
      return `<div style="margin:16px 0 0">
      <h3 style="margin:0;font-size:1.15em;line-height:1.45;color:#2c2a27">${escapeHtml(news.title)}</h3>${schedule ? `
      <p style="margin:4px 0 0;font-size:.92em;color:#8e735b"><strong>일정</strong> ${escapeHtml(schedule.replace(/\s+/g, " "))}</p>` : ""}${excerpt ? `
      <p style="margin:6px 0 0;color:#4a4640">${escapeHtml(excerpt)}</p>` : ""}
    </div>`;
    }).join("\n    ");
    const region = bookstore.region ? `<span style="display:block;font-size:.72em;font-weight:normal;letter-spacing:.04em;color:#8e735b">${escapeHtml(bookstore.region)}</span>` : "";
    return items ? `<section style="margin:0;padding:22px 0 24px;border-top:1px solid #e3d9c6">
    <h2 style="margin:0;font-size:1.3em;line-height:1.35;color:#2c2a27">${region}${escapeHtml(bookstore.name)}</h2>
    ${items}
  </section>` : "";
  }).filter(Boolean).join("\n  ");
  const month = included[0]?.month || fallbackMonth;
  const monthLabel = formatMonth(month);
  return `<div style="max-width:760px;margin:0 auto;padding:28px 20px 12px;background:#fbf7ef;color:#2c2a27;font-family:'Apple SD Gothic Neo','Noto Sans KR',Arial,sans-serif;line-height:1.7;word-break:keep-all;overflow-wrap:anywhere">
  <div style="padding:0 0 18px;border-bottom:2px solid #2c2a27;text-align:center">
    <h1 style="margin:0;font-size:1.8em;line-height:1.35"><span style="font-size:.5em;font-weight:normal;letter-spacing:.12em;color:#8e735b">지관서가 전해주는</span> 동네 책방 ${monthLabel ? `${monthLabel} ` : ""}소식</h1>
  </div>
  ${blocks || '<p style="margin:24px 0">포함된 소식이 없습니다.</p>'}
</div>`;
}
