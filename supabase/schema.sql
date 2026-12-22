-- 다은별 v0.2 · 새 프로젝트에서만 SQL Editor로 검토 후 한 번만 실행합니다.
-- v0.1.1이 설치된 경우 migrate-v0.2.sql만 사용하세요.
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

-- 기존 Auth 사용자 UUID와 과거 이벤트는 그대로 둡니다. v0.1.1 점수/별은 이월하지 않습니다.
-- public만 앱 API에 노출합니다. private, daeunbyeol_internal은 노출하지 않습니다.
-- 전용 NOLOGIN 역할과 스키마를 새로 만드는 1회성 설치입니다. 이름이 겹치면 중단됩니다.
create role daeunbyeol_writer nologin noinherit nobypassrls;
grant daeunbyeol_writer to current_user;
create schema if not exists private;
create schema daeunbyeol_internal;
revoke all on schema daeunbyeol_internal from public, anon, authenticated;
grant usage on schema daeunbyeol_internal to authenticated;
grant usage on schema private, public to daeunbyeol_writer;
grant usage, create on schema daeunbyeol_internal to daeunbyeol_writer;

alter table public.events
  add column reward_version smallint not null default 1 check (reward_version in (1,2)),
  add column activity text check (activity in ('lesson','retry','daily','free')),
  add column set_id text check (set_id ~ '^[a-z0-9_-]{1,96}$'),
  add column hint_before_submit boolean,
  add constraint reward_shape check (case when reward_version = 1 then
    activity is null and set_id is null and hint_before_submit is null
  else
    stars = 0 and activity is not null
    and ((activity = 'free' and set_id is null) or (activity <> 'free' and set_id is not null))
    and ((type = 'answer') = (hint_before_submit is not null))
  end);
create index reward_sessions on public.events(session_id) where reward_version = 2;
grant insert (reward_version,activity,set_id,hint_before_submit) on public.events to anon;
grant select on public.events to daeunbyeol_writer;
create policy reward_event_read on public.events for select to daeunbyeol_writer using (true);

-- 재도전은 기존 다섯 유형, 일일 세트는 서로 다른 두 유형의 전체 문제 ID를 등록합니다.
-- 새 문제는 검수 후 data/math/challenges.json과 같은 ID, 같은 한국 날짜로 추가합니다.
create table private.reward_sets (
  lesson_id text not null check (lesson_id ~ '^[a-z0-9_-]{1,96}$'),
  set_id text not null check (set_id ~ '^[a-z0-9_-]{1,96}$'),
  activity text not null check (activity in ('lesson','retry','daily')),
  problem_ids text[] not null check (array_position(problem_ids, null) is null),
  assigned_day date,
  primary key (lesson_id,set_id),
  check ((activity = 'lesson') = (set_id = 'original')),
  check (case when activity = 'daily'
         then assigned_day is not null and cardinality(problem_ids) = 2
         else assigned_day is null and cardinality(problem_ids) = 5 end)
);
create unique index daily_set_id on private.reward_sets(set_id) where activity = 'daily';
insert into private.reward_sets (lesson_id,set_id,activity,problem_ids) values
  ('m6-1-01-b','original','lesson',array['m6-1-01-b-p1','m6-1-01-b-p2','m6-1-01-b-p3',
                                         'm6-1-01-b-p4','m6-1-01-b-p5']);

create table private.wish_catalog (
  sku text not null check (sku ~ '^[a-z0-9_-]{1,32}$'),
  catalog_version integer not null check (catalog_version > 0),
  cost integer not null check (cost > 0),
  active boolean not null default true,
  primary key (sku,catalog_version)
);
insert into private.wish_catalog(sku,catalog_version,cost) values
  ('small',1,4), ('menu',1,8), ('place',1,12), ('big',1,16);

