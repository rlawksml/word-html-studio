/** 방문자 화면 상단 소식 수를 그달 발행분과 다른 달 발행분으로 나눕니다(#112). 표시 대상 목록은 호출하는 쪽이 이미 정한 것을 씁니다. */
export type VisitorNewsCount = { total: number; published: number; otherMonths: number };

export function visitorNewsCount(entries: Array<{ items: Array<{ submission: { month: string } }> }>, month: string): VisitorNewsCount {
  const items = entries.flatMap((entry) => entry.items);
  const published = items.filter((item) => item.submission.month === month).length;
  return { total: items.length, published, otherMonths: items.length - published };
}

/** "11월호 42 · 다른 달 소식 중 11월 일정 7". 다른 달 발행분이 없거나 월이 잘못되면 빈 문자열입니다. */
export function visitorNewsCountNote(count: VisitorNewsCount, month: string) {
  const match = /^\d{4}-(\d{2})$/.exec(month);
  if (!match || count.otherMonths === 0) return "";
  const monthNumber = Number(match[1]);
  return `${monthNumber}월호 ${count.published} · 다른 달 소식 중 ${monthNumber}월 일정 ${count.otherMonths}`;
}
