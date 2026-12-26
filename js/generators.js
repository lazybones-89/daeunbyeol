import { isSpaceLesson, spaceVariant, registerSpace } from './space.js';
import { isCircleLesson, circleVariant, registerCircle } from './circle.js';
import { isCylinderLesson, cylinderVariant, registerCylinder } from './cylinder.js';
import { isPropLesson, propVariant, registerProp } from './prop.js';
import { isDecdiv2Lesson, decdiv2Variant, registerDecdiv2 } from './decdiv2.js';
import { isFracdivLesson, fracdivVariant, registerFracdiv } from './fracdiv.js';
import { isVolumeLesson, volumeVariant, registerVolumes } from './volume.js';
import { isGraphLesson, graphVariant, registerGraphs } from './graph.js';
import { isRatioLesson, ratioVariant, registerRatios } from './ratio.js';
import { prismVariant, registerPrisms } from './prism.js';
import { isDecimalLesson, decimalVariant, registerDecimals } from './decimal.js';
import { gcd, reduce } from './fraction.js';
import { josa } from './josa.js';

// The ranges are small. Enumerating them avoids both unbounded retries and
// consecutive duplicates when the review scheduler increments the seed.
function candidates(p, exclude) {
  const list = [];
  // 원문은 조사 앞에 공백이 있어도 같은 계산식을 복습에 다시 내지 않습니다.
  const original = p.word ? exclude : exclude.split(/[가-힣]/, 1)[0].trimEnd();
  for (let d = p.denMin; d <= p.denMax; d++) {
    const start = p.mixed ? (p.wholeMin ?? 1) * d + 1 : 1;
    const end = p.mixed ? ((p.wholeMax ?? 2) + 1) * d : d;
    for (let n = start; n < end; n++) {
      if (gcd(n, d) !== 1) continue;
      const left = reduce(`${n}/${d}`, true);
      for (let k = p.divisorMin; k <= p.divisorMax; k++) {
        const common = gcd(n, k);
        if (n >= d * k || d * k / common > p.maxAnswerDen) continue;
        if (p.rule === 'divisible' && common !== k) continue;
        if (p.rule === 'coprime' && common !== 1) continue;
        if (p.rule === 'reduce' && (common === 1 || common === k)) continue;
        const expression = `${left} ÷ ${k}`;
        const question = p.word
          ? `주스 ${left} L를 컵 ${k}개에 똑같이 나누어 담으려고 합니다. 컵 하나에 몇 L씩 담아야 할까요?`
          : `${expression}${josa(k, '을', '를')} 계산하세요.`;
        if ((p.word ? question : expression) !== original) list.push({ n, d, k, left, question });
      }
    }
  }
  return list;
}

function orderedPool(params, exclude) {
  const pool = candidates(params, exclude);
  if (pool.length < 2) throw new RangeError('복습 숫자 범위를 넓혀 주세요.');
  // A coprime stride visits every candidate, spacing out similar operands.
  let stride = Math.ceil(pool.length / 3);
  while (gcd(stride, pool.length) !== 1) stride++;
  return pool.map((_, i) => pool[i * stride % pool.length]);
}

export function fracDivNat(params, seed, exclude = '') {
  if (!Number.isSafeInteger(seed) || seed < 0) throw new RangeError('복습 번호를 확인해 주세요.');
  const pool = orderedPool(params, exclude);
  const { n, d, k, left, question } = pool[seed % pool.length];
  const raw = `${n}/${d * k}`;
  const value = reduce(raw);
  const solution = params.mixed ? [`${left} = ${n}/${d}`] : [];
  let hint;
  if (params.word) {
    hint = `'똑같이 나누어 담는다'는 나눗셈이에요. 주스의 양 ${left} L를 가분수로 나타내 봐요.`;
  } else if (params.mixed) {
    hint = `대분수는 먼저 가분수로 바꿔요. ${left} 안에 1/${d} 조각이 몇 개일까요?`;
  } else if (n % k === 0) {
    hint = `1/${d} 조각 ${n}개를 ${k}묶음으로 나눠 봐요.`;
  } else {
    hint = `나눗셈을 곱셈으로 바꿔 봐요. × 1/${k}로 바꾸면 분모는 어떻게 될까요?`;
  }
  if (n % k === 0) {
    solution.push(`${n} ÷ ${k} = ${n / k}`, `${n}/${d} ÷ ${k} = ${value}`);
  } else {
    solution.push(`${n}/${d} ÷ ${k} = ${n}/${d} × 1/${k}`, `${n}/${d} × 1/${k} = ${raw}`);
    if (raw !== value) solution.push(`${raw} = ${value}`);
  }
  return {
    type: 'generated', seed, question, solution, hints: [hint], operands: [n, d, k],
    answer: { kind: 'fraction', value, ...(params.word ? { unit: 'L' } : {}) },
    commonMistakes: [
      { value: reduce(`${n * k}/${d}`), feedback: '똑같이 나누면 한 몫은 처음보다 작아져요.' }
    ]
  };
}

