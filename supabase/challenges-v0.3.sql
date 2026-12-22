-- 다은별 v0.3 · v0.2에 새 레슨 원문과 만점 재도전 4세트를 한 번만 추가합니다.
-- 기존 세트와 ID가 충돌하면 전체 작업을 취소합니다. 일일 배정은 바꾸지 않습니다.
-- problem_ids는 앱이 보내는 원문 유형 ID입니다. 실제 숫자는 challenges-a.json의 seed로 정합니다.
begin;
insert into private.reward_sets (lesson_id, set_id, activity, problem_ids)
select 'm6-1-01-a', s.set_id, s.activity,
       array['m6-1-01-a-p1', 'm6-1-01-a-p2', 'm6-1-01-a-p3',
             'm6-1-01-a-p4', 'm6-1-01-a-p5']
from (values
  ('original',       'lesson'),
  ('m6-1-01-a-r01', 'retry'),
  ('m6-1-01-a-r02', 'retry'),
  ('m6-1-01-a-r03', 'retry'),
  ('m6-1-01-a-r04', 'retry')
) as s(set_id, activity);
commit;
