begin;

insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-1-02-a', s.set_id, s.activity,
       array['m6-1-02-a-p1', 'm6-1-02-a-p2', 'm6-1-02-a-p3',
             'm6-1-02-a-p4', 'm6-1-02-a-p5']
from (values
  ('original',       'lesson'),
  ('m6-1-02-a-r01', 'retry'),
  ('m6-1-02-a-r02', 'retry'),
  ('m6-1-02-a-r03', 'retry'),
  ('m6-1-02-a-r04', 'retry')
) as s(set_id, activity);

commit;
