import { spaceGrade } from './space.js';
import { circleGrade } from './circle.js';
import { cylinderGrade } from './cylinder.js';
import { propGrade } from './prop.js';
import { decdiv2Grade } from './decdiv2.js';
import { fracdivGrade } from './fracdiv.js';
import { volumeGrade } from './volume.js';
import { ratioGrade } from './ratio.js';
import { prismGrade } from './prism.js';
import { decimalGrade } from './decimal.js';
import { today, weekCount, due, pausedReview, updateNote } from './review.js';
import { checkAnswer } from './fraction.js';
import { generateReview, reviewItem } from './generators.js';
import { enqueue, newId } from './sync.js';
import { awardCompletion, dailySet, dailyStatus, retryAvailable, rewardDay } from './rewards.js';
export { earned } from './rewards.js';

export const badgeNames = {
  'm6-1-04-done': '비와 비율',
  'm6-1-05-done': '여러 가지 그래프',
  'm6-2-01-done': '분수의 나눗셈 (2학기)',
  'm6-2-02-done': '공간과 입체',
  'm6-2-03-done': '소수의 나눗셈 (2학기)',
  'm6-2-04-done': '비례식과 비례배분',
  'm6-2-05-done': '원의 둘레와 넓이',
  'm6-2-06-done': '원기둥, 원뿔, 구',
  'm6-1-06-done': '직육면체의 겉넓이와 부피',
  'm6-1-03-done': '소수의 나눗셈',
  'first-lesson': '첫 공부', 'm6-1-01-done': '분수의 나눗셈', 'm6-1-02-done': '각기둥과 각뿔', 'three-days': '한 주에 3일', 'ten-solved': '10문제 졸업'
};
const freshPad = () => ({ mixed: false, active: 1, values: ['', '', ''] });

function badge(state, t, id) {
  if (!state.badges.includes(id)) {
    state.badges.push(id);
    t.badges.push(id);
  }
}

export function markStudy(state, t) {
  if (!state.studyDays.includes(today())) state.studyDays.push(today());
  if (weekCount(state) >= 3) badge(state, t, 'three-days');
}

function enter(t, stage, index = 0) {
  delete t.optionId;
  Object.assign(t, { stage, index, steps: 0, pad: freshPad(), questionMs: 0,
    message: '', feedback: '', attempt: 1, hintBeforeSubmit: false });
}

function record(lesson, t, fields) {
  // 이전 버전으로 시작한 세션은 끝까지 v1로 보낸다. 별 지급량은 보내지 않는다.
  const meta = t.activity === 'legacy' ? { reward_version: 1 } : {
    reward_version: 2, activity: t.activity, set_id: t.setId,
    hint_before_submit: fields.type === 'answer' ? t.hintBeforeSubmit : null
  };
  enqueue({ session_id: t.id, lesson_id: lesson.id, stars: 0,
    phase: t.mode === 'daily' ? 'practice' : t.mode, ...meta, ...fields });
}

