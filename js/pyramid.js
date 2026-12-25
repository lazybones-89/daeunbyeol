// 각뿔은 p1과 p2에서만 보기를 쓴다. 채점과 복습은 공통 입체도형 경로를 쓴다.
export const pyramidLessonId = 'm6-1-02-c';
const text = s => typeof s === 'string' && s.trim().length > 0;
const words = (a,n) => Array.isArray(a) && a.length === n && a.every(text);
const invalid = () => { throw new Error('각뿔의 그림, 보기와 풀이 자료를 확인해 주세요.'); };

function validateItem(item, figure, index) {
  const { answer, options, hints, solution, stepKeys } = item;
  if (item.figure !== figure || !text(item.question) || !text(item.check) ||
      !words(hints,1) || ![3,4].includes(solution?.length) || !words(solution,solution.length) ||
      !words(stepKeys,solution.length) || !stepKeys.every(k => /^py[A-Z][a-zA-Z]+$/.test(k))) invalid();
  if (index < 2) {
    if (answer?.kind !== 'choice' || answer.unit || !Array.isArray(options) || options.length !== 3 ||
        !options.every((o,i) => o.id === 'opt'+(i+1) && text(o.label)) ||
        new Set(options.map(o => o.label.trim())).size !== 3 ||
        !options.some(o => o.id === answer.value)) invalid();
  } else if (options || answer?.kind !== 'natural' || answer.unit !== (index === 4 ? 'cm' : '개') ||
      !text(answer.value) || !/^[1-9]\d?$/.test(answer.value)) invalid();
}

export function validatePyramids(lesson) {
  if (lesson.id !== pyramidLessonId || lesson.problems.length !== 5 ||
      lesson.concept.length !== 6 || lesson.examples.length !== 2) invalid();
  lesson.concept.forEach((card,i) => {
    const n = [2,4,2,2,2,4][i];
    if (card.diagram !== 'pyramid' || card.figure !== 'C'+(i+1) ||
        ![card.title,card.text,card.equation,card.prompt].every(text) ||
        !words(card.views,n) || new Set(card.views).size !== n ||
        ([1,3].includes(i) && (!words(card.equations,n) || card.equations[0] !== card.equation)) ||
        (i === 5 && (!Array.isArray(card.comparison) || card.comparison.length !== n ||
          !card.comparison.every(pair => words(pair,2))))) invalid();
  });
  lesson.examples.forEach((e,i) => {
    if (e.diagram !== 'pyramid' || e.figure !== 'E'+(i+1) ||
        ![e.question,e.prompt,e.hint,e.feedback,e.check].every(text) ||
        !words(e.steps,4) || e.blankStep !== 2 || !words(e.choices,2) ||
        e.choices.filter(s => s === e.steps[e.blankStep]).length !== 1) invalid();
  });
  lesson.problems.forEach((p,i) => {
    const suffix = '-p'+(i+1);
    if (p.id !== pyramidLessonId + suffix || p.generator !== 'prism' || !text(p.label) ||
        p.params?.diagram !== 'pyramid' || p.params.word !== true ||
        !Array.isArray(p.params.variants) || p.params.variants.length !== 6) invalid();
    validateItem(p, 'O'+suffix, i);
    p.params.variants.forEach((item,seed) => {
      if ('params' in item || 'generator' in item || 'id' in item) invalid();
      const figure = seed < 4 ? 'R0'+(seed+1)+suffix : p.figure + (seed === 4 ? '-M' : '-R');
      validateItem(item, figure, i);
      // 복습은 도면 방향만 바뀐다. 보기의 의미와 풀이 줄도 원문과 짝이 맞아야 한다.
      if (seed >= 4 && ['answer','options','question','hints','solution','stepKeys','check']
          .some(key => JSON.stringify(item[key]) !== JSON.stringify(p[key]))) invalid();
    });
  });
}
