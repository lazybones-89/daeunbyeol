import { propModel } from './prop-svg.js';
import { ratioGrade, pressRatio } from './ratio.js';
import { ratioField, ratioPad, decimalPad } from './keypad.js';
import { escape } from './ui.js';

export const isPropLesson=l=>/^m6-2-04-[abc]$/.test(l.id);
const text=s=>typeof s==='string' && !!s.trim();
const pair=a=>Array.isArray(a) && a.length===2 && a.every(text);
const invalid=()=>{throw new Error('비례식과 비례배분 자료를 확인해 주세요.');};
const tasks={
  a:['multiply','divide','reduce','decimal','fraction'],
  b:['judge','missing','missing','missing','missing'],
  c:['share','share','share','share','share']
};
const two=p=>['share','ratio'].includes(p.answer.kind);
const unitFor=i=>['장','개','원','mL','g'][i];

function validItem(item,k,seen,i=null) {
  const {kind,value}=propModel(item);
  const {op,terms,total,labels,answer,question,options}=item;
  const signature=[op,...terms,total,labels].join('|');
  if (!tasks[k].includes(op) || seen.has(signature)) return false;
  seen.add(signature);
  if (i===null) return !answer;
  if (op!==tasks[k][i] || answer.kind!==kind || answer.value!==value ||
      answer.unit!==(k==='c'?unitFor(i):'') || !text(question)) return false;
  if (kind==='choice') {
    if (options?.length!==2 || !options.every((o,i)=>o.id==='opt'+(i+1) &&
        o.label===['맞아요','맞지 않아요'][i])) return false;
  } else if (options) return false;
  const ratio=terms.slice(0,2).join(' : ');
  if (k==='a') return question.startsWith(ratio) &&
    (i<2 ? question.includes('각각 '+item.factor) : question.includes('간단한 자연수의 비'));
  if (k==='b') return terms.indexOf('□')===i-1 && question.startsWith(ratio+' = '+terms.slice(2).join(' : '));
  return question.includes(ratio) && question.includes(String(total)) && question.includes(answer.unit) &&
    labels.every(label=>question.includes(label)) && question.indexOf(labels[0])<question.indexOf(labels[1]);
}

export function validateProp(l) {
  const k=l.id.slice(-1),seen=new Set(),questions=new Set();
  if (!isPropLesson(l) || l.concept.length!==5 || l.examples.length!==2 || l.problems.length!==5) invalid();
  l.concept.forEach((c,i)=>{
    if (c.figure!==k+'-C'+(i+1) || ![c.title,c.text,c.equation,c.prompt].every(text) ||
        !validItem(c,k,seen)) invalid();
  });
  l.examples.forEach((e,i)=>{
    if (e.figure!==k+'-E'+(i+1) || e.blankStep!==2 || e.steps.length!==4 || e.word!==true ||
        ![e.question,e.prompt,e.hint,e.feedback,e.check,...e.steps].every(text) || !pair(e.choices) ||
        e.choices.filter(s=>s===e.steps[e.blankStep]).length!==1 || !validItem(e,k,seen)) invalid();
  });
  l.problems.forEach((p,i)=>{
    const variants=p.params?.variants;
    if (p.id!==l.id+'-p'+(i+1) || p.generator!=='prop' || p.type!=='practice' || !text(p.label) ||
        p.params?.word!==true || !Array.isArray(variants) || variants.length!==6) invalid();
    for (const q of [p,...variants]) {
      if (q!==p && ['id','params','generator','label','type'].some(key=>key in q)) invalid();
      if (!validItem(q,k,seen,i) || questions.has(q.question) || q.hints?.length!==1 ||
          !text(q.hints[0]) || /[\d=・{}]/.test(q.hints[0]) || !Array.isArray(q.solution) ||
          q.solution.length!==3 || !q.solution.every(pair) || !pair(q.check) ||
          !Array.isArray(q.stepKeys) || q.stepKeys.length!==q.solution.length ||
          !q.stepKeys.every(key=>/^pp[A-Z][a-zA-Z]+$/.test(key))) invalid();
      questions.add(q.question);
    }
  });
}