export function begin(state, lesson, mode, problemId, otherDevice = false) {
  if (!['practice','review','wrong','daily','retry'].includes(mode)) return null;
  const progress = state.lessons[lesson.id] ?? {
    done: false, best: 0, stars: 0, retryCount: 0, resumeAt: null
  };
  const retry = mode === 'retry';
  if (retry) mode = 'practice';
  const daily = mode === 'daily';
  const date = rewardDay();
  const set = daily ? dailySet(lesson, date) : null;
  const paused = daily ? (set && state.dailySession?.setId === set.id ? state.dailySession : null) :
    mode === 'practice' ? progress.resumeAt : pausedReview(state);
  if (paused) {
    if (paused.lessonId !== lesson.id) return null;
    // 도전 자료가 일시적으로 누락돼도 저장된 세트와 입력값은 그대로 둔다.
    if (paused.activity === 'retry' && !lesson.challenges?.retry?.some(x => x.id === paused.setId)) return null;
    if (paused.mode === 'practice') state.lastLessonId = lesson.id;
    return paused;
  }

  let challenge = set;
  let activity = 'free';
  if (daily) {
    const status = dailyStatus(state, lesson, date);
    if (!set || status === 'closed' || status === 'tomorrow' || (status === 'locked' && !otherDevice)) return null;
    activity = 'daily';
  } else if (retry) {
    if (!progress.stars || !retryAvailable(lesson)) return null;
    const sets = lesson.challenges.retry;
    challenge = sets[progress.retryCount % sets.length];
    activity = 'retry';
  } else if (mode === 'practice' && !progress.stars) {
    activity = 'lesson';
  }
  // 본학습은 해당 레슨에서 먼저 고른다. 독립 복습은 전체에서 가장
  // 오래된 두 문제 중 같은 레슨만 묶고, 다른 레슨은 다음 회차로 남긴다.
  const owns = n => lesson.problems.some(p => p.id === n.problemId);
  const queue = daily || retry || lesson.reviewUnavailable ? [] :
    mode === 'wrong' ? state.wrongNote.filter(n => n.problemId === problemId && owns(n)) :
    mode === 'review' ? due(state).filter(owns) : due(state, today(), lesson);
  if (!queue.length && !daily && mode !== 'practice') return null;
  const t = {
    id: newId(), lessonId: lesson.id, mode, activity, setId: challenge?.id ?? (activity === 'lesson' ? 'original' : null),
    items: challenge?.items.map(({ problemId, seed }) => ({ problemId, seed })) ?? [],
    otherDevice: daily && otherDevice, review: queue.map(note => reviewItem(lesson, note)),
    elapsed: 0, score: 0, reviewScore: 0, solo: 0, badges: []
  };
  enter(t, challenge ? 'practice' : mode === 'wrong' ? 'wrong' : t.review.length ? 'review' : 'concept');
  state.lessons[lesson.id] = progress;
  if (mode === 'practice') {
    state.lastLessonId = lesson.id;
    progress.resumeAt = t;
  } else if (daily) state.dailySession = t;
  else state.extra = t;
  markStudy(state, t);
  record(lesson, t, { type: 'lesson_start' });
  return t;
}

export function currentProblem(lesson, t) {
  if (t.stage === 'practice' && !t.items.length) return lesson.problems[t.index];
  const {problemId, seed} = (t.stage === 'practice' ? t.items : t.review)[t.index];
  return generateReview(lesson.problems.find(p => p.id === problemId), seed);
}

function acceptingAnswer(t) {
  return !t.completed && ['practice','review','wrong'].includes(t.stage) &&
    (t.feedback === '' || t.feedback === 'hint');
}

// 보이는지와 이미 본 적이 있는지를 구분한다. 사용 기록은 enter에서만 초기화한다.
export function toggleHint(t) {
  if (!acceptingAnswer(t)) return false;
  t.feedback = t.feedback === 'hint' ? '' : 'hint';
  t.message = '';
  t.hintBeforeSubmit = true;
  return true;
}

function gradeFraction(p, t) {
  const [whole, n, d] = t.pad.values;
  const input = (t.pad.mixed && whole ? whole + ' ' : '') + n + '/' + d;
  const result = checkAnswer(input, p);
  if (!result.valid) {
    t.pad.active = !n ? 1 : 2;
    if (d && Number(d) === 0) t.pad.values[2] = '';
  }
  return result;
}

