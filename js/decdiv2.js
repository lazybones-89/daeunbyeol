import { decimalGrade, normalizeDecimal } from './decimal.js';
import { decimalField, decimalPad, pressDecimal, pressNatural } from './keypad.js';
import { escape } from './ui.js';
import { decdiv2Description } from './decdiv2-svg.js';

export const isDecdiv2Lesson=l=>/^m6-2-03-[abc]$/.test(l.id);
const text=s=>typeof s==='string' && !!s.trim();
const line=a=>Array.isArray(a) && a.length===2 && a.every(text);
const invalid=()=>{throw new Error('2학기 소수의 나눗셈 자료를 확인해 주세요.');};
const input=/^(?:0|[1-9]\d?)(?:\.\d{0,3})?$/;
const units=[['병','L'],['도막','m'],['명','kg'],['컵','L'],['개','m']];

// Both operands use the same integer scale. For rounding, compare twice
// the discarded part with the divisor, without converting to a float.
function validNumbers(p,k,i,seen) {
  const {dividend:left,divisor:right,op,places}=p;
  const a=normalizeDecimal(left), b=normalizeDecimal(right);
  const natural=k==='b';
  if (!a || !b || a%10 || b%10 || b%1000===0 ||
      natural!==!left.includes('.') || [left,right].some(s=>s.startsWith('.') || /\.\d{3}/.test(s))) return false;
  const [x,y]=[BigInt(a),BigInt(b)], pair=x+'÷'+y;
  if (seen.has(pair)) return false;
  seen.add(pair);
  if (k==='c' ? op!=='remain' : natural ? !['exact','round'].includes(op) : op!=='exact') return false;
  if (op==='round' ? ![1,2].includes(places) : places!==0) return false;
  decdiv2Description(p,true);
  if (op==='exact' && x*1000n%y || op==='remain' && (x<y || x%y===0n)) return false;
  if (i===null) return true;
  const {kind,value,unit,remainder,countUnit}=p.answer;
  const canonical=s=>text(s) && !!normalizeDecimal(s) && !s.startsWith('.') && !/\.\d*0$/.test(s);
  if (!canonical(value) || !p.question.includes(left) || !p.question.includes(right)) return false;
  const result=BigInt(normalizeDecimal(value));
  if (op==='remain') {
    return kind==='remainder' && units[i][0]===countUnit && units[i][1]===unit &&
      /^[1-9]\d?$/.test(value) && BigInt(value)===x/y && canonical(remainder) &&
      remainder.includes('.') && BigInt(normalizeDecimal(remainder))===x%y;
  }
  if (kind!=='decimal' || unit!=='' || p.question.split('의')[0]!==left+' ÷ '+right) return false;
  if (op==='exact') return result*y===x*1000n;
  const scale=10n**BigInt(places);
  return p.question.includes('소수 '+(places===1?'첫째':'둘째')+' 자리까지') &&
    value.split('.')[1]?.length===places && x*scale%y!==0n &&
    result*scale===((2n*x*scale+y)/(2n*y))*1000n;
}

