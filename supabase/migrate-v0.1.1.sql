-- 다은별 v0.1에만 적용합니다. 기존 계정 설정과 RLS 정책을 유지합니다.
begin;

-- 이전 기록은 수신 시각을 알 수 없으므로 기존 공부 시각을 보존합니다.
-- 기본값을 나중에 지정해 과거 기록이 오늘 공부한 것으로 집계되는 일을 막습니다.
alter table public.events add column if not exists created_at timestamptz;
update public.events set created_at = occurred_at where created_at is null;
alter table public.events alter column created_at set default now();
alter table public.events alter column created_at set not null;

-- 테이블 전체의 추가 권한을 거두고 앱에서 보내는 열만 허용합니다.
revoke insert on public.events from anon;
grant insert (id, session_id, occurred_at, lesson_id, type, phase, duration_ms, stars,
              problem_id, attempt, correct, note_state, score, total) on public.events to anon;

commit;