// 자연수와 활용 레슨은 검수한 순서를 그대로 쓴다. 0~3은 재도전, 4·5는
// 복습 전용이다. 도전 자료가 없는 기기에서도 이 구분은 유지한다.
const fixedReviews = [4, 5];
function naturalPool({ pairs, rule, word }) {
  const invalid = () => { throw new RangeError('자연수 나눗셈의 숫자와 유형을 확인해 주세요.'); };
  if (!Array.isArray(pairs) || pairs.length !== 6 || word !== (rule === 'ribbon')) invalid();
  const seen = new Set();
  return pairs.map(pair => {
    if (!Array.isArray(pair) || pair.length !== 2 || !pair.every(x => Number.isSafeInteger(x) && x > 0)) invalid();
    const [n, k] = pair;
    const g = gcd(n, k);
    const type = n === 1 ? 'unit' : n < k ? (g === 1 ? 'proper' : 'reduce') :
      (g === 1 ? 'improper' : 'ribbon');
    const expression = `${n} ÷ ${k}`;
    if (n % k === 0 || rule !== type || seen.has(expression)) invalid();
    seen.add(expression);
    // 공통 중복 검사에서 자연수 N은 N/1로 비교한다.
    return { n, d: 1, k, g, expression };
  });
}

export function natDivNat(params, seed) {
  if (!Number.isSafeInteger(seed) || seed < 0) throw new RangeError('복습 번호를 확인해 주세요.');
  const pool = naturalPool(params);
  const { n, k, g, expression } = pool[seed % pool.length];
  const raw = `${n}/${k}`;
  const value = reduce(raw);
  const question = params.word
    ? `별이가 ${n} m짜리 리본을 똑같이 ${k}조각으로 잘랐어요. 한 조각의 길이는 몇 m일까요?`
    : `${expression}${josa(k, '을', '를')} 분수로 나타내세요.`;
  const first = `${expression} = ${raw}`;
  const divide = `위아래를 ${g}${josa(g, '으로', '로')} 나눠요.`;
  let hint, feedback, solution;
  switch (params.rule) {
    case 'unit':
      hint = '하나를 똑같이 몇 조각으로 나누나요?';
      solution = [`1을 ${k}등분해요.`, `한 조각은 ${raw}이에요.`];
      feedback = '한 조각이 전체보다 작아야 해요.';
      break;
    case 'proper':
      hint = '한 줄에서 한 조각씩, 몇 줄에서 받나요?';
      solution = [`한 줄의 몫은 1/${k}이에요.`, `${n}줄에서 ${n}조각을 받아요.`, first];
      feedback = '몇 몫으로 나누는지 살펴봐요. 그 수가 분모예요.';
      break;
    case 'reduce':
      hint = '위아래를 같은 수로 나눌 수 있을까요?';
      solution = [first, divide, `${raw} = ${value}`];
      feedback = '1보다 작은 몫이에요. 분자와 분모의 자리를 살펴봐요.';
      break;
    case 'improper':
      hint = '먼저 온전히 몇 묶음이 나오는지 세어 봐요.';
      solution = [first, `${n} = ${k} × ${Math.floor(n / k)} + ${n % k}`, `${raw} = ${reduce(raw, true)}`];
      feedback = '나눌 양이 나누는 수보다 커요. 몫은 1보다 커야 해요.';
      break;
    case 'ribbon':
      hint = '리본 길이를 조각 수로 나눠 봐요.';
      solution = ['길이 ÷ 조각 수', first, divide, `${value} m = ${reduce(raw, true)} m`];
      feedback = '길이를 먼저 써요. 조각 수가 분모예요.';
      break;
  }
  return {
    type: 'generated', seed, question, solution, hints: [hint], operands: [n, 1, k],
    answer: { kind: 'fraction', value, ...(params.word ? { unit: 'm' } : {}) },
    commonMistakes: [{ value: `${k}/${n}`, feedback }]
  };
}

