import type { Bookstore, LabeledLink, LabeledValue, NewsItem, Submission } from "@/lib/workspace-types";
import { isDigestOrderMonth } from "./digest-order.ts";

// 네트워크나 React 상태에 의존하지 않는 생성·표시·검증 함수만 두는 도메인 유틸리티입니다.
export type Role = "visitor" | "input" | "html";
export type LeaveTarget = "visitor" | "logout" | "list";

export const BOOKSTORE_COLORS = ["#d96c5f", "#4f83a8", "#d19a3e", "#5f9274", "#8c6bb1", "#c56f9a", "#6f8f3d", "#b66d3f", "#397f86", "#7d756d"];
export const DISPLAY_LABELS = ["신청 중", "신청 마감", "행사 종료", "신규 모집", "상시 운영"];

// 서버에서 계산한 KST 월을 Client Component의 초기값으로 전달하면 시간대 경계와 hydration 불일치를 함께 피할 수 있습니다.
export function currentKstMonth(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  if (!year || !month) throw new Error("현재 발행 월을 계산하지 못했습니다.");
  return `${year}-${month}`;
}

// 월 입력의 삭제·부분 연도는 확정하지 않습니다. 자동 보정 없이 직전 화면 월을 유지합니다.
export function keepValidPublicationMonth(previous: string, candidate: unknown): string {
  return isDigestOrderMonth(candidate) ? candidate : previous;
}

