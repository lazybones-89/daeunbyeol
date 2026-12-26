begin;

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-02-a', s.set_id, s.activity,
       array['m6-2-02-a-p1', 'm6-2-02-a-p2', 'm6-2-02-a-p3',
             'm6-2-02-a-p4', 'm6-2-02-a-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-02-a-r01', 'retry'),
  ('m6-2-02-a-r02', 'retry'),
  ('m6-2-02-a-r03', 'retry'),
  ('m6-2-02-a-r04', 'retry')
) as s(set_id, activity);

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-02-b', s.set_id, s.activity,
       array['m6-2-02-b-p1', 'm6-2-02-b-p2', 'm6-2-02-b-p3',
             'm6-2-02-b-p4', 'm6-2-02-b-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-02-b-r01', 'retry'),
  ('m6-2-02-b-r02', 'retry'),
  ('m6-2-02-b-r03', 'retry'),
  ('m6-2-02-b-r04', 'retry')
) as s(set_id, activity);

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-02-c', s.set_id, s.activity,
       array['m6-2-02-c-p1', 'm6-2-02-c-p2', 'm6-2-02-c-p3',
             'm6-2-02-c-p4', 'm6-2-02-c-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-02-c-r01', 'retry'),
  ('m6-2-02-c-r02', 'retry'),
  ('m6-2-02-c-r03', 'retry'),
  ('m6-2-02-c-r04', 'retry')
) as s(set_id, activity);

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-04-a', s.set_id, s.activity,
       array['m6-2-04-a-p1', 'm6-2-04-a-p2', 'm6-2-04-a-p3',
             'm6-2-04-a-p4', 'm6-2-04-a-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-04-a-r01', 'retry'),
  ('m6-2-04-a-r02', 'retry'),
  ('m6-2-04-a-r03', 'retry'),
  ('m6-2-04-a-r04', 'retry')
) as s(set_id, activity);

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-04-b', s.set_id, s.activity,
       array['m6-2-04-b-p1', 'm6-2-04-b-p2', 'm6-2-04-b-p3',
             'm6-2-04-b-p4', 'm6-2-04-b-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-04-b-r01', 'retry'),
  ('m6-2-04-b-r02', 'retry'),
  ('m6-2-04-b-r03', 'retry'),
  ('m6-2-04-b-r04', 'retry')
) as s(set_id, activity);

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-04-c', s.set_id, s.activity,
       array['m6-2-04-c-p1', 'm6-2-04-c-p2', 'm6-2-04-c-p3',
             'm6-2-04-c-p4', 'm6-2-04-c-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-04-c-r01', 'retry'),
  ('m6-2-04-c-r02', 'retry'),
  ('m6-2-04-c-r03', 'retry'),
  ('m6-2-04-c-r04', 'retry')
) as s(set_id, activity);

commit;
