import { checkAnswer, reduce } from './fraction.js';
import { decimalGrade, normalizeDecimal } from './decimal.js';
import { press, pressDecimal, pressNatural } from './keypad.js';
import { ratioViews } from './ratio-svg.js';

export const isRatioLesson = l => /^m6-1-04-[abc]$/.test(l.id);
export const paired = p => ['fraction','ratio'].includes(p.answer.kind);
const digits = /^[1-9]\d{0,3}$/;
const invalid = () => { throw new Error('비와 비율의 문제와 도전 자료를 확인해 주세요.'); };
const text = s => typeof s === 'string' && s.trim().length > 0;
const pair = a => Array.isArray(a) && a.length===2 && text(a[0]) && typeof a[1]==='string';
const tasks = {
  a:['diff','times','pair','pair','pair'],
  b:['fraction','decimal','success','mixture','speed'],
  c:['percent','convert','attendance|vote|goal','discount','price']
};

// 목표 달성률은 100%가 넘을 수 있다. 백분율에만 백의 자리를 허용한다.
function scaled(raw,kind) {
  if (kind==='percent' && typeof raw==='string' && /^[1-9]\d{2}(?:\.\d{1,3})?$/.test(raw)) {
    const [a,b='']=raw.split('.');
    return Number(a)*1000 + Number(b.padEnd(3,'0'));
  }
  return normalizeDecimal(raw);
}

// 자료의 답을 정수로 대조한다. 비의 두 양은 각각 원래 수를 유지한다.
function validAnswer({op,nums,options,answer}) {
  const {kind,value,unit} = answer;
  const choice = op==='success' || op==='mixture';
  if (!text(value) || nums.length !== (choice ? 4 : 2) ||
      !nums.every(n=>Number.isSafeInteger(n) && n>0 && n<=100000)) return false;
  const [x,y,u,v]=nums;
  if (choice) return kind==='choice' && !unit && x*v!==u*y && x<y && u<v &&
    Number.isInteger(1000*x/y) && Number.isInteger(1000*u/v) &&
    options?.length===2 && options.every((o,i)=>o.id===['ga','na'][i] && text(o.label)) &&
    value === (x*v>u*y?'ga':'na');
  if (options) return false;
  if (op==='pair') return kind==='ratio' && !unit && x!==y && value===x+':'+y;
  if (op==='fraction') return kind==='fraction' && !unit && Number.isInteger(x*1000/y) && value===reduce(x+'/'+y);
  if (op==='decimal' || op==='convert') {
    return kind==='decimal' && !unit && (op!=='convert' || y===100) && normalizeDecimal(value)*y===x*1000;
  }
  if (['percent','discount','attendance','vote','goal'].includes(op)) {
    const n=scaled(value,kind);
    if (kind!=='percent' || unit!=='%' || !n || n%100!==0) return false;
    return op==='discount' ? n*x===(x-y)*100000 : n*y===x*100000;
  }
  if (kind!=='natural' || !digits.test(value)) return false;
  if (op==='diff') return unit==='개' && x-y===Number(value);
  if (op==='price') return unit==='원' && x*(100-y)===Number(value)*100;
  return unit===(op==='times'?'배':'km') && y*Number(value)===x;
}

export function validateRatios(l) {
  const k=l.id.slice(-1), seen=new Set();
  if (!isRatioLesson(l) || l.concept.length!==5 || l.examples.length!==2 || l.problems.length!==5) invalid();
  l.concept.forEach((c,i)=>{
    if (c.figure!==k+'-C'+(i+1) || ![c.title,c.text,c.equation,c.prompt].every(text)) invalid();
    ratioViews(c);
  });
  l.examples.forEach((e,i)=>{
    if (e.figure!==k+'-E'+(i+1) || e.blankStep!==2 || e.steps.length!==4 ||
        ![e.question,e.prompt,e.hint,e.feedback,e.check,...e.steps,...e.choices].every(text) ||
        e.choices.length!==2 || e.choices.filter(x=>x===e.steps[e.blankStep]).length!==1) invalid();
    ratioViews(e);
  });
  l.problems.forEach((p,i)=>{
    const variants=p.params?.variants;
    if (p.id!==l.id+'-p'+(i+1) || p.generator!=='ratio' || !text(p.label) ||
        !Array.isArray(variants) || variants.length!==6) invalid();
    for (const q of [p,...variants]) {
      if (q!==p && ['id','params','generator','label'].some(key=>key in q)) invalid();
      if (!tasks[k][i].split('|').includes(q.op) || !validAnswer(q) ||
          !text(q.question) || seen.has(q.question) || q.hints?.length!==1 || !text(q.hints[0]) ||
          !Array.isArray(q.solution) || q.solution.length<3 || q.solution.length>5 ||
          !q.solution.every(pair) || !pair(q.check) || q.stepKeys?.length!==q.solution.length ||
          !q.stepKeys.every(key=>/^rt[A-Z][a-zA-Z]+$/.test(key))) invalid();
      seen.add(q.question);
    }
  });
}
export function registerRatios(l,catalog) {
  validateRatios(l);
  if (catalog.daily.length || catalog.retry.length!==4) invalid();
  catalog.retry.forEach((s,seed)=>{
    if (s.id!==l.id+'-r0'+(seed+1) || !text(s.reviewedBy) || !Array.isArray(s.items) ||
        s.items.length!==5 || !s.items.every((x,i)=>x.seed===seed && x.problemId===l.problems[i].id)) invalid();
  });
  l.challenges=catalog;
  l.reviewSeeds=new Map(l.problems.map(p=>[p.id,[4,5]]));
}
export function ratioVariant(p,seed) {
  if (!Number.isInteger(seed) || seed<0 || seed>5) invalid();
  return {...p,...p.params.variants[seed],type:'generated',seed};
}

