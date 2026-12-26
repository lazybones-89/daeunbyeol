begin;

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-01-a', s.set_id, s.activity,
       array['m6-2-01-a-p1', 'm6-2-01-a-p2', 'm6-2-01-a-p3',
             'm6-2-01-a-p4', 'm6-2-01-a-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-01-a-r01', 'retry'),
  ('m6-2-01-a-r02', 'retry'),
  ('m6-2-01-a-r03', 'retry'),
  ('m6-2-01-a-r04', 'retry')
) as s(set_id, activity);

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-01-b', s.set_id, s.activity,
       array['m6-2-01-b-p1', 'm6-2-01-b-p2', 'm6-2-01-b-p3',
             'm6-2-01-b-p4', 'm6-2-01-b-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-01-b-r01', 'retry'),
  ('m6-2-01-b-r02', 'retry'),
  ('m6-2-01-b-r03', 'retry'),
  ('m6-2-01-b-r04', 'retry')
) as s(set_id, activity);

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-01-c', s.set_id, s.activity,
       array['m6-2-01-c-p1', 'm6-2-01-c-p2', 'm6-2-01-c-p3',
             'm6-2-01-c-p4', 'm6-2-01-c-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-01-c-r01', 'retry'),
  ('m6-2-01-c-r02', 'retry'),
  ('m6-2-01-c-r03', 'retry'),
  ('m6-2-01-c-r04', 'retry')
) as s(set_id, activity);

commit;
