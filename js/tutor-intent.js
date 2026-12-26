import { solutionOperands, solutionAlignment } from './explanations.js';
import { gcd, reduce } from './fraction.js';
import { josa } from './josa.js';

// All substitutions come from the displayed problem, never from the typed question.
function valuesFor(problem) {
  const [n,d,k] = solutionOperands(problem);
  const unit = problem.answer.unit || '';
  const u = unit ? ' ' + unit : '';
  const kind = unit === 'm' ? '길이' : '양';
  const x = reduce(`${n}/${d}`, true);
  const whole = Math.floor(n/d);
  const object = a => a + josa(a, '을', '를');
  const predicate = a => a + u + (unit ? '예요' : josa(a, '이에요', '예요'));
  const { den, left, right } = solutionAlignment(problem);
  return {
    n, d, k, x, u, unit, kind, whole, den, left, right,
    z:problem.params.amounts?.[2], r:n%d, wholeD:whole*d, rem:n%k, g:gcd(n,k), group:n/k,
    xPred:predicate(x), piecePred:predicate('1/' + d), subject:josa(n,'이','가'),
    nObj:object(n), kObj:object(k), dObj:object(d), kTopic:k + josa(k,'은','는'),
    kindSubject:kind + (unit === 'm' ? '가' : '이'),
    kindObj:kind + (unit === 'm' ? '를' : '을'),
    kindPred:kind + (unit === 'm' ? '예요' : '이에요')
  };
}

// Each semantic key is attached at the point the matching solution line is
// written. An optional mixed-number conversion may move a line down one place.
export function tutorSteps(problem, solution, catalog) {
  if (!catalog?.steps || !catalog.cards || !Array.isArray(solution?.stepKeys) ||
      solution.stepKeys.length !== solution.steps?.length) return [];
  const values = ['space','prop','circle','cylinder','decdiv2','fracdiv','volume','graph','ratio','prism','decimalDivNat'].includes(problem.generator) ? {} : valuesFor(problem), result = [];
  for (const key of solution.stepKeys) {
    const entry = catalog.steps[key];
    if (!entry?.title || !Array.isArray(entry.cards) || ![2,3].includes(entry.cards.length)) return [];
    const questions = [];
    for (const id of entry.cards) {
      const card = catalog.cards[id];
      if (!card?.label || typeof card.answer !== 'string' || !Array.isArray(card.terms)) return [];
      const answer = card.answer.replace(/\{(\w+)\}/g, (token,name) => values[name] ?? token);
      if (!answer || /[{}]/.test(answer)) return [];
      questions.push({label:card.label, answer, terms:card.terms});
    }
    result.push({key, title:entry.title, questions});
  }
  return result;
}

const compact = text => text.normalize('NFKC').replace(/[^가-힣0-9a-z]/gi, '').toLowerCase();

// A match is local to the selected line. Do not remember, log, echo or forward
// the question. Return only indices of prewritten cards, or none on a miss.
export function classifyIntent(text, step) {
  const input = compact(text);
  const questions = step?.questions;
  if (!input || !Array.isArray(questions) || questions.length < 2) return [];
  const exact = questions.findIndex(({label}) => input === compact(label));
  if (exact >= 0) return [exact];
  const hits = [];
  questions.forEach(({terms}, index) => {
    const score = Math.max(0, ...terms.filter(term => input.includes(term)).map(term => term.length));
    if (score) hits.push({index, score});
  });
  hits.sort((a,b) => b.score - a.score);
  if (hits.length) {
    if (hits.length === 1 || hits[0].score > hits[1].score) return [hits[0].index];
    return [hits[0].index, hits[1].index];
  }
  if (/이해가?안|이해못|모르겠|헷갈|알려줘|설명해|^왜(요|죠|일까|그래요)?$/.test(input)) return [0,1];
  return [];
}
