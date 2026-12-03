# Issue #112 방문자 화면 월별 소식 수 구성 표시 — 2026-12-03

- 기준: develop `c4815e7`. 브랜치 `codex/v1.3-issue-112-visitor-month-count`.
- 데이터: 합성 값만 사용. DB·Storage·운영 변경 없음.
- 사용자 결정(2026-12-03): 작성 중 제출의 소식도 방문자 화면에 보여도 된다(현행 유지). 상단 숫자는 "그달에 볼 수 있는 소식" 전체를 유지하고 구성을 한 줄로 밝힌다.

## 변경

- `lib/visitor-news-count.ts`: 이미 정해진 표시 목록(`publicEntries`)을 그달 발행분과 다른 달 발행분으로 나눠 센다. 문구는 `11월호 42 · 다른 달 소식 중 11월 일정 7`. 다른 달 발행분이 없거나 월이 잘못되면 문구를 숨긴다. "이월"은 연기로 읽힐 수 있어 쓰지 않는다.
- `components/organisms/VisitorWorkspace.tsx`: 상단 "소식" 숫자 아래에 문구 한 줄. 검색·날짜 선택과 무관한 월 전체 기준 그대로.
- 표시 규칙(`newsVisibleInMonth`)·DB·API 변경 없음.

## 검증

| 항목 | 결과 |
|---|---|
| VISITOR-COUNT-01~03 (42+7=49, 다른 달 0건·빈 월·잘못된 월, 화면 연결·필터 비의존) | 로컬 3/3 PASS |
| 전체 `npm test`·lint·typecheck·build | GitHub Actions `verify` |

## 범위 밖

- 같은 행사가 다른 달에 중복 등록된 경우(8월호·10월호)는 입력 실수 경고로 별도 검토.