create table public.wish_requests (
  id uuid primary key,
  sku text not null check (sku ~ '^[a-z0-9_-]{1,32}$'),
  catalog_version integer not null,
  cost integer not null check (cost > 0),
  status text not null default 'pending' check (status in ('pending','approved','declined','completed','released')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  approved_at timestamptz,
  closed_at timestamptz,
  available_after integer check (available_after >= 0),
  foreign key (sku,catalog_version) references private.wish_catalog(sku,catalog_version)
);
alter table public.wish_requests enable row level security;
revoke all privileges on public.wish_requests from public, anon, authenticated;
grant insert (id,sku,catalog_version) on public.wish_requests to anon;
grant select on public.wish_requests to authenticated;
grant select, update(status,updated_at,approved_at,closed_at,available_after)
  on public.wish_requests to daeunbyeol_writer;
create policy child_request on public.wish_requests for insert to anon
  with check (status = 'pending' and available_after is null and approved_at is null and closed_at is null);
create policy dad_wishes on public.wish_requests for select to authenticated using ((select public.is_dad()));
create policy worker_read on public.wish_requests for select to daeunbyeol_writer using (true);
create policy worker_update on public.wish_requests for update to daeunbyeol_writer using (true) with check (true);

-- 최초 접수 시점 가격만 기록합니다. 익명 클라이언트는 가격과 상태를 지정할 수 없습니다.
create function daeunbyeol_internal.price_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select c.cost into new.cost from private.wish_catalog c
    where c.sku = new.sku and c.catalog_version = new.catalog_version and c.active;
  if not found then raise exception 'wish_catalog_changed' using errcode = '22023'; end if;
  return new;
end $$;
revoke all on function daeunbyeol_internal.price_request() from public, anon, authenticated;
create trigger price_request before insert on public.wish_requests
  for each row execute function daeunbyeol_internal.price_request();

-- 하나의 가족입니다. 승인 트랜잭션은 항상 이 행을 먼저 잠급니다.
create table private.star_account (singleton boolean primary key check (singleton));
insert into private.star_account values(true);
create table private.star_ledger (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('operation','lesson','daily','reserve','release','spend')),
  amount integer not null check (amount >= 0),
  operation_id uuid not null,
  command jsonb,
  session_id uuid,
  lesson_id text,
  set_id text,
  tier integer,
  day date not null,
  request_id uuid references public.wish_requests(id),
  created_at timestamptz not null default now(),
  constraint entry_shape check (case
    when kind = 'operation' then amount = 0 and command is not null
    when kind = 'lesson' then session_id is not null and lesson_id is not null and set_id is not null
      and tier is not null and tier in (2,3,4) and amount = case tier when 2 then 2 else 1 end
    when kind = 'daily' then session_id is not null and lesson_id is not null and set_id is not null and amount = 1
    else request_id is not null and amount > 0 end)
);
-- 동작 로그는 처리 성공과 같은 트랜잭션에 남깁니다. 이월 0개라 초기 적립 행이 없습니다.
create unique index reward_operation_once on private.star_ledger(operation_id) where kind = 'operation';
create unique index reward_tier_once on private.star_ledger(lesson_id,tier) where kind = 'lesson';
create unique index reward_day_once on private.star_ledger(day) where kind = 'daily';
create unique index reward_set_once on private.star_ledger(set_id) where kind = 'daily';
create unique index reserve_once on private.star_ledger(request_id) where kind = 'reserve';
create unique index resolve_once on private.star_ledger(request_id) where kind in ('release','spend');
create index reward_credit_session on private.star_ledger(session_id) where session_id is not null;

revoke all on private.star_account, private.star_ledger, private.reward_sets, private.wish_catalog
  from public, anon, authenticated;
grant select on private.star_account, private.star_ledger, private.reward_sets, private.wish_catalog
  to daeunbyeol_writer;
grant update(singleton) on private.star_account to daeunbyeol_writer;
grant insert on private.star_ledger to daeunbyeol_writer;

-- auth 스키마의 권한을 새 역할에 부여하지 않습니다. 설치자 권한으로 기존 검사만 호출합니다.
create function daeunbyeol_internal.is_dad() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_dad() is true
$$;
revoke all on function daeunbyeol_internal.is_dad() from public, anon, authenticated;
grant execute on function daeunbyeol_internal.is_dad() to daeunbyeol_writer;

