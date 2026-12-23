begin;

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-1-01-c', s.set_id, s.activity,
       array['m6-1-01-c-p1', 'm6-1-01-c-p2', 'm6-1-01-c-p3',
             'm6-1-01-c-p4', 'm6-1-01-c-p5']
from (values
  ('original',       'lesson'),
  ('m6-1-01-c-r01', 'retry'),
  ('m6-1-01-c-r02', 'retry'),
  ('m6-1-01-c-r03', 'retry'),
  ('m6-1-01-c-r04', 'retry')
) as s(set_id, activity);

commit;
