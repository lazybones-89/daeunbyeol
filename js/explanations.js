import { spaceSolution } from './space.js';
import { circleSolution } from './circle.js';
import { cylinderSolution } from './cylinder.js';
import { propSolution } from './prop.js';
import { decdiv2Solution } from './decdiv2.js';
import { fracdivSolution } from './fracdiv.js';
import { volumeSolution } from './volume.js';
import { ratioSolution } from './ratio.js';
import { prismSolution } from './prism.js';
import { equalFractions, gcd, reduce } from './fraction.js';
import { josa } from './josa.js';

// A piece size in an otherwise useful hint can be the entire answer.
// Also check the fractional part of a mixed number as a separate token.
export function displayHint(problem) {
  const hint = problem.hints[0];
  if (['space','prop','circle','cylinder','decdiv2','fracdiv','volume','graph','ratio','prism','decimalDivNat'].includes(problem.generator)) return hint;
  const reveals = [...hint.matchAll(/(?:(\d+) )?(\d+\/\d+)/g)].some(([full, whole, part]) =>
    equalFractions(full, problem.answer.value) || (whole && equalFractions(part, problem.answer.value)));
  if (!reveals) return hint;
  if (problem.params.word) return '‘똑같이 나누어 담는다’는 나눗셈이에요. 주스의 양을 가분수로 나타내 봐요.';
  if (problem.params.mixed) return '대분수는 먼저 가분수로 바꿔요. 작은 조각이 모두 몇 개일까요?';
  return '같은 크기의 조각을 묶음 수에 맞게 똑같이 나눠 봐요.';
}

// [numerator, denominator, divisor] for the ten originals without params.amounts.
// Generated problems carry exactly the operands selected by their generator.
const originals = {
  'm6-1-01-a-p1':[1,1,4], 'm6-1-01-a-p2':[3,1,7], 'm6-1-01-a-p3':[6,1,8],
  'm6-1-01-a-p4':[11,1,5], 'm6-1-01-a-p5':[9,1,6],
  'm6-1-01-b-p1':[4,5,2], 'm6-1-01-b-p2':[3,4,2], 'm6-1-01-b-p3':[5,3,5],
  'm6-1-01-b-p4':[6,7,4], 'm6-1-01-b-p5':[9,4,3]
};

// The learner's explanation and tutor cards use the same operands, including seed 0.
export function solutionOperands(problem) {
  if (problem.generator !== 'application') return problem.operands ?? originals[problem.id];
  const [x, k] = problem.params.amounts;
  return [...parts(x), k];
}

const object = x => x + josa(x, '을', '를');
// ㄹ로 끝나는 일·칠·팔은 ‘로’를 쓴다.
const by = n => n + (/[036]$/.test(n) ? '으로' : '로');
const ratio = (n,d) => `${n}/${d}`;
const parts = s => {
  const [n, d = 1] = s.split('/').map(Number);
  return [n, d];
};
const chain = (...values) => values.filter((v,i) => !i || values[i-1] !== v).join(' = ');

function pieces(n, d, unit) {
  const whole = Math.floor(n / d);
  const line = unit
    ? `${whole} ${unit}는 1/${d} ${unit} 조각 ${whole*d}개, 남은 ${n%d}개를 더해요.`
    : `1은 1/${d} 조각 ${d}개예요. 남은 ${n%d}개도 더해요.`;
  return [line, `${whole} × ${d} + ${n%d} = ${n}`];
}

