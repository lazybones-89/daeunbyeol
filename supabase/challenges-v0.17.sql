begin;

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-05-a', s.set_id, s.activity,
       array['m6-2-05-a-p1', 'm6-2-05-a-p2', 'm6-2-05-a-p3',
             'm6-2-05-a-p4', 'm6-2-05-a-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-05-a-r01', 'retry'),
  ('m6-2-05-a-r02', 'retry'),
  ('m6-2-05-a-r03', 'retry'),
  ('m6-2-05-a-r04', 'retry')
) as s(set_id, activity);

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-05-b', s.set_id, s.activity,
       array['m6-2-05-b-p1', 'm6-2-05-b-p2', 'm6-2-05-b-p3',
             'm6-2-05-b-p4', 'm6-2-05-b-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-05-b-r01', 'retry'),
  ('m6-2-05-b-r02', 'retry'),
  ('m6-2-05-b-r03', 'retry'),
  ('m6-2-05-b-r04', 'retry')
) as s(set_id, activity);

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-05-c', s.set_id, s.activity,
       array['m6-2-05-c-p1', 'm6-2-05-c-p2', 'm6-2-05-c-p3',
             'm6-2-05-c-p4', 'm6-2-05-c-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-05-c-r01', 'retry'),
  ('m6-2-05-c-r02', 'retry'),
  ('m6-2-05-c-r03', 'retry'),
  ('m6-2-05-c-r04', 'retry')
) as s(set_id, activity);

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-06-a', s.set_id, s.activity,
       array['m6-2-06-a-p1', 'm6-2-06-a-p2', 'm6-2-06-a-p3',
             'm6-2-06-a-p4', 'm6-2-06-a-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-06-a-r01', 'retry'),
  ('m6-2-06-a-r02', 'retry'),
  ('m6-2-06-a-r03', 'retry'),
  ('m6-2-06-a-r04', 'retry')
) as s(set_id, activity);

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-06-b', s.set_id, s.activity,
       array['m6-2-06-b-p1', 'm6-2-06-b-p2', 'm6-2-06-b-p3',
             'm6-2-06-b-p4', 'm6-2-06-b-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-06-b-r01', 'retry'),
  ('m6-2-06-b-r02', 'retry'),
  ('m6-2-06-b-r03', 'retry'),
  ('m6-2-06-b-r04', 'retry')
) as s(set_id, activity);

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-2-06-c', s.set_id, s.activity,
       array['m6-2-06-c-p1', 'm6-2-06-c-p2', 'm6-2-06-c-p3',
             'm6-2-06-c-p4', 'm6-2-06-c-p5']
from (values
  ('original',       'lesson'),
  ('m6-2-06-c-r01', 'retry'),
  ('m6-2-06-c-r02', 'retry'),
  ('m6-2-06-c-r03', 'retry'),
  ('m6-2-06-c-r04', 'retry')
) as s(set_id, activity);

commit;