export function ratioSolution(p) {
  const {kind,value,unit}=p.answer;
  const answer = kind==='choice' ? p.options.find(o=>o.id===value).label :
    kind==='ratio' ? value.replace(':',' : ') : value+(unit==='km'?' ':'')+unit;
  return {steps:p.solution,stepKeys:p.stepKeys,answer,check:p.check};
}

export function pressRatio(p,pad,key) {
  const kind=p.answer.kind;
  if (kind==='choice') return;
  if (kind==='percent' && /^\d$/.test(key) && /^[1-9]\d+$/.test(pad.values[1])) {
    if (pad.values[1].length>=3) return '점 앞은 세 자리까지 써요.';
    pad.values[1]+=key;
    return;
  }
  if (kind==='decimal' || kind==='percent') return pressDecimal(pad,key);
  if (kind==='natural') {
    if (p.op!=='price') return pressNatural(pad,key);
    if (key==='0' && !pad.values[1]) return '1부터 시작해요.';
  } else if (key==='next') return press(pad,key);
  if (/^\d$/.test(key)) {
    const s=pad.values[pad.active];
    if (s.length>=4) return '네 자리까지 쓸 수 있어요.';
    if (kind==='ratio' && !s && key==='0') return '비의 두 칸에는 자연수를 써요.';
  } else if (key!=='del') return '숫자만 써 주세요.';
  press(pad,key);
}

const warn = message => ({valid:false,correct:false,message});
export function ratioGrade(p,t) {
  const {kind,value}=p.answer, pad=t.pad, [w,a,b]=pad.values;
  if (w || pad.mixed || typeof a!=='string' || typeof b!=='string' ||
      (paired(p) ? ![1,2].includes(pad.active) : pad.active!==1 || b)) return warn('답칸을 확인해요.');
  if (kind==='choice') {
    if (a || !p.options.some(o=>o.id===t.optionId)) return warn('보기를 하나 골라 주세요.');
    return {valid:true,correct:t.optionId===value};
  }
  if (t.optionId!==undefined) return warn('답칸을 확인해요.');
  if (kind==='decimal') return decimalGrade(p,t);
  if (kind==='percent') {
    const n=scaled(a,kind);
    if (n===null) return warn(a.endsWith('.')?'점 뒤에 숫자를 써 주세요.':'백분율의 숫자를 확인해요.');
    const correct=n===scaled(value,kind);
    const message=correct && /\.\d*0$/.test(a) ? '맞았어요! 끝의 0은 빼도 같아요.' : '';
    return {valid:true,correct,message};
  }
  if (kind==='natural') return digits.test(a) ?
    {valid:true,correct:a===value} : warn('자연수를 입력해 주세요.');
  if (!a || !b) {
    pad.active=!a?1:2;
    return warn(kind==='ratio'?'앞칸과 뒤칸을 모두 채워요.':'분자와 분모를 모두 채워 주세요.');
  }
  if (kind==='ratio') return digits.test(a) && digits.test(b) ?
    {valid:true,correct:a+':'+b===value} : warn('두 칸 모두 자연수로 써요.');
  if (![a,b].every(x=>/^\d{1,4}$/.test(x))) return warn('분자와 분모를 확인해요.');
  const result=checkAnswer(a+'/'+b,p);
  if (!result.valid) {pad.active=2;pad.values[2]='';}
  return result;
}

// 재도전 목록을 일시적으로 못 불러와도 고정 번호와 편집 중인 답을 보존한다.
export function ratioSession(l,t) {
  const {mixed,active,values}=t.pad;
  if (mixed || !Array.isArray(values) || values.length!==3 || values[0]!=='' ||
      !values.every(s=>typeof s==='string') || t.mode==='daily' ||
      t.review.some(q=>![4,5].includes(q.seed))) return false;
  if (t.activity==='retry' && ![0,1,2,3].some(seed=>t.setId===l.id+'-r0'+(seed+1) &&
      t.items.every((q,i)=>q.problemId===l.problems[i].id && q.seed===seed))) return false;
  const [,a,b]=values;
  if (['concept','example'].includes(t.stage)) return active===1 && !a && !b && t.optionId===undefined;
  const item=(t.stage==='practice'?t.items:t.review)[t.index];
  const base=item ? l.problems.find(p=>p.id===item.problemId) : l.problems[t.index];
  if (!base) return false;
  const p=item?ratioVariant(base,item.seed):base;
  const {kind}=p.answer;
  if (kind!=='choice' && t.optionId!==undefined) return false;
  if (paired(p)) {
    const rx=kind==='ratio'?/^(?:[1-9]\d{0,3})?$/:/^\d{0,4}$/;
    if (![1,2].includes(active) || !rx.test(a) || !rx.test(b)) return false;
  } else {
    if (active!==1 || b) return false;
    if (kind==='choice') {
      if (a || (t.optionId!==undefined && !p.options.some(o=>o.id===t.optionId))) return false;
    } else if (kind==='natural') {
      if (a && !digits.test(a)) return false;
    } else if (a) {
      const editing=kind==='percent'? /^(0|[1-9]\d{0,2})\.$/ : /^(0|[1-9]\d?)\.$/;
      if (a.startsWith('.') || (scaled(a,kind)===null && !editing.test(a))) return false;
    }
  }
  if (!['correct','solution'].includes(t.feedback)) return true;
  const result=ratioGrade(p,{...t,pad:{...t.pad,values:[...values]}});
  return result.valid && result.correct===(t.feedback==='correct');
}
