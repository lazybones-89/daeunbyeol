// Each figure ID ties a reviewed manuscript to one local drawing. Only the
// last two variants are reflections, never members of a reward set.
export const netLessonId = 'm6-1-02-b';
const text = value => typeof value === 'string' && value.trim().length > 0;
const invalid = () => { throw new Error('전개도와 풀이 자료를 확인해 주세요.'); };

function validateItem(item, figure, index) {
  const {answer, options, solution, stepKeys, hints} = item;
  if (item.figure !== figure || !text(item.question) || !text(item.check) ||
      !Array.isArray(hints) || hints.length !== 1 || !text(hints[0]) ||
      !Array.isArray(solution) || ![3,4].includes(solution.length) || !solution.every(text) ||
      !Array.isArray(stepKeys) || stepKeys.length !== solution.length ||
      !stepKeys.every(key => /^net[A-Z][a-zA-Z]+$/.test(key))) invalid();
  if (index < 3) {
    if (answer?.kind !== 'choice' || answer.unit || !Array.isArray(options) ||
        options.length !== 3 || !options.every((o,i) => o.id === 'opt' + (i+1) && text(o.label)) ||
        new Set(options.map(o => o.label)).size !== options.length ||
        !options.some(o => o.id === answer.value)) invalid();
  } else {
    // p4 changes units between sets. p5 always asks for the height.
    const count = index === 3 && (figure.startsWith('O-') || figure.startsWith('R03-'));
    if (options || answer?.kind !== 'natural' || !text(answer.value) ||
        !/^[1-9]\d?$/.test(answer.value) || answer.unit !== (count ? '개' : 'cm')) invalid();
  }
}

export function validateNets(lesson) {
  if (lesson.id !== netLessonId || lesson.problems.length !== 5 ||
      lesson.concept.length !== 6 || lesson.examples.length !== 2 ||
      !['C1','C2','C2-1','C3가','C4','C5'].every((id,i) => lesson.concept[i].figure === id) ||
      lesson.concept[2].drawing?.length !== 3 || !lesson.concept[2].drawing.every(text)) invalid();
  lesson.examples.forEach((e,i) => {
    if (e.figure !== 'E'+(i+1) || e.steps?.length !== 4 || e.blankStep !== 2 ||
        e.choices?.length !== 2 || e.choices.filter(s => s === e.steps[2]).length !== 1) invalid();
  });
  lesson.problems.forEach((p,i) => {
    const suffix = '-p' + (i+1);
    if (p.id !== netLessonId + suffix || p.generator !== 'prism' ||
        p.params?.diagram !== 'net' || p.params.word !== true ||
        !Array.isArray(p.params.variants) || p.params.variants.length !== 6) invalid();
    validateItem(p, 'O' + suffix, i);
    p.params.variants.forEach((item,seed) => {
      const figure = seed < 4 ? 'R0' + (seed+1) + suffix : p.figure + (seed === 4 ? '-X' : '-Y');
      if ('params' in item || 'generator' in item || 'id' in item) invalid();
      validateItem(item, figure, i);
      if (seed >= 4 && (item.answer.value !== p.answer.value ||
          item.options?.some((opt,k) => opt.label !== p.options[k].label))) invalid();
    });
  });
}