function natural({params, operands, id}, {add, check, y, mixed}) {
  const [n, , k] = operands ?? originals[id];
  const raw = ratio(n,k);
  const g = gcd(n,k);
  switch (params.rule) {
    case 'unit':
      add('onePiece', `1을 ${k}등분할 때 한 조각의 크기를 찾아요.`);
      add('denominator', `분모에는 조각 수 ${object(k)} 써요.`);
      add('numerator', '그중 한 조각이니까 분자는 1이에요.', `1 ÷ ${k} = ${raw}`);
      break;
    case 'proper':
      add('personShare', `${n}개를 ${k}명이 똑같이 나눌 때 한 명의 몫을 구해요.`);
      add('splitOne', '하나를 나누면 한 명이 한 조각씩 받아요.', `1 ÷ ${k} = 1/${k}`);
      add('collect', `그런 조각을 ${n}개 모아요.`, `1/${k} × ${n} = ${y}`);
      add('order', '나눌 양은 분자에, 사람 수는 분모에 써요.', `${n} ÷ ${k} = ${y}`);
      break;
    case 'reduce':
      add('divideGoal', `${object(n)} ${k}등분해 한 몫을 구해요.`);
      add('order', '나눌 양을 위에, 나누는 수를 아래에 써요.', `${n} ÷ ${k} = ${raw}`);
      add('reduceTop', `분자를 ${by(g)} 나눠요.`, `${n} ÷ ${g} = ${n/g}`);
      add('reduceBottom', '크기가 같으려면 분모도 같은 수로 나눠요.', `${k} ÷ ${g} = ${k/g}`);
      add('equivalent', '같은 크기를 더 간단한 분수로 썼어요.', chain(raw, y));
      break;
    case 'improper': {
      const h = Math.floor(n/k), r = n%k;
      add('personShare', `${n}개를 ${k}명이 나눌 때 한 명의 몫을 찾아요.`);
      add('order', '전체를 사람 수로 나눈 값을 분수로 써요.', `${n} ÷ ${k} = ${raw}`);
      add('wholeShare', `한 명에게 ${h}개씩 주면 ${r}개가 남아요.`, `${n} = ${k} × ${h} + ${r}`);
      add('remainder', `남은 ${r}개도 똑같이 나눠요.`, `${r} ÷ ${k} = ${r}/${k}`);
      add('mixedShare', '먼저 받은 몫과 남은 몫을 합쳐요.', `${h} + ${r}/${k} = ${mixed}`);
      break;
    }
    case 'ribbon': {
      const [a,b] = parts(y), h = Math.floor(a/b);
      add('quantityGoal', '리본 한 조각의 길이를 구해요.');
      add('writeDivision', `전체 ${n} m를 조각 수 ${by(k)} 나눠요.`, `${n} ÷ ${k} = ${raw}`);
      add('simplify', `분자와 분모를 ${by(g)} 나눠 약분해요.`, chain(raw, y));
      add('ribbonMixed', `온전한 ${h} m와 나머지를 합쳐 써요.`, `${y} = ${h} + ${a%b}/${b} = ${mixed}`);
      break;
    }
  }
  return check(params.word ? '모든 조각을 이으면 원래 길이예요.' : '같은 몫을 모으면 처음 수가 돼요.',
    `${y} × ${k} = ${n}`);
}

function fraction({params, operands, id, answer}, {add, check, y}) {
  const [n,d,k] = operands ?? originals[id];
  const left = ratio(n,d), x = reduce(left,true);
  const raw = ratio(n,d*k);
  const times = `${x} × 1/${k}`;
  if (params.mixed) {
    add('fractionGoal', params.word ? `컵 ${k}개에 나눌 때 한 컵의 주스 양을 구해요.` : `대분수를 ${k}등분한 한 몫을 구해요.`);
    add('countPieces', ...pieces(n, d, answer.unit));
    add('improper', '작은 조각을 모두 세어 가분수로 써요.', chain(x, left));
    add('groupPieces', params.word ? '컵마다 들어가는 조각 수를 구해요.' : '한 묶음에 들어갈 조각 수를 구해요.',
      `${n} ÷ ${k} = ${n/k}`);
    add('keepSize', `한 몫은 1/${d}${params.word ? ' L' : ''}씩 ${n/k}개예요.`, `${left} ÷ ${k} = ${y}`);
  } else if (params.rule === 'divisible') {
    add('fractionGoal', `${object(x)} 똑같이 나눠 한 묶음의 양을 찾아요.`);
    add('pieceSize', `크기가 1/${d}인 조각이 ${n}개 있어요.`, `${x} = 1/${d} × ${n}`);
    add('groupPieces', `조각 수를 ${k}묶음으로 똑같이 나눠요.`, `${n} ÷ ${k} = ${n/k}`);
    add('keepSize', `조각 크기는 그대로예요. 한 묶음에 ${n/k}개예요.`, `${x} ÷ ${k} = ${y}`);
  } else {
    add('fractionGoal', `${object(x)} ${k}등분해 한 몫을 구해요.`);
    if (params.rule === 'coprime') {
      add('multiplyShare', `한 몫은 전체의 1/${k}이니 1/${k}을 곱해요.`, chain(`${x} ÷ ${k}`, times));
      add('denominatorGrows', `조각마다 ${k}등분하니 분모가 커져요.`, `${d} × ${k} = ${d*k}`);
      add('keepNumerator', n === 1 ? '작아진 조각 하나가 한 몫이에요.' : `분자에 1을 곱해도 조각은 ${n}개예요.`, chain(times, y));
    } else {
      add('multiplyShare', `한 몫은 나눌 양의 1/${k}이에요.`, chain(`${x} ÷ ${k}`, times));
      add('multiplyParts', '분자끼리, 분모끼리 곱해요.', chain(times, raw));
      add('simplify', `분자와 분모를 ${by(gcd(n,d*k))} 나눠 약분해요.`, chain(raw, y));
    }
  }
  return check(params.word ? '컵마다 담은 양을 모으면 처음 양이에요.' : '한 몫에 묶음 수를 곱해 처음 수를 확인해요.',
    chain(`${y} × ${k}`, left, x));
}