// 기존 Date(year, ...)의 0000~0099 → 1900~1999 해석도 유지합니다. 고대력 지원은 별도 변경입니다.
export function publicationCalendarDays(month: unknown): (string | null)[] {
  if (!isDigestOrderMonth(month)) return [];
  const [year, numericMonth] = month.split("-").map(Number);
  const first = new Date(year, numericMonth - 1, 1).getDay();
  const count = new Date(year, numericMonth, 0).getDate();
  return [...Array(first).fill(null), ...Array.from({ length: count }, (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`)];
}

// 새 책방과 소식을 만들 때 선택 필드까지 빠짐없이 초기화하는 팩토리입니다.
export const makeValue = (): LabeledValue => ({ id: Date.now() + Math.random(), label: "", value: "" });
export const makeLink = (): LabeledLink => ({ id: Date.now() + Math.random(), label: "", url: "" });
// 기간 테이블의 bigint 외래키로도 안전하게 쓸 수 있도록 소식 ID는 항상 정수로 만듭니다.
export const makeNewsId = () => Date.now() * 1_000 + Math.floor(Math.random() * 1_000);
export const makeNews = (id = makeNewsId()): NewsItem => ({
  id,
  title: "",
  description: "",
  dates: [],
  scheduleRange: null,
  scheduleText: "",
  regular: false,
  displayLabel: "",
  deadline: "",
  place: "",
  fee: "",
  applicationInfo: "",
  applyUrl: "",
  extraFields: [],
  links: [],
  images: [],
  includeInDigest: true,
});
export const makeSubmission = (bookstoreId: number, month: string): Submission => ({ id: Date.now(), bookstoreId, month, status: "draft", updatedAt: "", completedAt: "", publishedAt: "", publishedUrl: "", monthlyNotice: "", news: [makeNews()] });
export const blankBookstore = (): Bookstore => ({ id: Date.now(), updatedAt: "", sortOrder: 0, name: "", region: "", address: "", hours: "", phone: "", sns: "", website: "", introduction: "", contacts: [], links: [] });
export const hasSubmissionContent = (submission?: Submission) => Boolean(submission?.monthlyNotice.trim() || submission?.news.some((news) => news.title.trim() || news.description.trim() || news.dates.length || news.scheduleRange || news.scheduleText.trim() || news.regular || news.displayLabel || news.deadline || news.place.trim() || news.fee.trim() || news.applicationInfo.trim() || news.applyUrl.trim() || news.extraFields.some((field) => field.label.trim() || field.value.trim()) || news.links.some((link) => link.label.trim() || link.url.trim()) || news.images.length));

// 아래 함수는 UI 표시와 HTML 생성 양쪽에서 같은 날짜·URL·파일명 규칙을 사용하게 합니다.
export const nowIso = () => new Date().toISOString();
// 잘못된 월 값은 "년 NaN월" 대신 빈 문자열로 돌려 화면·HTML 제목이 깨지지 않게 합니다.
export const formatMonth = (month: string) => { const match = /^(\d{4})-(\d{2})$/.exec(month); return match ? `${match[1]}년 ${Number(match[2])}월` : ""; };
export const formatDate = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? `${Number(match[2])}월 ${Number(match[3])}일` : "";
};
export const formatSavedAt = (value: string) => value ? new Intl.DateTimeFormat("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value)) : "아직 저장하지 않음";
export const escapeHtml = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
// 줄 시작 들여쓰기와 연속 공백을 &nbsp;로 남깁니다. 연속 공백은 앞 한 칸을 일반 공백으로 두어 화면 폭에 따른 자동 줄바꿈을 막지 않습니다.
const preserveLineSpaces = (line: string) => line
  .replace(/\t/g, "    ")
  .replace(/^ +/, (spaces) => "&nbsp;".repeat(spaces.length))
  .replace(/ {2,}/g, (spaces) => ` ${"&nbsp;".repeat(spaces.length - 1)}`);
// 외부 편집기가 white-space CSS를 제거해도 본문의 줄바꿈·빈 줄·들여쓰기·연속 공백을 보존합니다. 속성·URL에는 사용하지 않습니다.
export const escapeMultilineHtml = (value: string) => escapeHtml(value).split(/\r\n|\r|\n/).map(preserveLineSpaces).join("<br>");
export const safeClientHref = (value: string) => {
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:", "tel:"].includes(url.protocol) ? url.href : "";
  } catch { return ""; }
};
export const safeHref = (value: string) => escapeHtml(safeClientHref(value));
// 50 UTF-16 단위 상한은 유지하되 이모지 같은 서로게이트 쌍을 반으로 자르지 않습니다.
export const safeFilename = (value: string) => {
  const cleaned = value.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, "_");
  let result = "";
  for (const character of cleaned) {
    if (result.length + character.length > 50) break;
    result += character;
  }
  return result;
};
// 업로드 원본 파일명은 사용자가 정한 값이라 HTML 주석·ZIP 경로에 그대로 넣지 않고 지원 확장자만 사용합니다.
const IMAGE_FILENAME_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif", "heic", "heif"]);
export const imageFilenameExtension = (name: string) => {
  const dot = name.lastIndexOf(".");
  const extension = dot >= 0 ? name.slice(dot + 1) : "";
  return IMAGE_FILENAME_EXTENSIONS.has(extension.toLowerCase()) ? extension : "jpg";
};
// 복사용 HTML 주석, ZIP 사진 파일, 사진배치안내가 같은 이름을 쓰도록 규칙을 한 곳에 둡니다.
export const newsImageFilename = (month: string, bookstoreName: string, newsIndex: number, imageIndex: number, newsTitle: string, imageName: string) =>
  `${month}_${safeFilename(bookstoreName)}_${String(newsIndex + 1).padStart(2, "0")}_${String(imageIndex + 1).padStart(2, "0")}_${safeFilename(newsTitle)}.${imageFilenameExtension(imageName)}`;
export const shiftMonth = (month: string, amount: number) => { const date = new Date(`${month}-01T00:00:00`); date.setMonth(date.getMonth() + amount); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`; };
export const previousMonth = (month: string) => shiftMonth(month, -1);
export const submissionStatus = (submission?: Submission) => !submission ? "미작성" : submission.publishedAt ? (new Date(submission.updatedAt) > new Date(submission.publishedAt) ? "재게시 필요" : "게시 완료") : submission.status === "completed" ? "입력 완료" : "작성 중";