export function grade(state, lesson, t) {
  if (!acceptingAnswer(t)) return;
  const p = currentProblem(lesson, t);
  const {valid, correct, message} = p.generator==='space' ? spaceGrade(p,t) :
    p.generator==='prop' ? propGrade(p,t) :
    p.generator==='circle' ? circleGrade(p,t) :
    p.generator==='cylinder' ? cylinderGrade(p,t) :
    p.generator==='decdiv2' ? decdiv2Grade(p,t) :
    p.generator==='fracdiv' ? fracdivGrade(p,t) :
    p.generator==='volume' ? volumeGrade(p,t) :
    ['ratio','graph'].includes(p.generator) ? ratioGrade(p,t) :
    p.generator === 'decimalDivNat' ? decimalGrade(p,t) :
    p.generator === 'prism' ? prismGrade(p, t) : gradeFraction(p, t);
  if (!valid) return message;

  const {attempt} = t;
  const review = t.stage !== 'practice';
  let note_state = null;
  if (!correct && attempt === 1) {
    t.message = '';
    t.feedback = '';
    t.attempt = 2;
    t.pad = freshPad();
    delete t.optionId;
  } else {
    note_state = updateNote(state, p.id, review, correct, attempt);
    if (correct) {
      if (review) t.reviewScore++;
      else t.score++;
      // 레슨 앞의 복습은 다섯 문제의 독립 정답 수에 들어가지 않는다.
      if (attempt === 1 && !t.hintBeforeSubmit && (!review || t.mode !== 'practice')) t.solo++;
      t.feedback = 'correct';
      t.message = message || (attempt === 2 ? '다시 생각해서 맞혔어요!' : '맞았어요! 한 줄씩 확인해 봐요.');
      if (note_state === 'graduated') t.message += ' 두 번 연속 맞혀서 졸업했어요!';
      if (state.graduated >= 10) badge(state, t, 'ten-solved');
    } else {
      t.feedback = 'solution';
      t.message = '한 줄씩 함께 풀어 봐요.';
    }
    if (t.stage === 'review') {
      if (state.reviewDay !== today()) {
        state.reviewDay = today();
        state.reviewCount = 0;
      }
      state.reviewCount++;
    }
  }
  record(lesson, t, { type: 'answer', problem_id: p.id,
    phase: t.stage, attempt, correct, duration_ms: t.questionMs, note_state });
  t.questionMs = 0;
}

export function unitFinished(state, lessons, required) {
  const ids = required ?? lessons.map(ref => ref.id);
  return ids.length > 0 && ids.every(id => lessons.some(ref => ref.id === id) && state.lessons[id]?.done);
}

export function advance(state, lesson, t, unitId, unitLessons = [lesson], required = lesson.completionLessonIds) {
  if (t.completed) return;
  const {stage, index} = t;
  if (stage === 'concept') {
    if (index + 1 < lesson.concept.length) enter(t, 'concept', index + 1);
    else enter(t, 'example');
    return;
  }
  if (stage === 'example') {
    if (t.steps < lesson.examples[index].steps.length) t.steps++;
    else if (index + 1 < lesson.examples.length) enter(t, 'example', index + 1);
    else enter(t, 'practice');
    return;
  }
  if (!['solution','correct'].includes(t.feedback)) return;
  const total = stage === 'practice' ? t.items.length || lesson.problems.length : t.review.length;
  if (index + 1 < total) {
    enter(t, stage, index + 1);
    return;
  }
  if (stage === 'review' && t.mode === 'practice') {
    enter(t, 'concept');
    return;
  }
  t.completed = true;
  const score = stage === 'practice' ? t.score : t.reviewScore;
  const reward = awardCompletion(state, lesson, t);
  if (t.mode === 'practice') {
    const progress = state.lessons[lesson.id];
    Object.assign(progress, { done: true, best: Math.max(score,progress.best), last: score, resumeAt: null });
    badge(state, t, 'first-lesson');
    if (unitFinished(state, unitLessons, required)) badge(state, t, unitId + '-done');
  } else if (t.mode === 'daily') state.dailySession = null;
  else state.extra = null;
  state.result = { lessonId: lesson.id, mode: t.mode, activity: t.activity, score, solo: t.solo, total, reward,
    elapsed: t.elapsed, badges: t.badges };
  record(lesson, t, { type: 'lesson_complete', duration_ms: t.elapsed, score, total });
  return true;
}