export function registerProp(l,catalog) {
  validateProp(l);
  if (!Array.isArray(catalog.daily) || catalog.daily.length || catalog.retry.length!==4) invalid();
  catalog.retry.forEach((s,seed)=>{
    if (s.id!==l.id+'-r0'+(seed+1) || !text(s.reviewedBy) || !Array.isArray(s.items) ||
        s.items.length!==5 || !s.items.every((x,i)=>x.seed===seed && x.problemId===l.problems[i].id)) invalid();
  });
  l.challenges=catalog;
  l.reviewSeeds=new Map(l.problems.map(p=>[p.id,[4,5]]));
}
export function propVariant(p,seed) {
  if (!Number.isInteger(seed) || seed<0 || seed>5) invalid();
  return {...p,...p.params.variants[seed],type:'generated',seed};
}
export function propSolution(p) {
  const {kind,value,unit}=p.answer;
  let answer=value;
  if (kind==='choice') answer=p.options.find(o=>o.id===value).label;
  if (kind==='ratio') answer=value.replace(':',' : ');
  if (kind==='share') {
    const suffix=['g','mL'].includes(unit)?' '+unit:unit;
    answer=value.split(':').map((v,i)=>p.labels[i]+' '+v+suffix).join(', ');
  }
  return {steps:p.solution,stepKeys:p.stepKeys,answer,check:p.check};
}
export function propField(p,t) {
  if (p.answer.kind!=='share') return ratioField(p,t);
  const unit=escape(p.answer.unit);
  const cells=p.labels.map((s,i)=>{
    const label=escape(s),v=escape(t.pad.values[i+1]);
    return `<button type="button" class="ratio-cell" data-field="${i+1}" aria-pressed="${t.pad.active===i+1}"
      aria-label="${label} ${v || '빈칸'} ${unit}"><small>${label}</small><b>${v}</b><span>${unit}</span></button>`;
  });
  return '<div class="ratio-entry" role="group" tabindex="0" aria-label="두 몫 입력">'+cells.join('')+'</div>';
}
export function propPad(p,t) {
  return p.answer.kind==='share'?'<div class="ratio-pad">'+decimalPad('pair')+'</div>':ratioPad(p,t);
}

// A share, like a ratio, is an ordered pair of positive integers. Exact
// comparison rejects reversed shares and unreduced forms of a simple ratio.
const asRatio=p=>p.answer.kind==='share'?{answer:{...p.answer,kind:'ratio'}}:p;
export function pressProp(p,pad,key) {
  if (p.answer.kind==='share' && key==='0' && !pad.values[pad.active]) return '1부터 시작해요.';
  return pressRatio(asRatio(p),pad,key);
}
export function propGrade(p,t) {
  const {values}=t.pad;
  if (!Array.isArray(values) || values.length!==3 || values[0]!=='' ||
      (p.answer.kind==='natural' && !/^[1-9]\d?$/.test(values[1]))) {
    return {valid:false,correct:false,message:'답칸에 자연수를 써 주세요.'};
  }
  return ratioGrade(asRatio(p),t);
}

export function propSession(l,t) {
  const {mixed,active,values}=t.pad;
  if (mixed || !Array.isArray(values) || values.length!==3 || values[0]!=='' ||
      !values.every(s=>typeof s==='string') || t.mode==='daily' ||
      t.review.some(q=>![4,5].includes(q.seed))) return false;
  if (t.activity==='retry' && ![0,1,2,3].some(seed=>t.setId===l.id+'-r0'+(seed+1) &&
      t.items.every((q,i)=>q.problemId===l.problems[i].id && q.seed===seed))) return false;
  const [,a,b]=values;
  if (['concept','example'].includes(t.stage)) return active===1 && !a && !b && t.optionId===undefined;
  const item=(t.stage==='practice'?t.items:t.review)[t.index];
  const base=item?l.problems.find(p=>p.id===item.problemId):l.problems[t.index];
  if (!base) return false;
  const p=item?propVariant(base,item.seed):base;
  if (p.answer.kind!=='choice' && t.optionId!==undefined) return false;
  if (two(p)) {
    if (![1,2].includes(active) || ![a,b].every(s=>/^(?:[1-9]\d{0,3})?$/.test(s))) return false;
  } else {
    if (active!==1 || b) return false;
    if (p.answer.kind==='choice') {
      if (a || (t.optionId!==undefined && !p.options.some(o=>o.id===t.optionId))) return false;
    } else if (a && !/^[1-9]\d?$/.test(a)) return false;
  }
  if (!['correct','solution'].includes(t.feedback)) return true;
  const result=propGrade(p,{...t,pad:{...t.pad,values:[...values]}});
  return result.valid && result.correct===(t.feedback==='correct');
}
