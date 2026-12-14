import { josa } from './josa.js';

// All numerators and denominators stay integers, even for decimal input.
export function gcd(a, b) {
  while (b) [a, b] = [b, a % b];
  return a;
}

function parse(value) {
  const input = String(value).trim();
  const fraction = /^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/.exec(input);
  if (fraction) {
    const [, whole = '0', numerator, denominator] = fraction;
    const d = BigInt(denominator);
    if (d === 0n) return null;
    return { n: BigInt(whole) * d + BigInt(numerator), d, isFraction: true };
  }
  const decimal = /^(\d+)(?:\.(\d+))?$/.exec(input);
  if (!decimal) return null;
  const [, whole, tail = ''] = decimal;
  return { n: BigInt(whole + tail), d: 10n ** BigInt(tail.length), isFraction: false };
}

function format({ n, d }, mixed = false) {
  const factor = gcd(n, d);
  n /= factor;
  d /= factor;
  if (d === 1n) return String(n);
  if (mixed && n > d) return `${n / d} ${n % d}/${d}`;
  return `${n}/${d}`;
}

export function reduce(value, mixed = false) {
  const fraction = parse(value);
  return fraction ? format(fraction, mixed) : null;
}

export function equalFractions(a, b) {
  const x = parse(a);
  const y = parse(b);
  return !!x && !!y && x.n * y.d === x.d * y.n;
}

export function checkAnswer(input, problem) {
  const value = parse(input);
  if (!value) {
    const message = /\/\s*0+\s*$/.test(input)
      ? '분모에는 0이 올 수 없어요'
      : '분자와 분모를 모두 채워 주세요.';
    return { valid: false, correct: false, simplified: null, needsReduction: false, message };
  }
  const simplified = format(value);
  const needsReduction = value.isFraction && gcd(value.n, value.d) !== 1n;
  const matches = equalFractions(input, problem.answer.value);
  const correct = matches && !(needsReduction && problem.accept?.requireSimplest);
  let message = '';
  if (matches && needsReduction) {
    message = correct ? `맞았어요! 약분하면 ${simplified}${josa(simplified, '이', '가')} 돼요.` : '조금 더 약분해 볼까요?';
  }
  return { valid: true, correct, simplified, needsReduction, message };
}