// First entry is the original, then the variants in catalog order.
const goals = {
  share: ['한 조각의 길이','모빌 하나에 쓸 실의 길이','한 병에 든 사과즙의 양','머리띠 하나에 쓴 리본의 길이','한 모둠이 받은 레몬물의 양','한 줄의 길이','한 명이 마신 자몽즙의 양'],
  mixed: ['한 병에 담을 포도즙의 양','한 병에 담을 보리차의 양','상자 하나에 쓸 끈의 길이','한 통에 넣을 오렌지즙의 양','팔찌 하나에 쓴 색실의 길이','한 병에 담을 복숭아차의 양','한 명이 받을 실의 길이'],
  before: ['노란 띠 한 조각의 길이','한 병에 담을 레몬물의 양','한 명이 받을 리본의 길이','한 통에 담을 보리차의 양','파란 끈 한 조각의 길이','한 병에 담을 사과즙의 양','은색 띠 한 조각의 길이'],
  after: ['한 조각에 남은 길이','한 병에 남은 레몬물의 양','한 명에게 남은 리본의 길이','한 통에 남은 보리차의 양','한 조각에 남은 길이','한 병에 남은 사과즙의 양','한 조각에 남은 길이'],
  restore: ['처음 주스의 양','처음 초록 끈의 길이','처음 매실차의 양','처음 노란 끈의 길이','처음 포도즙의 양','처음 리본의 길이','처음 유자차의 양']
};

// Keep the unreduced result for the line that teaches common denominators.
function align(x, z, op) {
  const [a,b] = parts(x), [c,d] = parts(z);
  const den = b*d/gcd(b,d), left = a*den/b, right = c*den/d;
  const raw = ratio(op === '+' ? left+right : left-right, den);
  const expression = `${left}/${den} ${op} ${right}/${den}`;
  return { den, left, right, same:b===d, raw, expression };
}

// Use the same common denominator and unreduced counts in the tutor cards.
export function solutionAlignment({params}) {
  if (!params.amounts) return {};
  const [x,k,z] = params.amounts;
  const [n,d] = parts(x);
  switch (params.rule) {
    case 'before': return align(x,z,'−');
    case 'after': return align(reduce(ratio(n,d*k)),z,'−');
    case 'restore': return align(reduce(ratio(n*k,d)),z,'+');
    default: return {};
  }
}

