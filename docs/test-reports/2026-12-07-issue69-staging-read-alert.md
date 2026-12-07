# #69 스테이징 DB 읽기와 실패 알림 확인

2026-12-07 KST. 이전 예약 실행 [47677980850](https://github.com/rlawksml/word-html-studio/actions/runs/47677980850)은 운영 Workspace 200, 스테이징 401인데도 성공으로 종료했다. 기존 정기 점검은 유지한다.

## 변경 범위

- 운영 점검의 GET 대상과 동작은 유지한다. 운영·스테이징을 분리해 어느 한쪽의 오류로 다른 쪽 조회가 건너뛰어지지 않는다.
- 스테이징은 고정 프로젝트 ref의 GET RPC에서 HTTP 200과 JSON 불리언 true를 받은 경우에만 성공. 키 누락, 인증/권한·통신 오류, 마커 없음, 예상하지 않은 응답은 실패. 키와 응답 본문은 출력하지 않는다.
- 수동 `test_failure_notification` 모드는 토큰 권한·Secret·DB 조회·외부 요청 없이 의도적으로 실패한다. 실제 알림의 수신 여부는 GitHub 알림함 또는 수신자 확인으로 별도 검증한다. 수동 발신과 예약 실행 알림의 수신 계정이 같은지도 확인한다.
- `staging_only` 모드는 운영에 요청을 보내지 않는다.

## 스테이징 준비 제안 (적용 안 함)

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

사전 승인 후 함수의 소유자·`SECURITY DEFINER`·`STABLE`·`search_path`·유효 실행 권한을 확인한다. anon에 업무 테이블 SELECT가 생기지 않았는지 확인한다. 스테이징 전용 publishable key와 URL로 `staging_only` 한 번을 실행해 실제 읽기를 확인한다. 기존 GitHub 키가 401이면 스테이징 publishable key가 맞는지 확인하며 관리자 키로 우회하지 않는다.

## 판정

- 로컬 테스트: `node --test apps/web/tests/supabase-keepalive-workflow.test.mjs` 6/6 PASS. 응답을 모의하고 실제 데이터에 접속하지 않았다.
- [수동 합성 실패 실행 47766046357](https://github.com/rlawksml/word-html-studio/actions/runs/47766046357): 의도된 시험만 failure, 운영·스테이징 점검은 모두 skipped. 예약 실행과 같은 발신 계정이다. 조회 시점 GitHub 알림 API에 일치 항목이 없었으며 이메일 실제 수신은 미확인이다.
- 자동 점검 대체는 NO-GO: 스테이징의 실제 읽기 및 알림 수신 확인이 남아 있다. 기존 자동 점검을 비활성화하지 않는다. 운영 DB/설정·Worker·배포는 이번 PR 범위가 아니다.
