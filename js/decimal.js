// 교재의 수와 편집 중인 문자열을 분리한다. 소수점 아래 세 칸을 모두 정수로 맞춘다.
const whole = /^(?:0|[1-9]\d?)(?:\.\d{1,3})?$/;
export function normalizeDecimal(raw) {
  if (typeof raw !== 'string') return null;
  const s = raw.startsWith('.') ? '0'+raw : raw;
  if (!whole.test(s)) return null;
  const [a,b=''] = s.split('.');
  return Number(a)*1000 + Number(b.padEnd(3,'0'));
}

export function decimalGrade(p,t) {
  const raw = t.pad.values[1];
  const value = normalizeDecimal(raw);
  if (value === null) {
    const message = !raw ? '답을 먼저 입력해요.' : raw.endsWith('.') ? '점 뒤에 숫자를 써 주세요.' :
      /^0\d/.test(raw) ? '맨 앞의 0을 지워 주세요.' : '숫자와 소수점을 확인해요.';
    return {valid:false,correct:false,message};
  }
  const correct = value === normalizeDecimal(p.answer.value);
  const extra = correct && raw.includes('.') && raw.endsWith('0');
  const prefix = t.attempt === 2 ? '다시 생각해서 맞혔어요!' : '맞았어요!';
  return {valid:true,correct,message:extra ? prefix+' 끝의 0은 빼도 같아요.' : ''};
}

export const isDecimalLesson = lesson => /^m6-1-03-[abc]$/.test(lesson.id);
const invalid = () => { throw new Error('소수의 나눗셈 수업 자료를 확인해 주세요.'); };
const text = s => typeof s === 'string' && s.trim().length > 0;
const pair = a => Array.isArray(a) && a.length === 2 && text(a[0]) && typeof a[1] === 'string';
const number = s => text(s) && /^(?:0|[1-9]\d?)(?:\.\d{1,2})?$/.test(s) && normalizeDecimal(s)>0;
const validDivision = p => number(p.dividend) && Number.isInteger(p.divisor) && p.divisor>=2 && p.divisor<=9;

export function validateDecimals(lesson) {
  const k = lesson.id.slice(-1), seen = new Set();
  if (!isDecimalLesson(lesson) || lesson.problems.length !== 5 ||
      lesson.concept.length !== (k==='c'?4:5) || lesson.examples.length !== 2) invalid();
  lesson.concept.forEach((c,i)=>{
    if (!validDivision(c) || c.figure!==k+'-C'+(i+1) ||
        ![c.title,c.text,c.prompt,c.equation].every(text) || !Array.isArray(c.views) ||
        c.views.length!==(k==='a' && i===0 ? 3:2) || !c.views.every(text)) invalid();
  });
  lesson.examples.forEach((e,i)=>{
    if (!validDivision(e) || e.figure!==k+'-E'+(i+1) || e.blankStep!==2 || e.steps.length!==4 ||
        ![e.prompt,e.question,e.hint,e.feedback,e.check,...e.steps].every(text) ||
        e.choices.length!==2 || !e.choices.every(text) || e.choices.filter(s=>s===e.steps[2]).length!==1) invalid();
  });
  lesson.problems.forEach((p,i)=>{
    const variants = p.params?.variants;
    if (p.id!==lesson.id+'-p'+(i+1) || p.generator!=='decimalDivNat' || !text(p.label) ||
        !Array.isArray(variants) || variants.length!==6 || p.params.word!==(p.diagram==='story')) invalid();
    for (const q of [p,...variants]) {
      if (q!==p && ('id' in q || 'generator' in q || 'params' in q)) invalid();
      const a=q.answer;
      if (!validDivision(q) || !text(q.question) || !q.question.includes(q.dividend) ||
          !['inline','vertical','story'].includes(q.diagram) || q.diagram!==p.diagram ||
          a?.kind!=='decimal' || !number(a.value) || !a.value.includes('.') || a.value.endsWith('0') ||
          normalizeDecimal(a.value)*q.divisor!==normalizeDecimal(q.dividend) ||
          !(p.params.word ? ['m','L','kg','cm','g','km'].includes(a.unit) : a.unit==='') ||
          q.hints?.length!==1 || !text(q.hints[0]) || !Array.isArray(q.solution) ||
          q.solution.length<3 || q.solution.length>5 || !q.solution.every(pair) ||
          !Array.isArray(q.stepKeys) || q.stepKeys.length!==q.solution.length ||
          !q.stepKeys.every(s=>/^dc[A-Z][a-zA-Z]+$/.test(s)) || !pair(q.check)) invalid();
      const key = normalizeDecimal(q.dividend)+'/'+q.divisor;
      if (seen.has(key)) invalid();
      seen.add(key);
    }
  });
}

export function registerDecimals(lesson,catalog) {
  validateDecimals(lesson);
  if (catalog.daily.length || catalog.retry.length!==4) invalid();
  catalog.retry.forEach((s,seed)=>{
    if (s.id!==lesson.id+'-r0'+(seed+1) || !text(s.reviewedBy) || !Array.isArray(s.items) ||
        s.items.length!==5 || !s.items.every((x,i)=>x.seed===seed && x.problemId===lesson.problems[i].id)) invalid();
  });
  lesson.challenges = catalog;
  lesson.reviewSeeds = new Map(lesson.problems.map(p=>[p.id,[4,5]]));
}

export function decimalVariant(p,seed) {
  if (!Number.isSafeInteger(seed) || seed<0 || seed>5) invalid();
  return {...p,...p.params.variants[seed],type:'generated',seed};
}

export function decimalSession(lesson,t) {
  const {active,mixed,values} = t.pad;
  if (active!==1 || mixed || t.optionId!==undefined || t.mode==='daily' ||
      !Array.isArray(values) || values.length!==3 || values[0]!=='' || values[2]!=='' ||
      typeof values[1]!=='string' || !/^(?:(?:0|[1-9]\d?)(?:\.\d{0,3})?)?$/.test(values[1]) ||
      t.review.some(x=>x.seed!==4 && x.seed!==5)) return false;
  if (t.activity==='retry' && ![0,1,2,3].some(seed=>t.setId===lesson.id+'-r0'+(seed+1) &&
      t.items.every((item,i)=>item.problemId===lesson.problems[i].id && item.seed===seed))) return false;
  if (t.stage==='concept' || t.stage==='example') return !values[1];
  if (['solution','correct'].includes(t.feedback)) return normalizeDecimal(values[1])!==null;
  return true;
}
