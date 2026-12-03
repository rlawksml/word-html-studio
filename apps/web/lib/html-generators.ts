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
const SERIF = "'Noto Serif KR','Noto Serif CJK KR','Nanum Myeongjo','AppleMyungjo','Batang',serif";
const SANS = "'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',Arial,sans-serif";
/** 통합본 소개는 줄바꿈·연속 공백을 한 칸으로 합치고 앞부분만 보여 줍니다. 이모지 같은 서로게이트 쌍을 자르지 않습니다. */
export function digestExcerpt(value: string, limit = DIGEST_EXCERPT_LENGTH) {
  const chars = Array.from(value.replace(/\s+/g, " ").trim());
  return chars.length > limit ? `${chars.slice(0, limit).join("").trimEnd()}…` : chars.join("");
}

// 제목·소개의 낱말로 소식 성격에 맞는 이모지를 고릅니다. 위에서부터 먼저 맞는 규칙을 쓰고, 없으면 책 이모지입니다.
const DIGEST_EMOJI_RULES: Array<[RegExp, string]> = [
  [/휴무|휴관|운영\s*안내|영업\s*시간|공지/, "📢"],
  [/그림책|어린이|아이와|아이들|키즈|가족/, "🧸"],
  [/북토크|작가|저자|만남/, "✍️"],
  [/낭독|읽기|독서|함께\s*읽|책\s*모임|북클럽/, "📖"],
  [/시\s*쓰기|필사|글쓰기|에세이/, "🖋️"],
  [/강연|강의|특강|세미나/, "🎤"],
  [/공연|음악|콘서트|연주|노래/, "🎵"],
  [/영화|상영|시네마/, "🎬"],
  [/전시|사진전|갤러리|그림/, "🖼️"],
  [/워크숍|만들기|클래스|체험|공방/, "✂️"],
  [/마켓|장터|플리|판매|할인|굿즈/, "🛍️"],
  [/산책|여행|답사|걷기/, "🚶"],
  [/커피|티타임|다과|찻집|차\s*모임/, "☕"],
  [/모임|모집|신청|참가/, "🙌"],
];
export function digestEmoji(title: string, description = "") {
  const text = `${title} ${description}`;
  return DIGEST_EMOJI_RULES.find(([pattern]) => pattern.test(text))?.[1] || "📚";
}

/**
 * 완료된 Submission에서 선택된 소식을 모아 월 통합본 HTML(목차 매거진형 + 날짜 강조, #111)을 만듭니다.
 * 책방 순서는 호출하는 쪽이 정한 순서를 따르고, 소식 번호는 통합본 전체에서 01부터 이어집니다.
 * 외부 편집기가 스타일을 지워도 h1·h2·h3·p 구조로 위계가 남고, 번호 배치는 표(table)라 잘 깨지지 않습니다.
 */
export function digestHtml(submissions: Submission[], bookstores: Bookstore[], fallbackMonth: string) {
  const included = submissions.filter((submission) => submission.status === "completed");
  let number = 0;
  const sections = included.map((submission) => {
    const bookstore = bookstores.find((item) => item.id === submission.bookstoreId);
    if (!bookstore) return null;
    const items = submission.news.filter((news) => news.includeInDigest).map((news, index) => {
      number += 1;
      const schedule = formatNewsSchedule(news, submission.month).replace(/\s+/g, " ");
      const excerpt = digestExcerpt(news.description || "");
      // 같은 책방의 소식끼리는 두 번째 소식부터 점선으로 나눕니다.
      const divider = index ? "padding-top:14px;border-top:1px dashed #e2d6c2;" : "";
      return `<div style="margin:14px 0 0;${divider}"><table role="presentation" style="width:100%;border-collapse:collapse"><tr>
      <td style="width:44px;vertical-align:top;font-family:${SERIF};font-size:1.5em;line-height:1.25;color:#c9a97f">${String(number).padStart(2, "0")}</td>
      <td style="vertical-align:top">
        <h3 style="margin:0;font-family:${SERIF};font-size:1.1em;font-weight:700;line-height:1.5;color:#1f1d1a"><span aria-hidden="true">${digestEmoji(news.title, news.description || "")}</span> ${escapeHtml(news.title)}</h3>${schedule ? `
        <p style="margin:6px 0 0"><span style="display:inline-block;padding:2px 12px;border-radius:999px;background:#f3e7d3;color:#5e4128;font-size:.92em;font-weight:700">📅 ${escapeHtml(schedule)}</span></p>` : ""}${excerpt ? `
        <p style="margin:6px 0 0;color:#3d3a35">${escapeHtml(excerpt)}</p>` : ""}
      </td>
    </tr></table></div>`;
    });
    if (!items.length) return null;
    // 책방 이름 바로 아래에 주소를 한 줄로 둡니다. 주소가 없으면 지역을 씁니다.
    const location = (bookstore.address || bookstore.region || "").replace(/\s+/g, " ").trim();
    return { name: bookstore.name, html: `<section style="margin:28px 0 0">
    <h2 style="margin:0;font-family:${SERIF};font-size:1.4em;font-weight:700;line-height:1.35;color:#1f1d1a">${escapeHtml(bookstore.name)}</h2>${location ? `
    <p style="margin:2px 0 0;font-size:.88em;color:#7a5f45">${escapeHtml(location)}</p>` : ""}
    ${items.join("\n    ")}
  </section>` };
  }).filter((section): section is { name: string; html: string } => Boolean(section));
  const month = included[0]?.month || fallbackMonth;
  const issue = /^\d{4}-\d{2}$/.test(month) ? `<p style="margin:0;font-size:.8em;letter-spacing:.2em;color:#7a5f45">JIGWANSEOGA · ${month.replace("-", ".")}</p>\n  ` : "";
  const contents = sections.length ? `<p style="margin:18px 0 0;padding:12px 0;border-top:1px solid #1f1d1a;border-bottom:1px solid #1f1d1a;font-size:.92em">이번 호의 책방 · ${sections.map((section) => escapeHtml(section.name)).join(" · ")}</p>` : "";
  return `<div style="max-width:760px;margin:0 auto;padding:34px 22px 16px;background:#ffffff;color:#1f1d1a;font-family:${SANS};line-height:1.75;word-break:keep-all;overflow-wrap:anywhere">
  ${issue}<h1 style="margin:6px 0 0;font-family:${SERIF};font-size:1.45em;font-size:clamp(1.2em, 6.2vw, 1.7em);font-weight:700;line-height:1.35;color:#1f1d1a"><span style="display:block;font-family:${SANS};font-size:.75rem;font-weight:normal;letter-spacing:.06em;color:#7a5f45">지관서가가 전해주는</span>동네책방 ${formatMonth(month) ? `${formatMonth(month)} ` : ""}소식</h1>
  ${contents}
  ${sections.map((section) => section.html).join("\n  ") || '<p style="margin:24px 0">포함된 소식이 없습니다.</p>'}
  <p style="margin:30px 0 0;padding:14px 0 0;border-top:1px solid #e6dccb;font-size:.8em;color:#7a5f45;text-align:center">지관서가 · 동네책방 소식</p>
</div>`;
}
