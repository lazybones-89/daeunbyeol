import { checkAnswer, gcd, reduce } from './fraction.js';
import { fracdivDescription } from './fracdiv-svg.js';

export const isFracdivLesson=l=>/^m6-2-01-[abc]$/.test(l.id);
const tasks={
  a:['group','part','over','align','compare'],
  b:['unit','natural','product','cancel','reduce'],
  c:['mixed','both','small','count','rate']
};
const invalid=()=>{throw new Error('2학기 분수의 나눗셈 자료를 확인해 주세요.');};
const text=s=>typeof s==='string' && s.trim().length>0;
const line=a=>Array.isArray(a) && a.length===2 && text(a[0]) && typeof a[1]==='string';

function operand(s) {
  if (typeof s!=='string' || !/^(?:[1-9]\d?|(?:[1-9] )?[1-9]\d?\/[1-9]\d?)$/.test(s)) invalid();
  const [n,d=1]=reduce(s).split('/').map(Number);
  return [n,d];
}
function validAnswer(q,k,seen) {
  const {op,left,right,model,answer:{kind,value,unit}}=q;
  const [a,b]=operand(left),[c,d]=operand(right);
  const signature=reduce(left)+' ÷ '+reduce(right);
  if (seen.has(signature) || d===1 || b*d/gcd(b,d)>60) return false;
  seen.add(signature);
  if (k==='a') {
    if (model?.left!==left || model?.right!==right) return false;
    fracdivDescription(q);
  } else if (model) return false;
  if (kind!=='fraction' || value!==reduce(a*d+'/'+(b*c)) || operand(value)[1]>60) return false;
  if (op==='count') return !value.includes('/') && ['도막','병','곳','개'].includes(unit);
  if (op==='rate') return ['km','m²','m','L'].includes(unit);
  return unit==='' && q.question===left+' ÷ '+right;
}

export function validateFracdiv(l) {
  const k=l.id.slice(-1), seen=new Set();
  if (!isFracdivLesson(l) || l.concept.length!==5 || l.examples.length!==2 || l.problems.length!==5) invalid();
  l.concept.forEach((c,i)=>{
    if (c.figure!==k+'-C'+(i+1) || ![c.title,c.text,c.equation,c.prompt].every(text)) invalid();
    fracdivDescription(c);
  });
  l.examples.forEach((e,i)=>{
    if (e.figure!==k+'-E'+(i+1) || e.blankStep!==2 || e.steps.length!==4 ||
        ![e.question,e.prompt,e.hint,e.feedback,e.check,...e.steps,...e.choices].every(text) ||
        e.choices.length!==2 || e.choices.filter(x=>x===e.steps[e.blankStep]).length!==1) invalid();
    fracdivDescription(e);
  });
  l.problems.forEach((p,i)=>{
    const variants=p.params?.variants;
    if (p.id!==l.id+'-p'+(i+1) || p.generator!=='fracdiv' || !text(p.label) || p.accept?.requireSimplest!==false || p.params.word!==(k==='c' && i>=3) ||
        !Array.isArray(variants) || variants.length!==6) invalid();
    for (const q of [p,...variants]) {
      if (q!==p && ['id','params','generator','label','accept'].some(key=>key in q)) invalid();
      if (q.op!==tasks[k][i] || !validAnswer(q,k,seen) ||
          !text(q.question) || q.hints?.length!==1 || !text(q.hints[0]) ||
          !Array.isArray(q.solution) || q.solution.length!==3 || !q.solution.every(line) ||
          !line(q.check) || q.stepKeys?.length!==q.solution.length ||
          !q.stepKeys.every(key=>/^fd[A-Z][a-zA-Z]+$/.test(key))) invalid();
    }
  });
}
export function registerFracdiv(l,catalog) {
  validateFracdiv(l);
  if (catalog.daily.length || catalog.retry.length!==4) invalid();
  catalog.retry.forEach((s,seed)=>{
    if (s.id!==l.id+'-r0'+(seed+1) || !text(s.reviewedBy) || !Array.isArray(s.items) ||
        s.items.length!==5 || !s.items.every((x,i)=>x.seed===seed && x.problemId===l.problems[i].id)) invalid();
  });
  l.challenges=catalog;
  l.reviewSeeds=new Map(l.problems.map(p=>[p.id,[4,5]]));
}

export function fracdivVariant(p,seed) {
  if (!Number.isInteger(seed) || seed<0 || seed>5) invalid();
  return {...p,...p.params.variants[seed],type:'generated',seed};
}

export function fracdivSolution(p) {
  const {value,unit}=p.answer;
  const space=['m','km','L','m²'].includes(unit)?' ':'';
  return {steps:p.solution,stepKeys:p.stepKeys,answer:value+space+unit,check:p.check};
}

// A plain numerator is a complete input only for whole-number problems.
// Keep the existing fraction parser, zero check and reduction messages.
export function fracdivGrade(p,t) {
  const {mixed,values}=t.pad, [w,n,d]=values;
  if (mixed && !w) {
    t.pad.active=0;
    return {valid:false,correct:false,message:'대분수의 자연수 칸을 채워 주세요.'};
  }
  if (!n || (mixed && !d)) {
    t.pad.active=n?2:1;
    return {valid:false,correct:false,message:'분자와 분모를 모두 채워 주세요.'};
  }
  const single=!mixed && n && !d && !p.answer.value.includes('/');
  const result=checkAnswer(single?n:(mixed?w+' ':'')+n+'/'+d,p);
  if (!result.valid) {
    t.pad.active=n?2:1;
    if (d && Number(d)===0) values[2]='';
  }
  return result;
}

export function fracdivSession(l,t) {
  const {mixed,active,values}=t.pad;
  if (t.optionId!==undefined || !Array.isArray(values) || values.length!==3 ||
      !values.every(s=>typeof s==='string' && /^\d{0,4}$/.test(s)) ||
      (!mixed && (values[0] || active===0)) || t.mode==='daily' ||
      t.review.some(q=>![4,5].includes(q.seed))) return false;
  if (t.activity==='retry' && ![0,1,2,3].some(seed=>t.setId===l.id+'-r0'+(seed+1) &&
      t.items.every((q,i)=>q.problemId===l.problems[i].id && q.seed===seed))) return false;
  if (['concept','example'].includes(t.stage)) return !mixed && active===1 && !values.some(Boolean);
  const item=(t.stage==='practice'?t.items:t.review)[t.index];
  const base=item?l.problems.find(p=>p.id===item.problemId):l.problems[t.index];
  if (!base) return false;
  if (!['correct','solution'].includes(t.feedback)) return true;
  const p=item?fracdivVariant(base,item.seed):base;
  const result=fracdivGrade(p,{pad:{...t.pad,values:[...values]}});
  return result.valid && result.correct===(t.feedback==='correct');
}
