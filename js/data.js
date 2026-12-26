import { isSpaceLesson, validateSpace } from './space.js';
import { isCircleLesson, validateCircle } from './circle.js';
import { isCylinderLesson, validateCylinder } from './cylinder.js';
import { isPropLesson, validateProp } from './prop.js';
import { isDecdiv2Lesson, validateDecdiv2 } from './decdiv2.js';
import { isFracdivLesson, validateFracdiv } from './fracdiv.js';
import { isVolumeLesson, validateVolumes } from './volume.js';
import { isGraphLesson, validateGraphs } from './graph.js';
import { isRatioLesson, validateRatios } from './ratio.js';
import { isPrismLesson, validatePrisms } from './prism.js';
import { isDecimalLesson, validateDecimals } from './decimal.js';
import { registerChallenges } from './generators.js';
import { rewardDay } from './rewards.js';
import { pausedReview, due } from './review.js';

async function json(url) {
  const r = await fetch(new URL('../data/' + url, import.meta.url));
  if (!r.ok) throw new Error('자료를 열 수 없어요.');
  return r.json();
}

export async function loadData() {
  // Static lesson material only. No lookup or request when a question is asked.
  const [{ subjects }, units, wishes, tutor] = await Promise.all([
    json('subjects.json'), json('math/units.json'), json('wishes.json'),
    Promise.all([json('math/tutor/steps.json'), json('math/tutor/cards.json')])
      .then(([steps, cards]) => ({steps, cards})).catch(() => null)
  ]);
  const refs = units.terms.flatMap(t => t.units.flatMap(unit => unit.lessons.map(ref => ({unit, ref}))));
  // Complete the required index before reading any saved progress. A failed
  // lesson fetch must never turn a valid backup into an empty new profile.
  const entries = await Promise.all(refs.map(async ({unit,ref}) => {
    const [lesson, catalog] = await Promise.all([
      json('math/' + ref.file),
      ref.challengeFile ? json('math/' + ref.challengeFile).catch(() => null) : null
    ]);
    return {unit,ref,lesson,catalog};
  }));
  const lessons = new Map(), unitOf = new Map(), ownerOf = new Map(), dailyByDay = new Map();
  const days = new Map(), ids = new Map(), unavailable = new Set();
  const invalid = () => { throw new Error('레슨 자료를 확인해 주세요.'); };
  if (!entries.length) invalid();
  for (const {unit,ref,lesson,catalog} of entries) {
    if (!ref.id || lesson.id !== ref.id || lessons.has(ref.id) || lesson.title !== ref.title ||
        !lesson.concept.length || !lesson.examples.length || lesson.problems.length !== 5) invalid();
    if (unit.completionLessonIds) {
      const ids = unit.completionLessonIds;
      if (!Array.isArray(ids) || new Set(ids).size !== ids.length ||
          !ids.every(id => typeof id === 'string' && id.startsWith(unit.id + '-')) ||
          !unit.lessons.every(l => ids.includes(l.id))) invalid();
      lesson.completionLessonIds = ids;
    }
    if (isSpaceLesson(lesson)) {
      if (unit.id!=='m6-2-02' || lesson.completionLessonIds?.join()!=='m6-2-02-a,m6-2-02-b,m6-2-02-c') invalid();
      validateSpace(lesson);
    } else if (lesson.problems.some(p => p.generator==='space')) invalid();
    if (isCircleLesson(lesson)) {
      if (unit.id!=='m6-2-05' || lesson.completionLessonIds?.join()!=='m6-2-05-a,m6-2-05-b,m6-2-05-c') invalid();
      validateCircle(lesson,units.pi);
    } else if (lesson.problems.some(p => p.generator==='circle')) invalid();
    if (isCylinderLesson(lesson)) {
      if (unit.id!=='m6-2-06' || lesson.completionLessonIds?.join()!=='m6-2-06-a,m6-2-06-b,m6-2-06-c') invalid();
      validateCylinder(lesson,units.pi);
    } else if (lesson.problems.some(p => p.generator==='cylinder')) invalid();
    if (isPropLesson(lesson)) {
      if (unit.id!=='m6-2-04' || lesson.completionLessonIds?.join()!=='m6-2-04-a,m6-2-04-b,m6-2-04-c') invalid();
      validateProp(lesson);
    } else if (lesson.problems.some(p => p.generator==='prop')) invalid();
    if (isDecdiv2Lesson(lesson)) {
      if (unit.id!=='m6-2-03' || lesson.completionLessonIds?.join()!=='m6-2-03-a,m6-2-03-b,m6-2-03-c') invalid();
      validateDecdiv2(lesson);
    } else if (lesson.problems.some(p => p.generator==='decdiv2')) invalid();
    if (isFracdivLesson(lesson)) {
      if (unit.id!=='m6-2-01' || lesson.completionLessonIds?.join()!=='m6-2-01-a,m6-2-01-b,m6-2-01-c') invalid();
      validateFracdiv(lesson);
    } else if (lesson.problems.some(p => p.generator==='fracdiv')) invalid();
    if (isVolumeLesson(lesson)) {
      if (unit.id!=='m6-1-06' || lesson.completionLessonIds?.join()!=='m6-1-06-a,m6-1-06-b,m6-1-06-c') invalid();
      validateVolumes(lesson);
    } else if (lesson.problems.some(p => p.generator==='volume')) invalid();
    if (isGraphLesson(lesson)) {
      if (unit.id!=='m6-1-05' || lesson.completionLessonIds?.join()!=='m6-1-05-a,m6-1-05-b,m6-1-05-c') invalid();
      validateGraphs(lesson);
    } else if (lesson.problems.some(p => p.generator==='graph')) invalid();
    if (isRatioLesson(lesson)) {
      if (unit.id!=='m6-1-04' || lesson.completionLessonIds?.join()!=='m6-1-04-a,m6-1-04-b,m6-1-04-c') invalid();
      validateRatios(lesson);
    } else if (lesson.problems.some(p => p.generator==='ratio')) invalid();
    if (isDecimalLesson(lesson)) {
      if (unit.id!=='m6-1-03' || lesson.completionLessonIds?.join()!=='m6-1-03-a,m6-1-03-b,m6-1-03-c') invalid();
      validateDecimals(lesson);
    } else if (lesson.problems.some(p => p.generator==='decimalDivNat')) invalid();
    if (isPrismLesson(lesson)) {
      if (!lesson.completionLessonIds) invalid();
      validatePrisms(lesson);
    }
    lessons.set(ref.id, lesson);
    unitOf.set(ref.id, unit);
    for (const p of lesson.problems) {
      if (!p.id || ownerOf.has(p.id) || !p.answer.value || !p.hints.length || !p.solution.length) invalid();
      ownerOf.set(p.id, lesson);
    }
    lesson.challenges = { daily: [], retry: [] };
    if (!ref.challengeFile) continue;
    try {
      registerChallenges(lesson, catalog);
      for (const set of catalog.daily) {
        for (const [index, key] of [[days,set.day],[ids,set.id]]) {
          if (index.has(key)) {
            unavailable.add(index.get(key));
            unavailable.add(lesson);
          } else index.set(key, lesson);
        }
      }
    } catch {
      unavailable.add(lesson);
    }
  }
  // A conflicting date must not silently choose whichever lesson came first.
  for (const lesson of lessons.values()) {
    if (unavailable.has(lesson)) {
      lesson.challenges = { daily: [], retry: [] };
      // b does not have a separate review-only pool. Without its catalog
      // we cannot distinguish reserved seeds from ordinary review seeds.
      lesson.reviewUnavailable = lesson.problems.some(p => p.generator === 'fracDivNat');
      continue;
    }
    for (const set of lesson.challenges.daily) dailyByDay.set(set.day, lesson);
  }
  return { subjects, units, wishes, lessons, unitOf, ownerOf, dailyByDay, unavailable, tutor };
}

export function recommended({lessons}, state) {
  const ordered = [...lessons.values()];
  const last = lessons.get(state.lastLessonId);
  const paused = l => state.lessons[l.id]?.resumeAt;
  if (last && paused(last)) return last;
  return ordered.find(paused) ||
    ordered.find(l => !state.lessons[l.id]?.done) || last || ordered[0];
}

export const dailyLesson = (data, day = rewardDay()) => data.dailyByDay.get(day);

export function availableReviews(data, state) {
  return due(state).filter(n => !data.ownerOf.get(n.problemId)?.reviewUnavailable);
}

export function reviewLesson(data, state) {
  const pending = pausedReview(state);
  if (pending) return data.lessons.get(pending.lessonId);
  return data.ownerOf.get(availableReviews(data,state)[0]?.problemId);
}