create view private.star_totals with (security_invoker = true) as
with amounts as (
  select coalesce(sum(amount) filter (where kind in ('lesson','daily')),0)::integer as earned,
    coalesce(sum(case when kind = 'reserve' then amount when kind in ('release','spend') then -amount else 0 end),0)::integer as reserved,
    coalesce(sum(amount) filter (where kind = 'spend'),0)::integer as spent,
    coalesce(sum(amount) filter (where kind in ('lesson','daily')
      and day >= date_trunc('week',now() at time zone 'Asia/Seoul')::date),0)::integer as week_earned
  from private.star_ledger
)
select *, earned - reserved - spent as available from amounts;

-- 전송 순서와 관계없이 시작·완료 각 1건, 문제별 1차 답과 필요한 2차 답을 검증합니다.
-- 익명 기기의 정답 여부는 본인 증명이 아닙니다. 이 뷰는 적립 '후보'만 제시합니다.
create view private.reward_candidates with (security_invoker = true) as
with heads as (
  select e.session_id, min(e.lesson_id) as lesson_id, min(e.activity) as activity, min(e.set_id) as set_id,
    max(e.created_at) filter (where e.type = 'lesson_complete') as created_at,
    (max(e.occurred_at) filter (where e.type = 'lesson_complete') at time zone 'Asia/Seoul')::date as device_day,
    max(e.score) as reported_score, max(e.total) as reported_total,
    count(*) filter (where e.type = 'lesson_start') = 1
      and count(*) filter (where e.type = 'lesson_complete') = 1
      and count(distinct (e.lesson_id,e.activity,e.set_id)) = 1
      and bool_and(e.type = 'answer' or e.phase is not distinct from 'practice') as valid
  from public.events e
  where e.reward_version = 2 and e.activity <> 'free'
    and not exists (select 1 from private.star_ledger l where l.session_id = e.session_id)
  group by e.session_id having count(*) filter (where e.type = 'lesson_complete') > 0
), answers as (
  select e.session_id,e.problem_id,
    count(*) filter (where e.attempt = 1) as firsts,
    count(*) filter (where e.attempt = 2) as retries,
    bool_or(e.correct and e.attempt = 1) as first_correct,
    bool_or(e.correct and e.attempt = 1 and not e.hint_before_submit) as solo,
    bool_or(e.correct) as solved
  from public.events e
  where e.reward_version = 2 and e.activity <> 'free' and e.type = 'answer' and e.phase = 'practice'
  group by e.session_id,e.problem_id
), assessed as (
  select h.*, r.assigned_day, a.solo, a.score, a.total,
    (h.created_at at time zone 'Asia/Seoul')::date as received_day,
    h.valid and r.set_id is not null and a.matched and a.total = cardinality(r.problem_ids)
      and h.reported_score = a.score and h.reported_total = a.total as complete
  from heads h
  left join private.reward_sets r using (lesson_id,activity,set_id)
  cross join lateral (
    select count(*)::integer as total, count(*) filter (where x.solo)::integer as solo,
      count(*) filter (where x.solved)::integer as score,
      bool_and(x.problem_id = any(r.problem_ids) and x.firsts = 1
        and x.retries = case when x.first_correct then 0 else 1 end) as matched
    from answers x where x.session_id = h.session_id
  ) a
), levels as (
  select a.*, coalesce(a.assigned_day,least(a.received_day, a.device_day)) as day,
    coalesce((select max(l.tier) from private.star_ledger l
      where l.kind = 'lesson' and l.lesson_id = a.lesson_id),0) as prior,
    case when a.solo = 5 then 4 when a.solo >= 4 then 3 else 2 end as tier
  from assessed a
), checked as (
  select x.*,
    case
      when x.complete is not true then 'invalid'
      when x.assigned_day > x.received_day or x.day > (now() at time zone 'Asia/Seoul')::date then 'future'
      when x.activity = 'daily' and exists (
        select 1 from private.star_ledger l where l.kind = 'daily' and (l.day = x.day or l.set_id = x.set_id)
      ) then 'duplicate'
      when x.activity = 'daily' and not exists (
        select 1 from private.star_ledger l where l.kind = 'lesson' and l.tier = 2 and l.day < x.day
      ) then 'needs_lesson'
      when x.activity = 'retry' and x.prior = 0 then 'needs_lesson'
      when x.activity = 'lesson' and x.prior > 0 then 'duplicate'
      when x.activity = 'retry' and x.prior >= x.tier then 'duplicate'
    end as warning
  from levels x
)
select x.session_id,x.activity,x.lesson_id,x.set_id,x.day,x.created_at,x.solo,x.score,x.total,
  (x.received_day <> x.day or x.device_day <> x.day) as late, x.warning,
  case when x.warning is not null then 0 when x.activity = 'daily' then 1 else x.tier - x.prior end as gain,
  case when x.warning is not null then '[]'::jsonb
       when x.activity = 'daily' then jsonb_build_array(jsonb_build_object('key','daily:'||x.day,'amount',1))
       else (select jsonb_agg(jsonb_build_object('key',x.lesson_id||':'||n,'tier',n,
                           'amount',case when n = 2 then 2 else 1 end) order by n)
             from generate_series(greatest(2,x.prior+1),x.tier) as n) end as grants
