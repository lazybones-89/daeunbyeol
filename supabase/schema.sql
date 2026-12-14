-- 다은별 v0.1.1 · 새 프로젝트의 SQL Editor에서 검토한 뒤 한 번만 실행합니다.
-- v0.1을 이미 적용했다면 migrate-v0.1.1.sql만 실행합니다.
-- 공개 저장소에는 이 파일의 자리표시자를 유지하세요. SQL Editor에서만
-- 아래 하이픈이 있는 0 UUID를 이메일 인증을 마친 아빠의 Auth 사용자 UUID로 바꿉니다.
-- 같은 이름의 테이블이나 함수가 이미 있다면 기존 권한과 정책을 먼저 검토하세요.
begin;

create table public.events (
  id uuid primary key,
  session_id uuid not null,
  occurred_at timestamptz not null check (isfinite(occurred_at)),
  created_at timestamptz not null default now(),
  lesson_id text not null check (lesson_id ~ '^[a-z0-9_-]{1,96}$'),
  type text not null check (type in ('lesson_start', 'answer', 'lesson_complete')),
  phase text check (phase in ('practice', 'review', 'wrong')),
  duration_ms bigint not null default 0 check (duration_ms >= 0),
  stars smallint not null default 0 check (stars between 0 and 2),
  problem_id text check (problem_id ~ '^[a-z0-9_-]{1,96}$'),
  attempt smallint check (attempt in (1, 2)),
  correct boolean,
  note_state text check (note_state in ('added', 'learning', 'graduated')),
  score smallint,
  total smallint,
  constraint answer_fields check (
    case when type = 'answer' then
      phase is not null and problem_id is not null and attempt is not null and correct is not null
    else
      problem_id is null and attempt is null and correct is null and note_state is null
    end
  ),
  constraint completion_fields check (
    case when type = 'lesson_complete' then
      total is not null and total between 1 and 100 and score is not null and score between 0 and total
    else
      score is null and total is null
    end
  ),
  constraint star_delta check (
    case type when 'lesson_start' then stars = 0 when 'lesson_complete' then stars <= 1 else true end
  )
);
create index events_recent on public.events (occurred_at desc, id desc);
alter table public.events enable row level security;
revoke all privileges on table public.events from public, anon, authenticated;
grant usage on schema public to anon, authenticated;
-- 서버 수신 시각(created_at)은 앱에서 지정할 수 없습니다.
grant insert (id, session_id, occurred_at, lesson_id, type, phase, duration_ms, stars,
              problem_id, attempt, correct, note_state, score, total) on public.events to anon;
grant select on public.events to authenticated;

-- 등록된 계정만 허용합니다. 기본값은 아무도 읽을 수 없습니다.
-- 이 함수는 사용자 정보나 레코드를 반환하지 않고 접속자 본인의 권한만 확인합니다.
create function public.is_dad() returns boolean
language sql stable security invoker set search_path = ''
as $$
  select coalesce(
    auth.uid() = nullif(
      '00000000-0000-0000-0000-000000000000'::uuid,
      '00000000000000000000000000000000'::uuid
    )
    and coalesce(auth.jwt() ->> 'email', '') <> ''
    and coalesce(auth.jwt() ->> 'is_anonymous', 'false') = 'false',
    false
  );
$$;
revoke all privileges on function public.is_dad() from public, anon, authenticated;
grant execute on function public.is_dad() to authenticated;

create policy learning_append on public.events
  for insert to anon with check (true);
create policy dad_read on public.events
  for select to authenticated using ((select public.is_dad()));

commit;
