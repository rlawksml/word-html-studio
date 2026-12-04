# 현재 상태와 작업 재개 — 2026-12-03 KST (v1.3 후보)

다른 컴퓨터·AI 환경에서는 AGENTS.md → 이 문서 → docs/CROSS_ENVIRONMENT.md → docs/RELEASE_FLOW.md → TODO.md 순서로 읽고, 원격 브랜치·PR 상태를 다시 확인한다.

## 현재 버전

| 환경 | 버전 | 소스 | 배포 대상 |
|---|---|---|---|
| 운영 | `1.2.0` | main `4a7eaec` (2026-12-03 배포, `/api/version` 확인) | `bookstore-news-studio-v11` Worker 버전 `35d0ec2a`, 운영 Supabase. 롤백 대상 `36bdb84e`(v1.1 `2bf2166`) |
| develop | `1.3.0` 후보 | 최신 원격 확인 | 스테이징 Worker `bookstore-news-studio-staging`는 아직 v1.2 코드(`5e2753e5`). 스테이징 Supabase `kriyjyyudngtibrtkylf`(무료 플랜 비활성 일시정지 주의) |
| main | `1.2.0` | `4a7eaec` (릴리스 PR #115, merge commit) | develop `68fca1b`와 같은 트리 |

- 저장소: https://github.com/rlawksml/word-html-studio (PUBLIC). 새 저장소를 만들지 않고 기존 이력을 유지한다.
- 별도 staging-workspace에는 다른 작업의 미커밋 파일이 남아 있다. 그 폴더의 전체 변경이 GitHub에 있다고 가정하지 않는다.

## v1.2 이슈 상태

| 이슈 | 내용 | PR | develop 커밋 | 상태 |
|---|---|---|---|---|
| #97 | 생성 HTML·ZIP escape 누락, 사진 파일명 규칙 통일 | #101 | `22eff8f` | develop 병합, 스테이징 배포 |
| #100 | HTML·사진 ZIP 구성을 controller에서 분리 | #104 | `4302ef1` | develop 병합, 스테이징 배포 |
| #98 | 해를 넘기는 날짜·잘못된 월 표시 보완 | #102 | `74f27b2` | develop 병합, 스테이징 배포 |
| #99 | 표시 라벨 상태별 색 구분 | #103 | `0340775` | develop 병합, 스테이징 배포 |

- 각 PR은 CI verify success 후 squash 병합했다. 앞 PR 병합 후 뒤 브랜치에는 강제 push 없이 develop을 merge해 갱신했다(#104는 #97 squash 중복, #102는 import 한 줄 충돌을 정리).
- 이슈 #97~#100은 운영 반영 전까지 열어 둔다. 병합 결과는 각 이슈 댓글에 있다.
- v1.2는 DB 스키마·SQL·저장 API·Supabase·배포 설정 파일을 바꾸지 않았다. 바뀐 것은 HTML 생성 결과, ZIP 구성, 날짜 표시, 라벨 색, 테스트와 문서다.
- 상세: `docs/test-reports/2026-11-25-issue97-html-export-safety.md`, `…issue98-cross-year-dates.md`, `…issue99-label-colors.md`, `…issue100-zip-plan.md`

## 스테이징 검증 (2026-11-25)

- develop `0340775`를 Mac의 Claude Code 세션에서 `wrangler deploy --config wrangler.staging.json`으로 `bookstore-news-studio-staging`에 배포했다(버전 `5e2753e5`). 운영 Worker·운영 DB·사진, 마이그레이션·SQL·Storage 정리는 실행하지 않았다.
- 앱 테스트 284/284, 스테이징 Worker 테스트 36/36 PASS.
- **브라우저 UI 확인 BLOCKED**: 스테이징 Worker가 `workers_dev: false`, `routes: []`라 외부에서 열리지 않는다(Cloudflare 1042). 2026-11-06 배포부터 같은 상태였다.
- 상세: `docs/test-reports/2026-11-25-0340775-v1.2-staging-deploy.md`

## 이전 기록: PR #95 운영 기준선 정합화

- `codex/m5-release-flow`(`130be32`)는 운영 `2bf2166` 위에 정책 커밋 2개(9개 파일)만 더한 브랜치였다. 로컬 lint·typecheck·build·test 277/277, CI verify success 후 2026-11-25 사용자 승인으로 merge commit 병합(`55c2716`).
- 병합 전 develop push로 배포되는 워크플로가 없음을 확인했다(CI push 트리거는 main뿐).
- 인계 문서 PR #96은 이 브랜치(`codex/v1.2-task-staging-deploy-verify`)에 합쳐 develop 통합 경로로 옮겼다. #96의 브랜치 이름은 develop PR 이름 규칙과 맞지 않았다.

## 운영 주소 확인 (2026-12-01)

- 공식 운영 주소는 v1.1 Worker `https://bookstore-news-studio-v11.rlawksml.workers.dev/` 하나다. 옛 v1.0 Sites `bookstore-news-studio.rlawksml.chatgpt.site`는 소유자 전용 비공개이며, v1.1의 읽기 전용 프록시로 같은 운영 DB를 본다. **DB가 갈라진 것이 아니다**(이전 "DB 두 곳" 추정은 철회).
- 두 화면의 숫자가 달라 보인 이유: 11월 발행분은 42건이지만 v1.1 방문자 화면은 다른 달 발행분 중 11월 일정 7건을 더해 49건을 표시한다. 표시 방식은 #112에서 다룬다.
- 운영 주소 문서(TEST_GUIDE, TEST_CASES)를 v1.1 주소로 고쳤다. ROLLBACK_PREPARATION의 v1.0 기준선 표는 기록으로 남기고 안내만 붙였다.
- 확인 필요: `/api/workspace`는 제출 상태로 거르지 않아 방문자 화면에 작성 중 제출의 소식도 표시된다. 의도인지 #112에서 함께 확인한다.

## ⚠️ 위험 사항 (2026-11-25 확인)

| 위험 | 현재 상태 | 지키는 방법 |
|---|---|---|
| 로컬 개발 서버가 운영 DB에 연결됨 | Mac `apps/web/.env.local`의 `SUPABASE_URL`이 **운영 Supabase `kdigttaghqubfjsmbngl`**이고 관리자 키(`SUPABASE_SECRET_KEY`)가 함께 있다. 스테이징용 env 파일은 Mac에 없다 | 이 상태로 `npm run dev`·로컬 통합 테스트·브라우저 확인을 하지 않는다. 로그인 후 저장·사진 업로드·완료 처리가 운영 DB와 Storage를 바꾼다. 로컬 화면 확인 전 `.env.local`을 백업하고 **스테이징 `kriyjyyudngtibrtkylf`** 값으로 바꾼 뒤, 시작 전에 URL의 프로젝트 이름을 확인한다. 원래 파일 복원도 확인한다 |
| `--config` 없는 wrangler 배포 | 빌드 결과물의 기본 Worker 이름이 `bookstore-news-studio-web`이다 | 스테이징은 `--config wrangler.staging.json`(`bookstore-news-studio-staging`)으로만 배포한다. 운영 `bookstore-news-studio-v11` 배포는 별도 승인과 RELEASE_FLOW 절차를 따른다 |
| AI 세션이 운영까지 진행 | 2026-11-25 Mac의 Claude Code 세션은 스테이징까지만 진행했다(운영 미접촉 확인) | 세션 시작 요청에 "스테이징까지만, 운영 Worker·main·DB 마이그레이션 금지, 배포 전 대상 Worker와 SUPABASE_URL 표시"를 넣는다. 승인 화면에서 대상 이름을 확인한다 |
| 스테이징 URL 공개 | 스테이징 Worker는 `workers_dev: false`, `routes: []`라 외부 접근이 막혀 있다 | 열 때는 별도 승인 후 `/__staging/login` 입장 게이트가 막는지 먼저 확인한다 |

## 작업 환경 메모

- claude.ai 클라우드 세션: 저장소 push 권한으로 git push와 GitHub REST(`gh api`)가 된다. GraphQL(`gh pr`, `gh issue` 일부)과 npm 레지스트리, Cloudflare·workers.dev는 막혀 있어 전체 회귀는 GitHub Actions `verify`로 확인했다.
- Mac 로컬의 Claude Code(데스크톱 앱 Code 탭 또는 CLI): Mac의 wrangler 로그인과 `.env.local`을 쓰므로 스테이징 배포는 여기서 한다. 배포 명령은 반드시 `--config wrangler.staging.json`이어야 한다. `--config` 없는 `wrangler deploy`는 기본 이름 `bookstore-news-studio-web`으로 새 Worker를 만든다.

## Git 운영 규칙 변경 (#107)

- 바뀐 파일이 모두 `.md`인 PR은 CI가 앱 검증을 건너뛰고 필수 검사 `verify`만 통과로 보고한다. 앱 파일이 하나라도 있으면 전체 검증한다.
- PR을 쌓지 않는다. 상태 기록(이 문서·테스트 보고서)은 그 작업 PR 안에서 갱신한다. 상세는 docs/RELEASE_FLOW.md "브랜치와 커밋 운영 규칙".
- 병합 후 브랜치 자동 삭제와 기존 브랜치 정리는 저장소 설정 변경이라 사용자 승인 후 진행한다.

## 다음 행동

1. **v1.2.0 운영 반영 완료 (2026-12-03)**: 앱 화면 A1~A10 확인(#116, A5는 기대값 정정) → 릴리스 PR #115 병합(`4a7eaec`) → Mac 로컬 읽기 전용 백업(10:57 KST, 검증 PASS, GitHub 미보관) → `bookstore-news-studio-v11` 버전 `35d0ec2a` 배포. 운영 홈 200·콘솔 오류 0, `/api/version` 1.2.0·`4a7eaec`·compatible:true. 이슈 #97~#100 닫음. 장애 시 `wrangler rollback 36bdb84e`(Worker만).
2. **운영 배포 설정**: 운영용 wrangler 설정은 저장소에 없고 배포 AI가 Mac 임시 폴더에 복원해 썼다. 다음 배포 전 비밀값 없는 운영 설정을 저장소에 둘지 결정한다.
3. **스테이징 Supabase**: 무료 플랜 비활성 일시정지로 2026-12-02 재가동했다. 스테이징에 QA 책방 `QA-v12-…`와 합성 사진 2장이 남아 있다(정리 금지 조건으로 보존).
4. **v1.3.0 후보 (2026-12-03)**: develop에 #110 들여쓰기·연속 공백 보존(#118), #119 작업파일 ZIP의 HTML 사진 표시(#120), #111 통합본 목차 매거진형 + 날짜 강조(#121, 사용자 시안 선택), #112 방문자 소식 수 구성 표시(#122, 작성 중 소식 노출은 의도대로 유지)를 병합했다. 제품 버전 1.3.0. 남은 순서: 앱 화면 확인 `docs/test-reports/2026-12-03-v1.3-app-screen-checklist.md`(B1~B11) → 릴리스 PR → 운영 배포(v1.2와 같은 절차, 롤백 대상은 v1.2 `35d0ec2a`). #109는 v11에서 정상 확인 후 닫았다. 옛 v1.0 Sites를 비공개 유지할지 종료할지 결정한다.
5. **v1.3.1 후보 (2026-12-04)**: #69 Supabase 자동 일시정지 방지 keepalive(#129, 예약 실행은 main에 들어가야 동작), #130 옛 v1.0 주소 종료 준비(#131: 앱 기본 SITE_URL·가이드 생성 스크립트·가이드 PDF QR을 v11로, Mac에서 PDF 재생성·QR 해독 확인). 앱 화면 변화가 거의 없어 스테이징 화면 확인은 생략하고 배포 후 운영 도움말 PDF를 확인한다. 스테이징 keepalive용 저장소 Secret `STAGING_SUPABASE_URL`·`STAGING_SUPABASE_PUBLISHABLE_KEY`는 사용자가 2026-12-04 등록. 배포 후 사용자가 ChatGPT Sites에서 옛 v1.0 사이트를 종료한다.
6. **남은 이슈**: #91 발행 월 빈값 달력 오류(화면 재현 필요), #88 사진 저장 응답 유실 시 임시 파일 정리 조사, PR #84 Python Playwright E2E 제안, #110 외부 편집기 확인.