export function validateDecdiv2(l) {
  const k=l.id.slice(-1), seen=new Set();
  if (!isDecdiv2Lesson(l) || l.concept.length!==5 || l.examples.length!==2 || l.problems.length!==5) invalid();
  l.concept.forEach((c,i)=>{
    if (c.figure!==k+'-C'+(i+1) || ![c.title,c.text,c.equation,c.prompt].every(text) ||
        !validNumbers(c,k,null,seen)) invalid();
  });
  l.examples.forEach((e,i)=>{
    if (e.figure!==k+'-E'+(i+1) || e.blankStep!==2 || e.steps.length!==4 ||
        ![e.question,e.prompt,e.hint,e.feedback,e.check,...e.steps,...e.choices].every(text) ||
        e.choices.length!==2 || e.choices.filter(x=>x===e.steps[e.blankStep]).length!==1 ||
        !validNumbers(e,k,null,seen)) invalid();
  });
  l.problems.forEach((p,i)=>{
    const variants=p.params?.variants;
    if (p.id!==l.id+'-p'+(i+1) || p.generator!=='decdiv2' || !text(p.label) ||
        !Array.isArray(variants) || variants.length!==6 || p.params.word!==(k==='c')) invalid();
    for (const q of [p,...variants]) {
      if (q!==p && ['id','params','generator','label','type'].some(key=>key in q)) invalid();
      if (q.places!==(k==='b' && i>=3?i-2:0) || !text(q.question) || !validNumbers(q,k,i,seen) ||
          q.hints?.length!==1 || !text(q.hints[0]) || !Array.isArray(q.solution) ||
          q.solution.length!==3 || !q.solution.every(line) || !line(q.check) ||
          !Array.isArray(q.stepKeys) || q.stepKeys.length!==q.solution.length ||
          !q.stepKeys.every(key=>/^ds[A-Z][a-zA-Z]+$/.test(key))) invalid();
    }
  });
}
export function registerDecdiv2(l,catalog) {
  validateDecdiv2(l);
  if (catalog.daily.length || catalog.retry.length!==4) invalid();
  catalog.retry.forEach((s,seed)=>{
    if (s.id!==l.id+'-r0'+(seed+1) || !text(s.reviewedBy) || !Array.isArray(s.items) ||
        s.items.length!==5 || !s.items.every((x,i)=>x.seed===seed && x.problemId===l.problems[i].id)) invalid();
  });
  l.challenges=catalog;
  l.reviewSeeds=new Map(l.problems.map(p=>[p.id,[4,5]]));
}
export function decdiv2Variant(p,seed) {
  if (!Number.isInteger(seed) || seed<0 || seed>5) invalid();
  return {...p,...p.params.variants[seed],type:'generated',seed};
}
export function decdiv2Solution(p) {
  const {value,kind,unit,countUnit,remainder}=p.answer;
  const answer=kind==='remainder'?value+countUnit+', '+remainder+' '+unit:value;
  return {steps:p.solution,stepKeys:p.stepKeys,answer,check:p.check};
}
export function pressDecdiv2(p,pad,key) {
  if (p.answer.kind!=='remainder') return pressDecimal(pad,key);
  if (key==='next') {
    pad.active=pad.active===1?2:1;
    return;
  }
  if (pad.active===1) {
    if (key==='.') return '개수는 자연수로 써요. 남은 양은 다음 칸에 써요.';
    return pressNatural(pad,key);
  }
  const second={values:['',pad.values[2],'']};
  const warning=pressDecimal(second,key);
  pad.values[2]=second.values[1];
  return warning;
}
export function decdiv2Grade(p,t) {
  if (p.answer.kind!=='remainder') return decimalGrade(p,t);
  const [,count,rest]=t.pad.values;
  if (!/^[1-9]\d?$/.test(count)) {
    t.pad.active=1;
    return {valid:false,correct:false,message:'앞 칸에 개수를 자연수로 써 주세요.'};
  }
  const result=decimalGrade({answer:{value:p.answer.remainder}},
    {attempt:t.attempt,pad:{values:['',rest,'']}});
  if (!result.valid) {
    t.pad.active=2;
    if (!rest) result.message='뒤 칸에 남은 양을 써 주세요.';
    return result;
  }
  return count===p.answer.value?result:{valid:true,correct:false,message:''};
}
export function decdiv2Field(p,t) {
  if (p.answer.kind!=='remainder') return decimalField(p,t);
  const field=(i,label,unit)=>{
    const val=t.pad.values[i], name=escape(unit);
    return '<button type="button" class="ratio-cell" data-field="'+i+'" aria-pressed="'+(t.pad.active===i)+
      '" aria-label="'+label+' '+(escape(val)||'빈칸')+' '+name+'"><small>'+label+'</small><b>'+escape(val)+
      '</b><span>'+name+'</span></button>';
  };
  return '<div class="ratio-entry" role="group" tabindex="-1" aria-label="개수와 남은 양">'+
    field(1,'개수',p.answer.countUnit)+field(2,'남은 양',p.answer.unit)+'</div>';
}
export function decdiv2Pad(p) {
  if (p.answer.kind!=='remainder') return decimalPad();
  return decimalPad('pair').replace('</section>',
    '<button type="button" data-key="." aria-label="소수점">.</button></section>');
}
export function decdiv2Session(l,t) {
  const {mixed,active,values}=t.pad;
  if (mixed || t.optionId!==undefined || !Array.isArray(values) || values.length!==3 ||
      values[0]!=='' || !values.every(s=>typeof s==='string') || t.mode==='daily' ||
      t.review.some(q=>![4,5].includes(q.seed))) return false;
  if (t.activity==='retry' && ![0,1,2,3].some(seed=>t.setId===l.id+'-r0'+(seed+1) &&
      t.items.every((q,i)=>q.problemId===l.problems[i].id && q.seed===seed))) return false;
  const [,count,rest]=values;
  if (['concept','example'].includes(t.stage)) return active===1 && !count && !rest;
  const item=(t.stage==='practice'?t.items:t.review)[t.index];
  const base=item?l.problems.find(p=>p.id===item.problemId):l.problems[t.index];
  if (!base) return false;
  const p=item?decdiv2Variant(base,item.seed):base;
  if (p.answer.kind==='remainder') {
    if (![1,2].includes(active) || !/^(?:[1-9]\d?)?$/.test(count) || rest && !input.test(rest)) return false;
  } else if (active!==1 || rest || count && !input.test(count)) return false;
  if (!['correct','solution'].includes(t.feedback)) return true;
  const result=decdiv2Grade(p,{...t,pad:{...t.pad,values:[...values]}});
  return result.valid && result.correct===(t.feedback==='correct');
}