from checked x
where x.complete is not true or x.activity <> 'daily' or x.score = 2;
revoke all on private.reward_candidates, private.star_totals from public, anon, authenticated;
grant select on private.reward_candidates, private.star_totals to daeunbyeol_writer;

create function daeunbyeol_internal.dad_rewards() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if daeunbyeol_internal.is_dad() is not true then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return (select to_jsonb(t) || jsonb_build_object(
    'wishes', coalesce((select jsonb_agg(to_jsonb(w) order by w.created_at desc,w.id)
                          from public.wish_requests w),'[]'::jsonb),
    'candidates', coalesce((select jsonb_agg(to_jsonb(c) order by c.created_at desc,c.session_id)
                              from private.reward_candidates c),'[]'::jsonb)
  ) from private.star_totals t);
end $$;

-- 하나의 승인에서 공부 확정·요청 변경·장부 반영은 모두 성공하거나 모두 취소됩니다.
create function daeunbyeol_internal.dad_reward_action(payload jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  op uuid;
  cmd text;
  rid uuid;
  selected_ids uuid[];
  late_ids uuid[];
  request_row public.wish_requests%rowtype;
  c record;
  g jsonb;
  gained integer := 0;
  balance integer;
  inserted integer;
  seen integer := 0;
  accepted_originals text[] := '{}';
  today date := (now() at time zone 'Asia/Seoul')::date;
  result jsonb;
begin
  if daeunbyeol_internal.is_dad() is not true then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  op := (payload->>'operation_id')::uuid;
  cmd := payload->>'action';
  rid := (payload->>'request_id')::uuid;
  selected_ids := array(select jsonb_array_elements_text(payload->'session_ids')::uuid);
  late_ids := array(select jsonb_array_elements_text(payload->'late_session_ids')::uuid);
  if op is null or cmd is null or cmd not in ('approve','decline','confirm','complete','release')
    or (cmd = 'confirm') <> (rid is null)
    or (cmd = 'confirm' and cardinality(selected_ids) = 0)
    or (cmd not in ('approve','confirm') and cardinality(selected_ids) > 0)
    or not (late_ids <@ selected_ids) or array_position(late_ids,null) is not null
    or array_position(selected_ids,null) is not null then
    raise exception 'invalid_operation' using errcode = '22023';
  end if;

  perform 1 from private.star_account where singleton for update;
  if not found then raise exception 'missing_account'; end if;
  result := jsonb_build_object('ok',true,'operation_id',op);
  if exists (select 1 from private.star_ledger where kind = 'operation' and operation_id = op) then
    if exists (select 1 from private.star_ledger where kind = 'operation' and operation_id = op and command = payload)
    then return result; end if;
    raise exception 'operation_conflict' using errcode = '22023';
  end if;

  select available into balance from private.star_totals;
  if rid is not null then
    select * into request_row from public.wish_requests where id = rid for update;
    if not found or request_row.status <> (case when cmd in ('approve','decline') then 'pending' else 'approved' end)
    then raise exception 'state_changed' using errcode = '22023'; end if;
  end if;
  if balance is distinct from (payload->>'expected_available')::integer
     or coalesce(request_row.cost,0) is distinct from (payload->>'expected_cost')::integer then
    raise exception 'amount_changed' using errcode = '22023';
  end if;

  for c in select * from private.reward_candidates where session_id = any(selected_ids)
             order by day, created_at, session_id loop
    if c.warning is not null or c.gain <= 0 or c.late <> (c.session_id = any(late_ids)) then
      raise exception 'check_session' using errcode = '22023';
    end if;
    if c.activity = 'lesson' then
      if c.lesson_id = any(accepted_originals) then
        raise exception 'choose_one_original' using errcode = '22023';
      end if;
      accepted_originals := array_append(accepted_originals,c.lesson_id);
    end if;
    seen := seen + 1;
    for g in select value from jsonb_array_elements(c.grants) loop
      insert into private.star_ledger (kind,amount,operation_id,session_id,lesson_id,set_id,tier,day)
        values(case when c.activity = 'daily' then 'daily' else 'lesson' end,
          (g->>'amount')::integer, op,c.session_id,c.lesson_id,c.set_id,(g->>'tier')::integer,c.day)
        on conflict do nothing returning amount into inserted;
      gained := gained + coalesce(inserted,0);
    end loop;
  end loop;
  if seen <> cardinality(selected_ids) or gained is distinct from (payload->>'expected_gain')::integer then
    raise exception 'study_changed' using errcode = '22023';
  end if;
  balance := balance + gained;
  if cmd = 'approve' and balance < request_row.cost then
    raise exception 'insufficient_stars' using errcode = '22023';
  end if;

  if cmd in ('approve','release','complete') then
    insert into private.star_ledger(kind,amount,operation_id,request_id,day)
      values(case cmd when 'approve' then 'reserve' when 'release' then 'release' else 'spend' end,
             request_row.cost,op,rid,today);
  end if;
  if rid is not null then
    update public.wish_requests set
      status = case cmd when 'approve' then 'approved' when 'decline' then 'declined'
                        when 'complete' then 'completed' else 'released' end,
      approved_at = case when cmd = 'approve' then now() else approved_at end,
      closed_at = case when cmd <> 'approve' then now() else null end,
      updated_at = now(),
      available_after = balance + case cmd when 'approve' then -request_row.cost
                                           when 'release' then request_row.cost else 0 end
    where id = rid;
    if not found then raise exception 'state_changed' using errcode = '22023'; end if;
  end if;
  insert into private.star_ledger (kind, amount, operation_id, command, day)
    values('operation',0,op,payload,today);
  return result;
end $$;

-- 공개 진입점은 호출자 권한으로 한 번 더 검사합니다. 내부 함수에 표 접근 권한만 둡니다.
create function public.dad_rewards() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  if public.is_dad() is not true then raise exception 'forbidden' using errcode = '42501'; end if;
  return daeunbyeol_internal.dad_rewards();
end $$;
create function public.dad_reward_action(payload jsonb) returns jsonb
language plpgsql volatile security invoker set search_path = '' as $$
begin
  if public.is_dad() is not true then raise exception 'forbidden' using errcode = '42501'; end if;
  return daeunbyeol_internal.dad_reward_action(payload);
end $$;

revoke all on function public.dad_rewards(), public.dad_reward_action(jsonb),
  daeunbyeol_internal.dad_rewards(), daeunbyeol_internal.dad_reward_action(jsonb)
  from public, anon, authenticated;
grant execute on function public.dad_rewards(), public.dad_reward_action(jsonb),
  daeunbyeol_internal.dad_rewards(), daeunbyeol_internal.dad_reward_action(jsonb) to authenticated;
alter function daeunbyeol_internal.dad_rewards() owner to daeunbyeol_writer;
alter function daeunbyeol_internal.dad_reward_action(jsonb) owner to daeunbyeol_writer;
alter function daeunbyeol_internal.price_request() owner to daeunbyeol_writer;
revoke create on schema daeunbyeol_internal from daeunbyeol_writer;
revoke daeunbyeol_writer from current_user;
commit;
