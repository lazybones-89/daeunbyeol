import { registerChallenges } from './generators.js';

async function json(url) {
  const r = await fetch(new URL('../data/' + url, import.meta.url));
  if (!r.ok) throw new Error('자료를 열 수 없어요.');
  return r.json();
}

export async function loadData() {
  const [{ subjects }, units, wishes, challenges] = await Promise.all([
    json('subjects.json'), json('math/units.json'), json('wishes.json'),
    json('math/challenges.json').catch(() => null)
  ]);
  const unit = units.terms.flatMap(t => t.units).find(u => u.lessons.length);
  const lesson = await json('math/' + unit.lessons[0].file);
  if (lesson.id !== unit.lessons[0].id || !lesson.problems.every(p => p.id && p.answer.value && p.hints.length && p.solution.length)) {
    throw new Error('레슨 자료를 확인해 주세요.');
  }
  // 도전 자료가 없는 배포에서도 기존 레슨과 저장한 진도는 그대로 연다.
  lesson.challenges = { daily: [], retry: [] };
  if (challenges) {
    try { registerChallenges(lesson, challenges); }
    catch (error) { console.warn(error.message); }
  }
  return { subjects, units, unit, lesson, wishes };
}
