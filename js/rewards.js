import { shift, testDay } from './review.js';

// 이 파일은 기기에서 공부 직후 보여 줄 예상량만 계산한다.
// 승인, 예약 및 확정 적립은 인증된 아빠 전용 서버 함수에서 처리한다.
export function rewardDay(date = new Date()) {
  return testDay() || new Date(date.getTime() + 9 * 3600000).toISOString().slice(0, 10);
}

export const emptyReward = () => ({ lesson: 0, eighty: 0, perfect: 0, daily: 0 });
export const earned = r => r.lesson + r.eighty + r.perfect + r.daily;

export function lessonReward(previous, solo, total) {
  return {
    lesson: previous < 2 ? 2 : 0,
    eighty: previous < 3 && solo * 5 >= total * 4 ? 1 : 0,
    perfect: previous < 4 && solo === total ? 1 : 0,
    daily: 0
  };
}

export const retryAvailable = lesson => Boolean(lesson.challenges?.retry?.length);
export const dailySet = (lesson, day) => lesson?.challenges?.daily?.find(set => set.day === day);
const claimed = (state, set) => state.dailyAwards.some(a => a.day === set.day || a.setId === set.id);

export function dailyStatus(state, lesson, date = rewardDay()) {
  const set = dailySet(lesson, date);
  if (state.firstLessonDay === date && dailySet(lesson, shift(date, 1))) return 'tomorrow';
  if (!set) return 'closed';
  if (state.dailySession?.setId === set.id) return 'resume';
  if (claimed(state, set)) return 'done';
  if (!state.firstLessonDay) return 'locked';
  return state.firstLessonDay < date ? 'ready' : 'closed';
}

// 회차의 마지막 풀이까지 확인한 시점에 한 번만 호출한다.
export function awardCompletion(state, lesson, t, date = rewardDay()) {
  const progress = state.lessons[lesson.id];
  let reward = emptyReward();
  if (t.activity === 'daily') {
    const set = dailySet(lesson, date);
    const eligible = state.firstLessonDay ? state.firstLessonDay < date : t.otherDevice;
    if (eligible && set && set.id === t.setId && t.score === 2 && !claimed(state, set)) {
      state.dailyAwards.push({ day: date, setId: set.id });
      reward.daily = 1;
    }
  } else if ((t.activity === 'lesson' && !progress.stars) ||
             (t.activity === 'retry' && progress.stars && lesson.challenges?.retry?.some(set => set.id === t.setId))) {
    reward = lessonReward(progress.stars, t.solo, lesson.problems.length);
    progress.stars += earned(reward);
    state.firstLessonDay ||= date;
    if (t.activity === 'retry') progress.retryCount++;
  }
  state.stars += earned(reward);
  return reward;
}
