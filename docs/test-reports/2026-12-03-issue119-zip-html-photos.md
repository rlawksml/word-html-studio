# Issue #119 작업파일 ZIP의 HTML에 사진 표시 — 2026-12-03

- 기준: develop `18a4f47`. 브랜치 `codex/v1.3-issue-119-zip-html-photos`.
- 데이터: 합성 값만 사용. DB·Storage·운영 변경 없음.

## 변경

- `lib/news-zip-package.ts`: 작업파일 ZIP의 `.html`을 `generatedHtml(…, true)`로 만들고, 사진 주소를 같은 ZIP의 `사진/<파일명>` 상대 경로로 바꾼다. 폴더명과 파일명은 각각 `encodeURIComponent`로 인코딩해 `#`·`%`·`?`가 경로를 깨지 않게 한다. 원본 Submission은 바꾸지 않는다.
- 복사용 TXT와 화면의 HTML 복사는 기존 `IMAGE` 주석 형식 그대로다. 사진 ZIP(HTML 없음)은 변경 없음.

## 검증

| 항목 | 결과 |
|---|---|
| ZIP-PLAN-01 갱신(사진 순서·경로가 `photos`와 일치, 원격 URL 미포함, 원본 불변, TXT 동일) | 로컬 strip-types PASS |
| ZIP-PLAN-02 신규(악성·특수문자 파일명과 제목에서 경로가 사진 폴더 밖으로 안 나감, escape 유지) | 로컬 strip-types PASS |
| 실제 ZIP 생성(JSZip 3.10.1) → 압축 해제 → Chromium으로 `.html` 열기 | 사진 2장 모두 로드(120x80), 파일명에 `#`·`%` 포함 |
| 전체 `npm test`·lint·typecheck·build | GitHub Actions `verify` |