function application({params, seed, answer}, {add, check, y}) {
  const {rule, amounts:[x,k,z], variants} = params;
  const index = seed == null ? 0 : 1 + seed % variants.length;
  const [n,d] = parts(x), start = reduce(x,true);
  const unit = answer.unit, length = unit === 'm';
  add(rule === 'restore' ? 'initialGoal' : rule === 'after' ? 'remainingGoal' : 'quantityGoal', goals[rule][index] + (length ? '를' : '을') + ' 구해요.');

  if (rule === 'share') {
    add('writeDivision', `전체 ${x} ${unit}를 똑같이 ${k}등분해요.`, `${x} ÷ ${k}`);
    add('order', '전체는 분자에, 나눌 몫의 수는 분모에 써요.', `${x} ÷ ${k} = ${y}`);
    add('smaller', `한 몫은 1 ${unit}보다 작아요. 분자가 분모보다 작죠.`);
    return check(`모든 몫을 더하면 처음 ${length ? '길이가' : '양이'} 돼요.`, `${y} × ${k} = ${x}`);
  }
  if (rule === 'mixed') {
    const raw = ratio(n,d*k), g = gcd(n,d*k);
    add('countPieces', ...pieces(n,d,unit));
    add('improper', '작은 조각 수를 분자에 써요.', chain(start,x));
    add('multiplyShare', `한 몫은 전체의 1/${k}이에요.`, `${x} ÷ ${k} = ${x} × 1/${k}`);
    add('multiplyParts', '분자끼리, 분모끼리 곱해요.', `${x} × 1/${k} = ${raw}`);
    if (g > 1) add('simplify', `분자와 분모를 ${by(g)} 나눠요.`, chain(raw,y));
    return check(`모든 몫을 모으면 처음 ${length ? '길이와' : '양과'} 같아요.`, `${y} × ${k} = ${start}`);
  }
  if (rule === 'before') {
    const {expression,raw} = align(x,z,'−'), remaining = reduce(raw);
    const [a,b] = parts(remaining), g = gcd(a,b*k);
    if (start !== x) add('improper', '먼저 대분수를 가분수로 바꿔요.',chain(start,x));
    add('takeOnce', `전체에서 ${z} ${unit}를 한 번만 빼요.`);
    add('subtractTotal', `분모를 맞춰 남은 ${length ? '길이를' : '양을'} 구해요.`,
      chain(`${x} − ${z}`, expression, raw, remaining));
    add('divideRest', `남은 부분만 ${k}등분해요.`, `${remaining} ÷ ${k} = ${remaining} × 1/${k}`);
    add('multiplyParts', g > 1 ? `곱한 뒤 위아래를 ${by(g)} 나눠요.` : '분자끼리, 분모끼리 곱해요.',
      chain(`${remaining} × 1/${k}`, ratio(a,b*k), y));
    return check('몫을 다 모으고 처음에 뺀 만큼 한 번만 더해요.', `${y} × ${k} + ${z} = ${start}`);
  }
  if (rule === 'after') {
    const share = reduce(ratio(n,d*k));
    if (start !== x) add('improper', '먼저 전체를 가분수로 바꿔요.', chain(start,x));
    add('findShare', `${start === x ? '먼저' : '그다음'} 전체를 ${k}등분해 한 몫을 구해요.`,
      chain(`${x} ÷ ${k}`, ratio(n,d*k), share));
    add('takeEach', `한 몫에서 ${z} ${unit}만큼 빼요.`, `${share} − ${z}`);
    const {den, expression, raw} = align(share,z,'−');
    add('subtractShare', `분모를 ${by(den)} 맞춰 같은 크기의 조각으로 세요.`, chain(expression,raw));
    if (raw !== y) add('simplify', '분자와 분모를 같은 수로 나눠요.',chain(raw,y));
    const recap = length ? '잘라 낸 만큼씩 붙여서 모두 이어요.' :
      index === 3 ? '통마다 마신 만큼씩 다시 채워 모아요.' : '병마다 덜어 낸 만큼씩 다시 채워 모아요.';
    return check(recap, `(${y} + ${z}) × ${k} = ${start}`);
  }
  if (start !== x) add('improper', '계산하기 좋게 한 몫을 가분수로 써요.',chain(start,x));
  const total = reduce(ratio(n*k,d));
  add('collectShares', `같은 몫이 ${k}개이니 ${object(k)} 곱해요.`, chain(`${x} × ${k}`, ratio(n*k,d), total));
  add('addLeft', `남은 ${z} ${unit}도 처음에 함께 있었어요.`, `${total} + ${z}`);
  const {same,den,expression,raw} = align(total,z,'+');
  add(same ? 'addSame' : 'addUnlike', same ? '분모가 같으니 분자끼리 더해요.' : `분모를 ${by(den)} 맞추고 분자끼리 더해요.`,
    chain(expression,raw));
  if (raw !== y) add('simplify', '분자와 분모를 같은 수로 나눠 약분해요.',chain(raw,y));
  return check('남은 부분을 빼고 나누면 한 몫이 나와요.', `(${y} − ${z}) ÷ ${k} = ${start}`);
}

// Presentation only. Never save the steps, infer operands from prose or reselect a seed.
export function detailedSolution(problem) {
  if (problem.generator==='space') return spaceSolution(problem);
  if (problem.generator==='circle') return circleSolution(problem);
  if (problem.generator==='cylinder') return cylinderSolution(problem);
  if (problem.generator==='prop') return propSolution(problem);
  if (problem.generator==='decdiv2') return decdiv2Solution(problem);
  if (problem.generator==='fracdiv') return fracdivSolution(problem);
  if (problem.generator==='volume') return volumeSolution(problem);
  if (['graph','ratio'].includes(problem.generator)) return ratioSolution(problem);
  if (problem.generator === 'decimalDivNat') {
    const {value,unit} = problem.answer;
    return {steps:problem.solution, stepKeys:problem.stepKeys, check:problem.check,
      answer:unit ? value+' '+unit : value};
  }
  if (problem.generator === 'prism') return prismSolution(problem);
  const {value:y, unit} = problem.answer;
  const suffix = unit ? ' ' + unit : '';
  const mixed = reduce(y,true);
  const answer = chain(y + suffix, mixed + suffix);
  // Optional lines (e.g. conversion before subtracting) shift the numbers.
  // Name each step where its text and equation are created.
  const steps = [], stepKeys = [];
  const add = (key, text, equation = '') => {
    stepKeys.push(key);
    steps.push([text,equation]);
  };
  const check = (text, equation) => ({ steps, stepKeys, answer, check:[text,equation] });
  const explain = {natDivNat:natural, fracDivNat:fraction, application}[problem.generator];
  return explain(problem, {add, check, y, mixed});
}