// 한 몫을 찾는 나눗셈을 기준으로 비교한다. 먼저 덜었다면 남은 양,
// 처음 양을 되찾는 문제라면 역산에서 나누는 양(한 몫 × 개수)을 쓴다.
function applicationPool({ variants, rule, word }) {
  const invalid = () => { throw new RangeError('활용 문제의 수량과 풀이를 확인해 주세요.'); };
  if (!word || !['share','mixed','before','after','restore'].includes(rule) ||
      !Array.isArray(variants) || variants.length !== 6) invalid();
  return variants.map(item => {
    if (!item.question || !item.solution?.length || !item.hints?.length ||
        !item.commonMistakes?.length || !item.answer?.value || !['m','L'].includes(item.answer.unit)) invalid();
    const [x,k,z] = item.amounts;
    const [a,b=1] = x.split('/').map(Number);
    const [c,e=1] = z.split('/').map(Number);
    if (![a,b,c,e,k].every(Number.isSafeInteger) || a<=0 || b<=0 || c<0 || e<=0 || k<=0) invalid();
    const n = rule === 'before' ? a*e-b*c : rule === 'restore' ? a*k : a;
    const d = rule === 'before' ? b*e : b;
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || n<=0) invalid();
    const g = gcd(n,d);
    return { n:n/g, d:d/g, k };
  });
}

export function generateReview(problem, seed) {
  if (problem.generator === 'space') return spaceVariant(problem,seed);
  if (problem.generator === 'circle') return circleVariant(problem,seed);
  if (problem.generator === 'cylinder') return cylinderVariant(problem,seed);
  if (problem.generator === 'prop') return propVariant(problem,seed);
  if (problem.generator === 'decdiv2') return decdiv2Variant(problem,seed);
  if (problem.generator === 'fracdiv') return fracdivVariant(problem,seed);
  if (problem.generator === 'volume') return volumeVariant(problem,seed);
  if (problem.generator === 'graph') return graphVariant(problem,seed);
  if (problem.generator === 'ratio') return ratioVariant(problem,seed);
  if (problem.generator === 'decimalDivNat') return decimalVariant(problem, seed);
  if (problem.generator === 'prism') return prismVariant(problem, seed);
  if (problem.generator === 'application') {
    if (!Number.isSafeInteger(seed) || seed < 0) throw new RangeError('복습 번호를 확인해 주세요.');
    const { variants } = problem.params;
    const { amounts, question, answer, solution, hints, commonMistakes } = variants[seed % variants.length];
    return { ...problem, type:'generated', seed, question, answer, solution, hints, commonMistakes,
      params: { ...problem.params, amounts } };
  }
  if (problem.generator === 'natDivNat') return { ...problem, ...natDivNat(problem.params, seed) };
  if (problem.generator !== 'fracDivNat') throw new Error('복습 문제 유형을 확인해 주세요.');
  return { ...problem, ...fracDivNat(problem.params, seed, problem.question) };
}

