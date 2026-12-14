import { today, weekCount, due, updateNote } from './review.js';
import { checkAnswer, equalFractions } from './fraction.js';
import { generateReview } from './generators.js';
import { enqueue, newId } from './sync.js';

export const badgeNames = {
  'first-lesson': '첫 공부', 'm6-1-01-done': '분수의 나눗셈', 'three-days': '한 주에 3일', 'ten-solved': '10문제 졸업'
};
const freshPad = () => ({ mixed: false, active: 1, values: ['', '', ''] });
export const earned = reward => reward.lesson + reward.retry + reward.review;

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
  Object.assign(t, { stage, index, steps: 0, pad: freshPad(), questionMs: 0,
    message: '', feedback: '', attempt: 1 });
}

export function begin(state, lesson, mode, problemId) {
  const progress = state.lessons[lesson.id] ??= { done: false, best: 0, resumeAt: null };
  const paused = mode === 'practice' ? progress.resumeAt : state.extra;
  if (paused) return paused;

  const queue = mode === 'wrong' ? state.wrongNote.filter(n => n.problemId === problemId) :
    state.extra ? [] : due(state);
  if (!queue.length && mode !== 'practice') return null;
  const t = {
    id: newId(), mode, review: queue.map(({ problemId, seed }) => ({ problemId, seed })),
    elapsed: 0, score: 0, reviewScore: 0, reward: { lesson: 0, retry: 0, review: 0 }, badges: []
  };
  enter(t, mode === 'wrong' ? 'wrong' : t.review.length ? 'review' : 'concept');
  if (mode === 'practice') progress.resumeAt = t;
  else state.extra = t;
  markStudy(state, t);
  enqueue({ type: 'lesson_start', session_id: t.id, lesson_id: lesson.id, phase: mode });
  return t;
}

export function currentProblem(lesson, t) {
  if (t.stage === 'practice') return lesson.problems[t.index];
  const {problemId, seed} = t.review[t.index];
  return generateReview(lesson.problems.find(p => p.id === problemId), seed);
}

const praise = [
  '맞았어요! 풀이 흐름이 아주 깔끔하네요.',
  '정확해요. 다음 문제도 이 감각 그대로 가 볼까요?',
  '좋아요! 분자·분모 자리를 정확하게 잡았어요.',
  '깔끔하게 해결했어요.',
  '끝까지 포기 안 하고 풀어낸 거 정말 멋져요.'
];

export function grade(state, lesson, t) {
  if (['correct', 'solution'].includes(t.feedback)) return;
  const p = currentProblem(lesson, t);
  const [whole, n, d] = t.pad.values;
  const input = (t.pad.mixed && whole ? whole + ' ' : '') + n + '/' + d;
  const {valid, correct, message} = checkAnswer(input, p);
  if (!valid) {
    t.pad.active = !n ? 1 : 2;
    if (d && Number(d) === 0) t.pad.values[2] = '';
    return message;
  }

  const {attempt} = t;
  const review = t.stage !== 'practice';
  const before = state.stars;
  let note_state = null;
  if (!correct && attempt === 1) {
    t.message = p.commonMistakes.find(x => equalFractions(x.value, input))?.feedback || p.hints[0];
    t.feedback = 'hint';
    t.attempt = 2;
    t.pad = freshPad();
  } else {
    note_state = updateNote(state, p.id, review, correct, attempt);
    if (correct) {
      if (review) t.reviewScore++;
      else t.score++;
      if (attempt === 2 || review) {
        state.stars++;
        t.reward.retry++;
      }
      t.feedback = 'correct';
      t.message = message || (attempt === 2 ? '다시 생각해서 맞혔어요. 이게 진짜 내 실력이에요!' :
        review ? '예전에 헷갈렸던 문제를 깔끔하게 넘겼어요!' : praise[t.index % praise.length]);
      if (note_state === 'graduated') t.message += ' 두 번 연속 맞혀서 졸업했어요!';
      if (state.graduated >= 10) badge(state, t, 'ten-solved');
    } else {
      t.feedback = 'solution';
      t.message = '이번 문제는 조금 까다로웠죠. 풀이를 한 줄씩 같이 보고 넘어가요.';
    }
    if (t.stage === 'review') {
      if (state.reviewDay !== today()) {
        state.reviewDay = today();
        state.reviewCount = 0;
      }
      state.reviewCount++;
      if (t.index === t.review.length - 1) {
        state.stars++;
        t.reward.review++;
      }
    }
  }
  enqueue({ type: 'answer', session_id: t.id, lesson_id: lesson.id, problem_id: p.id,
    phase: t.stage, attempt, correct, duration_ms: t.questionMs, stars: state.stars - before, note_state });
  t.questionMs = 0;
}

export function advance(state, lesson, t, unitId) {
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
  const total = stage === 'practice' ? lesson.problems.length : t.review.length;
  if (index + 1 < total) {
    enter(t, stage, index + 1);
    return;
  }
  if (stage === 'review' && t.mode === 'practice') {
    enter(t, 'concept');
    return;
  }
  const score = stage === 'practice' ? t.score : t.reviewScore;
  if (t.mode === 'practice') {
    const progress = state.lessons[lesson.id];
    state.stars++;
    t.reward.lesson++;
    badge(state, t, 'first-lesson');
    badge(state, t, unitId + '-done');
    Object.assign(progress, { done: true, best: Math.max(score,progress.best), last: score, resumeAt: null });
  } else state.extra = null;
  state.result = { mode: t.mode, score, total, reward: t.reward, elapsed: t.elapsed, badges: t.badges };
  enqueue({ type: 'lesson_complete', session_id: t.id, lesson_id: lesson.id, phase: t.mode,
    duration_ms: t.elapsed, stars: t.reward.lesson, score, total });
  return true;
}
