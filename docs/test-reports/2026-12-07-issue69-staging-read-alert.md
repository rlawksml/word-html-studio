# #69 스테이징 DB 읽기와 실패 알림 확인

2026-12-07 KST. 이전 예약 실행 [47677980850](https://github.com/rlawksml/word-html-studio/actions/runs/47677980850)은 운영 Workspace 200, 스테이징 401인데도 성공으로 종료했다. 기존 정기 점검은 유지한다.

## 변경 범위

- 운영 점검의 GET 대상과 동작은 유지한다. 운영·스테이징을 분리해 어느 한쪽의 오류로 다른 쪽 조회가 건너뛰어지지 않는다.
- 스테이징은 고정 프로젝트 ref의 GET RPC에서 HTTP 200과 JSON 불리언 true를 받은 경우에만 성공. 키 누락, 인증/권한·통신 오류, 마커 없음, 예상하지 않은 응답은 실패. 키와 응답 본문은 출력하지 않는다.
- 수동 `test_failure_notification` 모드는 토큰 권한·Secret·DB 조회·외부 요청 없이 의도적으로 실패한다. 실제 알림의 수신 여부는 GitHub 알림함 또는 수신자 확인으로 별도 검증한다. 수동 발신과 예약 실행 알림의 수신 계정이 같은지도 확인한다.
- `staging_only` 모드는 운영에 요청을 보내지 않는다.

## 스테이징 전용 함수 (승인 후 적용)

기존 스키마는 공개 키 역할에 업무 테이블과 마커 테이블 SELECT를 허용하지 않는다. 서버 Secret/서비스 역할 키를 GitHub에 넣거나 기존 테이블 권한을 넓히지 않는다. 다음 SQL은 자동 마이그레이션이 아니며, **별도 승인 후 스테이징 `kriyjyyudngtibrtkylf` SQL Editor에서만** 실행한다. 대시보드의 정확한 프로젝트 ref와 동일 이름 함수가 아직 없는지 먼저 확인한다. 아래 CREATE는 기존 함수에 덮어쓰지 않는다.

```sql
begin;

create function public.staging_workspace_readable()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, pg_temp
as $$
  select exists (
    select 1 from public.app_schema_versions
    where component = 'workspace' and version > 0
  );
$$;

revoke all on function public.staging_workspace_readable()
  from public, anon, authenticated, service_role;
grant execute on function public.staging_workspace_readable() to anon;

commit;
```

2026-12-07 승인 후 정확한 스테이징 ref에서 적용했다. 적용 트랜잭션에서 anon 함수 실행 허용, authenticated/service_role 실행 불허, anon의 마커·책방·소식 테이블 직접 SELECT 불허 및 함수의 실제 true 반환을 단언했다. 커밋 후 확인 결과는 `marker_readable=true`, `anon_can_call=true`, `marker_table_stays_private=true`였다. 운영 DB/설정 또는 기존 GitHub Secret은 변경하지 않았다.

## 판정

- 로컬 테스트: `node --test apps/web/tests/supabase-keepalive-workflow.test.mjs` 6/6 PASS. 응답을 모의하고 실제 데이터에 접속하지 않았다.
- [수동 합성 실패 실행 47766046357](https://github.com/rlawksml/word-html-studio/actions/runs/47766046357): 의도된 시험만 failure, 운영·스테이징 점검은 모두 skipped. 예약 실행과 같은 발신 계정이다. 조회 시점 GitHub 알림 API에 일치 항목이 없었으며 이메일 실제 수신은 미확인이다.
- [스테이징 전용 실행 47766639835](https://github.com/rlawksml/word-html-studio/actions/runs/47766639835), 2026-12-07 15:48 KST: 실제 마커 조회 PASS. 운영 조회와 합성 알림 시험 작업은 모두 skipped.
- ~~자동 점검 대체는 아직 NO-GO~~ → 2026-12-15 GO (아래 추가 기록).

## 추가 기록 (2026-12-15 KST)

- 기존 점검의 한계가 실제로 드러남: 401만 받던 스테이징이 12-07 실조회 후 약 7일 만에 일시정지되어 예약 실행 [49470097007](https://github.com/rlawksml/word-html-studio/actions/runs/49470097007) 등이 DNS 오류로 실패. 운영은 계속 200.
- 대시보드에서 스테이징 프로젝트 재개(데이터 유지). 수동 실행 [49550319815](https://github.com/rlawksml/word-html-studio/actions/runs/49550319815) 운영 200·스테이징 도달 확인.
- 실패 알림 메일 수신 확인: 수동 실패 실행 [49549987972](https://github.com/rlawksml/word-html-studio/actions/runs/49549987972)에 대해 22:22 KST 메일("All jobs have failed")을 사용자가 받음.
- 재개된 DB에서 이 브랜치 `staging_only` 실행 [49551200424](https://github.com/rlawksml/word-html-studio/actions/runs/49551200424) PASS(마커 실조회 true).
- 판정: GO. main에 반영되어야 예약 실행이 실조회로 바뀐다.