// 검수한 seed를 기존 생성기에 그대로 적용한다. 같은 식이 다른 번호로
// 되풀이되므로 기약분수 피제수와 제수 쌍으로 모든 보상용 문항의 중복을 막는다.
export function registerChallenges(lesson, catalog) {
  const invalid = () => { throw new Error('검수한 도전 세트와 등록 번호를 확인해 주세요.'); };
  if (catalog.lessonId !== lesson.id || !Array.isArray(catalog.daily) || !Array.isArray(catalog.retry)) invalid();
  if (isSpaceLesson(lesson)) return registerSpace(lesson,catalog);
  if (isCircleLesson(lesson)) return registerCircle(lesson,catalog);
  if (isCylinderLesson(lesson)) return registerCylinder(lesson,catalog);
  if (isPropLesson(lesson)) return registerProp(lesson,catalog);
  if (isDecdiv2Lesson(lesson)) return registerDecdiv2(lesson,catalog);
  if (isFracdivLesson(lesson)) return registerFracdiv(lesson,catalog);
  if (isVolumeLesson(lesson)) return registerVolumes(lesson,catalog);
  if (isGraphLesson(lesson)) return registerGraphs(lesson,catalog);
  if (isRatioLesson(lesson)) return registerRatios(lesson,catalog);
  if (isDecimalLesson(lesson)) return registerDecimals(lesson,catalog);
  if (lesson.problems[0]?.generator === 'prism') return registerPrisms(lesson, catalog);
  const ids = new Set(['original']);
  const days = new Set();
  const reserved = new Set();
  const key = ({ n, d, k }) => `${n}/${d}÷${k}`;
  const pools = new Map();
  for (const p of lesson.problems) {
    if (p.generator === 'fracDivNat') pools.set(p.id, { pool: orderedPool(p.params, p.question) });
    else if (p.generator === 'natDivNat') pools.set(p.id, { pool: naturalPool(p.params), reviewOnly: fixedReviews });
    else if (p.generator === 'application') pools.set(p.id, { pool: applicationPool(p.params), reviewOnly: fixedReviews });
    else invalid();
  }
  for (const activity of ['retry', 'daily']) {
    for (const set of catalog[activity]) {
      if (typeof set.id !== 'string' || !/^[a-z0-9_-]{1,96}$/.test(set.id) || ids.has(set.id) ||
          typeof set.reviewedBy !== 'string' || !set.reviewedBy.trim() || !Array.isArray(set.items) ||
          set.items.length !== (activity === 'daily' ? 2 : lesson.problems.length)) invalid();
      ids.add(set.id);
      if (activity === 'daily') {
        if (!/^\d{4}-\d\d-\d\d$/.test(set.day) || days.has(set.day) ||
            new Date(set.day + 'T00:00:00Z').toISOString().slice(0,10) !== set.day) invalid();
        days.add(set.day);
      }
      const types = new Set();
      for (const { problemId, seed } of set.items) {
        const { pool, reviewOnly } = pools.get(problemId) ?? {};
        if (!pool || types.has(problemId) || !Number.isSafeInteger(seed) || seed < 0 || seed >= 1e12) invalid();
        if (reviewOnly && (seed >= pool.length || reviewOnly.includes(seed))) invalid();
        const expression = key(pool[seed % pool.length]);
        if (reserved.has(expression)) invalid();
        types.add(problemId);
        reserved.add(expression);
      }
    }
  }
  const reviewSeeds = new Map();
  for (const [id, { pool, reviewOnly }] of pools) {
    const available = pool.flatMap((entry, seed) =>
      reserved.has(key(entry)) || (reviewOnly && !reviewOnly.includes(seed)) ? [] : [seed]);
    if (available.length < 2) invalid();
    if (available.length < pool.length) reviewSeeds.set(id, available);
  }
  lesson.challenges = catalog;
  lesson.reviewSeeds = reviewSeeds;
}

// 회차를 시작할 때만 실제 번호로 변환해 두어 자료가 추가되어도
// 이어서 풀던 복습 문제와 이미 읽었던 힌트가 바뀌지 않는다.
export function reviewItem(lesson, { problemId, seed }) {
  const allowed = lesson.reviewSeeds?.get(problemId) ??
    (['natDivNat','application','prism','decimalDivNat','ratio','graph','volume','fracdiv','space','prop','circle','cylinder','decdiv2'].includes(lesson.problems.find(p => p.id === problemId)?.generator) ? fixedReviews : null);
  return { problemId, seed: allowed ? allowed[seed % allowed.length] : seed };
}
