import { netLessonId, validateNets } from './net.js';
import { pyramidLessonId, validatePyramids } from './pyramid.js';

export const isPrismLesson = lesson => lesson.id === 'm6-1-02-a' ||
  lesson.id === netLessonId || lesson.id === pyramidLessonId;

// 직각기둥은 식을 추론하지 않고 검수된 문장, 도면, 선택지, 풀이를 함께 고른다.
const natural = /^[1-9]\d?$/;
const draw = /^(?:[UMR][3-6]·[NK]|U6·[SZ]|M5·T|R3·I|[UMR]3·D\(4,7\)|R4·D\(5,9\))$/;
const text = value => typeof value === 'string' && value.trim().length > 0;
const invalid = () => { throw new Error('각기둥 문제와 그림 자료를 확인해 주세요.'); };

function validateItem(p, index) {
  if (!text(p.question) || !draw.test(p.figure) || !text(p.check) ||
      p.hints?.length !== 1 || !text(p.hints[0]) || !Array.isArray(p.solution) ||
      ![3,4].includes(p.solution.length) || !p.solution.every(text) ||
      p.stepKeys?.length !== p.solution.length || !p.stepKeys.every(k => /^pr[A-Z][a-zA-Z]+$/.test(k))) invalid();
  const { kind, value, unit } = p.answer;
  if (index === 0) {
    const options = p.options;
    if (kind !== 'choice' || !Array.isArray(options) || ![3,4].includes(options.length) ||
        !options.every((o,i) => o.id === 'opt' + (i+1) && text(o.label)) ||
        new Set(options.map(o => o.label)).size !== options.length ||
        !options.some(o => o.id === value)) invalid();
  } else if (kind !== 'natural' || typeof value !== 'string' || !natural.test(value) ||
      !(index === 4 ? unit === 'cm' : ['개','장'].includes(unit)) || p.options) invalid();
}

export function validatePrisms(lesson) {
  if (lesson.id === pyramidLessonId) return validatePyramids(lesson);
  // 세 레슨이 같은 생성기를 쓴다. 다른 레슨의 그림으로 조용히 대체하지 않는다.
  const pyramid = item => item.diagram === 'pyramid' || item.params?.diagram === 'pyramid';
  if (lesson.concept?.some(pyramid) || lesson.examples?.some(pyramid) ||
      lesson.problems.some(p => pyramid(p) || p.params?.variants?.some(pyramid))) invalid();
  if (lesson.id === netLessonId) return validateNets(lesson);
  const used = new Set();
  lesson.problems.forEach((problem,i) => {
    const variants = problem.params?.variants;
    if (problem.id !== lesson.id + '-p' + (i+1) || problem.generator !== 'prism' || problem.params?.diagram === 'net' ||
        !Array.isArray(variants) || variants.length !== 6) invalid();
    for (const item of [problem, ...variants]) {
      validateItem(item, i);
      const key = JSON.stringify([item.figure, item.question, item.options?.map(o => o.label), item.answer.unit]);
      if (used.has(key)) invalid();
      used.add(key);
    }
  });
}

// 0~3은 각 재도전의 순번이다. 4,5는 별을 주지 않는 복습의 두 방향이다.
export function registerPrisms(lesson, catalog) {
  validatePrisms(lesson);
  if (catalog.daily.length || catalog.retry.length !== 4) invalid();
  catalog.retry.forEach((set, seed) => {
    if (set.id !== lesson.id + '-r0' + (seed+1) || !text(set.reviewedBy) ||
        !Array.isArray(set.items) || set.items.length !== lesson.problems.length ||
        !set.items.every((item,i) => item.problemId === lesson.problems[i].id && item.seed === seed)) invalid();
  });
  lesson.challenges = catalog;
  lesson.reviewSeeds = new Map(lesson.problems.map(p => [p.id,[4,5]]));
}

export function prismVariant(problem, seed) {
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 5) invalid();
  return { ...problem, ...problem.params.variants[seed], id:problem.id, generator:'prism', type:'generated', seed };
}

export function prismGrade(p, t) {
  const {kind, value} = p.answer;
  const [whole, digits, denominator] = t.pad.values;
  const plainPad = !t.pad.mixed && t.pad.active === 1 && !whole && !denominator;
  if (kind === 'choice') {
    if (!plainPad || digits || !p.options.some(o => o.id === t.optionId))
      return { valid:false, message:'보기를 하나 골라 주세요.' };
    return { valid:true, correct:t.optionId === value };
  }
  if (!plainPad || t.optionId || typeof digits !== 'string' || !natural.test(digits))
    return { valid:false, message:digits ? '1부터 99까지의 수를 써요.' : '수를 입력해 주세요.' };
  return { valid:true, correct:digits === value };
}

export function prismSolution(p) {
  const {kind, value, unit} = p.answer;
  const i = p.options?.findIndex(o => o.id === value);
  const answer = kind === 'choice' ? '①②③④'[i] + ' ' + p.options[i].label :
    value + (unit === 'cm' ? ' ' : '') + unit;
  // 계산도 같은 설명 줄에 속한다. 문장을 분해해 도움말 번호를 바꾸지 않는다.
  return { steps:p.solution.map(line => [line,'']), stepKeys:p.stepKeys, answer, check:[p.check,''] };
}

// 백업의 선택은 현재 그림의 보기로만 복구한다. 자료가 없어도 재도전은 원문으로 바뀌지 않는다.
export function prismSession(lesson, t) {
  const {values, active, mixed} = t.pad;
  if (mixed || active !== 1 || values[0] || values[2] || t.mode === 'daily' ||
      t.review.some(x => ![4,5].includes(x.seed))) return false;
  if (t.activity === 'retry' && ![0,1,2,3].some(seed =>
      t.setId === lesson.id + '-r0' + (seed+1) &&
      t.items.every((x,i) => x.seed === seed && x.problemId === lesson.problems[i].id))) return false;
  if (t.stage === 'concept' || t.stage === 'example') return !t.optionId && !values[1];
  const ref = (t.stage === 'practice' ? t.items : t.review)[t.index];
  let p = lesson.problems[t.index];
  if (ref) p = prismVariant(lesson.problems.find(item => item.id === ref.problemId), ref.seed);
  if (!p) return false;
  return p.answer.kind === 'choice' ?
    !values[1] && (t.optionId === undefined || p.options.some(o => o.id === t.optionId)) :
    !t.optionId && (!values[1] || natural.test(values[1]));
}
