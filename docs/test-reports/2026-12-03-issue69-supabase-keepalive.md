# Issue #69 Supabase 자동 일시정지 방지 — 2026-12-03

- 배경: 무료 플랜 저활동 일시정지. 운영은 2026-09-15(Production `/api/workspace` 500), 스테이징은 2026-12-02(v1.2 화면 확인 차단)에 실제로 멈췄다.
- 9월 PR #70은 옛 v1.0 주소(chatgpt.site)를 호출해 v11 전환 후 쓸 수 없어 이 PR로 대체한다.

## 변경

- `.github/workflows/supabase-keepalive.yml`: 8시간마다(KST 09:17·17:17·01:17)와 수동 실행.
  - 운영: `https://bookstore-news-studio-v11.rlawksml.workers.dev/api/workspace` 공개 GET, 200이 아니면 실패. 응답 본문은 버린다.
  - 스테이징: 저장소 Secret `STAGING_SUPABASE_URL`·`STAGING_SUPABASE_PUBLISHABLE_KEY`가 있을 때만 `rest/v1/bookstores?select=id&limit=1` GET. URL은 스테이징 프로젝트로 고정, 5xx·연결 실패만 장애. Secret이 없으면 건너뛴다.
  - 쓰기 요청·secret/service role 키·운영 Supabase 직접 호출 없음. 비용 없음(공개 저장소 Actions).
- `apps/web/tests/supabase-keepalive-workflow.test.mjs` KEEPALIVE-01~04.

## 사용자 설정 필요 (1회)

GitHub 저장소 Settings → Secrets and variables → Actions → New repository secret:
- `STAGING_SUPABASE_URL` = `https://kriyjyyudngtibrtkylf.supabase.co`
- `STAGING_SUPABASE_PUBLISHABLE_KEY` = 스테이징 프로젝트 API Keys의 **Publishable key**(브라우저 공개용 키). Secret key는 넣지 않는다.

## 한계

- 무중단을 보장하지 않는다. 확실한 방지는 유료(Pro) 플랜이다.
- GitHub은 공개 저장소에 60일 동안 커밋이 없으면 예약 워크플로를 멈춘다. 그때는 Actions 화면에서 다시 켠다.

## 검증

| 항목 | 결과 |
|---|---|
| KEEPALIVE-01~04 | 로컬 4/4 PASS |
| 전체 CI | GitHub Actions `verify` |
| 병합 후 수동 실행(workflow_dispatch) | 사용자 또는 병합 후 확인 |

## 운영 확인과 후속 (2026-12-04)

- main 병합(v1.3.1) 후 수동 실행: 운영 HTTP 200, 스테이징 HTTP 401. 첫 예약 실행은 17:17 슬롯이 지나도 아직 기록이 없었다(GitHub 예약 실행 지연).
- 401은 키가 게이트웨이에서 거절된 것인지, 테이블 권한(42501)으로 DB까지 도달한 것인지 구분되지 않는다. 실패 응답의 오류 코드만 읽어(데이터·본문은 출력하지 않음) 42501이면 DB 도달, 그 밖은 키 확인 경고를 내도록 바꿨다.
