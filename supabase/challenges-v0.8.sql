begin;

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-1-02-b', s.set_id, s.activity,
       array['m6-1-02-b-p1', 'm6-1-02-b-p2', 'm6-1-02-b-p3',
             'm6-1-02-b-p4', 'm6-1-02-b-p5']
from (values
  ('original',       'lesson'),
  ('m6-1-02-b-r01', 'retry'),
  ('m6-1-02-b-r02', 'retry'),
  ('m6-1-02-b-r03', 'retry'),
  ('m6-1-02-b-r04', 'retry')
) as s(set_id, activity);

commit;
