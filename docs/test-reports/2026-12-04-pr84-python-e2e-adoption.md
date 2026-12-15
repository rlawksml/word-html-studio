# PR #84 Python Playwright E2E 도입 — 2026-12-04

- 사용자 결정: PR #84(2026-10-01, 옛 `codex/m1-html-line-breaks` 위에 쌓인 PR)를 도입한다.
- 방식: 최신 develop에서 새 브랜치로 E2E 파일(`e2e/python/**`, `E2E_LAB_START.md`, 가이드 HTML, 10-01 보고서)을 가져오고 README·TEST_CASES·가이드 목록은 현재 문서에 맞춰 짧게 추가했다. 앱 코드는 바꾸지 않았다.

## 추가한 안전장치

- `practice_runner.py`: 로컬 앱을 띄우기 전에 `apps/web/.env.local`에 운영 Supabase 프로젝트 이름(`kdigttaghqubfjsmbngl`)이 있으면 멈춘다(값은 읽기만 하고 출력하지 않음). Mac의 `.env.local`이 운영을 가리키는 상태(STATUS 위험 사항)에서 실습해도 운영 관리자 키를 읽은 서버를 띄우지 않는다. 단위 테스트 추가.
- README 수동 실행 안내에 같은 확인을 적었다.
- `.github/workflows/python-e2e.yml`: `apps/web/**`·`e2e/python/**` PR과 수동 실행에서 `.env.local` 없는 CI 러너로 로컬 앱(127.0.0.1:4173)을 띄우고 pytest를 실행한다. 필수 검사(`verify`)와 분리했다.

## 10월 이후 앱 변경 반영

- 10월 이후 추가된 통합본 순서 API(#86) `GET /api/digest-order`를 저장된 순서가 없는 빈 상태로 mock했다. `PUT`은 mock하지 않아 예상 밖 상태 변경으로 잡힌다.
- CI 러너는 `ubuntu-24.04`로 고정했다(고정 버전 playwright 1.51이 ubuntu 26.04 Chromium 미지원).

## 검증

| 항목 | 결과 |
|---|---|
| `tests/test_safety.py`, `tests/test_practice_runner.py` (운영 env 차단 포함) | 로컬 21 passed |
| `tests/test_smoke.py` (방문자·역할 mock) | CI `Python E2E (mock)` |

## #91 발행 월 비우기 UI 확인 (2026-12-06)

- `e2e/python/tests/test_month_input.py`: HTML 편집 mock 로그인 후 발행 월 칸 비우기 → 화면·마지막 유효 월·완료 책방 목록 유지, 다른 달 이동 후 원래 달 복귀, 통합본 화면에서 비우기, 브라우저 오류(pageerror) 0, 잘못된 월로 통합본 순서 조회 0.
- #91의 코드 수정(마지막 유효 월 유지, 달력 계산 방어, PMONTH-01~15)은 v1.1부터 운영에 있고, 이 테스트는 남아 있던 실제 화면 확인을 CI로 채운다.
