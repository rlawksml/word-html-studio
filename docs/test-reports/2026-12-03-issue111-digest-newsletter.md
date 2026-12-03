# Issue #111 통합본 책방 소식지형 — 2026-12-03

- 기준: develop `8c2e6e9`. 브랜치 `codex/v1.3-issue-111-digest-newsletter`.
- 데이터: 합성 값만 사용. DB·Storage·운영 변경 없음.
- 사용자 결정(2026-12-03): 소식마다 **제목 + 일정 + 소개 앞부분(80자, 넘으면 `…`)**.

## 변경

- `lib/html-generators.ts` `digestHtml`: 종이색 배경·월간 헤더(`h1`, 문구는 기존과 같음)·책방별 구역(`h2`, 지역은 작은 윗줄)·소식(`h3`)·일정·소개 앞부분 구조. 스타일이 지워져도 `h1·h2·h3·p` 위계가 남는다. 고정 폭 없이 `max-width:760px`, 한글 `word-break:keep-all`, 긴 URL은 `overflow-wrap:anywhere`.
- `digestExcerpt`: 줄바꿈·연속 공백을 한 칸으로 합치고 80 코드 포인트까지(이모지 비분할). 일정·소개는 값이 있을 때만 출력. 책방 순서·포함 소식 선택·완료 상태 필터는 기존과 같다.

## 검증

| 항목 | 결과 |
|---|---|
| HTML-DIGEST-01 (순서·위계·빈 지역/일정/소개 생략·80자 절단·해 넘김 날짜·escape·빈 통합본) | 로컬 strip-types PASS |
| HTML-LINES-05 갱신(통합본에 한 줄 소개, `<br>` 없음, 원본 불변) | 로컬 PASS |
| 합성 3개 책방 렌더링, 820px·390px | 가로 넘침 없음(scrollWidth = viewport) |
| 전체 `npm test`·lint·typecheck·build | GitHub Actions `verify` |

## 남은 확인

- 실제 게시용 외부 편집기에서 붙여넣기 확인(#110과 함께).
