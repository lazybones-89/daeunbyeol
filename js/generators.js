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

export function fracDivNat(params, seed, exclude = '') {
  if (!Number.isSafeInteger(seed) || seed < 0) throw new RangeError('복습 번호를 확인해 주세요.');
  const pool = candidates(params, exclude);
  if (pool.length < 2) throw new RangeError('복습 숫자 범위를 넓혀 주세요.');
  // A coprime stride visits every candidate, spacing out similar operands.
  let stride = Math.ceil(pool.length / 3);
  while (gcd(stride, pool.length) !== 1) stride++;
  const { n, d, k, left, question } = pool[(seed % pool.length) * stride % pool.length];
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
    type: 'generated', seed, question, solution, hints: [hint],
    answer: { kind: 'fraction', value, ...(params.word ? { unit: 'L' } : {}) },
    commonMistakes: [
      { value: reduce(`${n * k}/${d}`), feedback: '똑같이 나누면 한 몫은 처음보다 작아져요.' }
    ]
  };
}

export function generateReview(problem, seed) {
  if (problem.generator !== 'fracDivNat') throw new Error('복습 문제 유형을 확인해 주세요.');
  return { ...problem, ...fracDivNat(problem.params, seed, problem.question) };
}
