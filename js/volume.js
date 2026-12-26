import { volumeDescription } from './volume-svg.js';
import { ratioGrade } from './ratio.js';

export const isVolumeLesson=l=>/^m6-1-06-[abc]$/.test(l.id);
const tasks={
  a:['compare','blocks','volume','cube','convert'],
  b:['face','surfaceNet','surface','cubeArea','wrap'],
  c:['situation','fill','heightV','heightS','twiceV|twiceS']
};
const charts={
  a:['compare','blocks','box','box',null],
  b:['net','net','box','net|box','box'],
  c:[null,'box','box','box','double']
};
const invalid=()=>{throw new Error('직육면체의 문제와 도전 자료를 확인해 주세요.');};
const text=s=>typeof s==='string' && s.trim().length>0;
const line=a=>Array.isArray(a) && a.length===2 && text(a[0]) && typeof a[1]==='string';
const digits=/^[1-9]\d{0,7}$/;
const volume=([w,d,h])=>w*d*h;
const area=([w,d,h])=>2*(w*d+d*h+w*h);
function validAnswer(q) {
  const {op,model:m,answer:{kind,value,unit},options}=q;
  const number=(n,u)=>!options && kind==='natural' && text(value) && digits.test(value) &&
    value===String(n) && unit===u;
  const pick=label=>kind==='choice' && !unit && options?.length===3 &&
    new Set(options.map(o=>o.label)).size===3 &&
    options.every((o,i)=>o.id===['ga','na','da'][i] && text(o.label)) &&
    text(label) && options.find(o=>o.id===value)?.label===label;
  if (op==='convert') {
    if (!Number.isInteger(q.given) || q.given<=0) return false;
    return q.from==='m³'?number(q.given*1000000,'cm³'):
      q.from==='cm³' && number(q.given/1000000,'m³');
  }
  if (op==='situation') return pick(q.fact);
  volumeDescription(q);
  const [w,d,h]=m.dims, v=volume(m.dims), s=area(m.dims), u=m.unit;
  if ((['heightV','heightS'].includes(op))!==(m.hide===2)) return false;
  if (['cube','cubeArea'].includes(op) && (w!==d || w!==h)) return false;
  switch (op) {
    case 'compare': {
      const b=volume(m.second);
      return pick(v===b?'같아요':v>b?'가':'나') && options.map(o=>o.label).join()==='가,나,같아요';
    }
    case 'blocks': return number(v,'개') || number(v,'cm³');
    case 'volume': case 'cube': return number(v,u+'³');
    case 'face': return number(w*d,u+'²');
    case 'surfaceNet': case 'surface': case 'cubeArea': case 'wrap': return number(s,u+'²');
    case 'fill': return u==='cm' && number(v,'개');
    case 'heightV': return q.given===v && number(h,u);
    case 'heightS': return q.given===s && number(h,u);
    case 'twiceV': return number(volume(m.second)/v,'배');
    case 'twiceS': return number(area(m.second)/s,'배');
    default: return false;
  }
}

export function validateVolumes(l) {
  const k=l.id.slice(-1), seen=new Set();
  if (!isVolumeLesson(l) || l.concept.length!==5 || l.examples.length!==2 || l.problems.length!==5) invalid();
  l.concept.forEach((c,i)=>{
    if (c.figure!==k+'-C'+(i+1) || ![c.title,c.text,c.equation,c.prompt].every(text)) invalid();
    volumeDescription(c);
  });
  l.examples.forEach((e,i)=>{
    if (e.figure!==k+'-E'+(i+1) || e.blankStep!==2 || e.steps.length!==4 ||
        ![e.question,e.prompt,e.hint,e.feedback,e.check,...e.steps,...e.choices].every(text) ||
        e.choices.length!==2 || e.choices.filter(x=>x===e.steps[e.blankStep]).length!==1) invalid();
    volumeDescription(e);
  });
  l.problems.forEach((p,i)=>{
    const variants=p.params?.variants;
    if (p.id!==l.id+'-p'+(i+1) || p.generator!=='volume' || !text(p.label) ||
        !Array.isArray(variants) || variants.length!==6) invalid();
    for (const q of [p,...variants]) {
      if (q!==p && ['id','params','generator','label'].some(key=>key in q)) invalid();
      if (!tasks[k][i].split('|').includes(q.op) || !(charts[k][i]||'none').split('|').includes(q.model?.kind||'none') || !validAnswer(q) ||
          !text(q.question) || seen.has(q.question) || q.hints?.length!==1 || !text(q.hints[0]) ||
          !Array.isArray(q.solution) || q.solution.length!==3 || !q.solution.every(line) ||
          !line(q.check) || q.stepKeys?.length!==q.solution.length ||
          !q.stepKeys.every(key=>/^vo[A-Z][a-zA-Z]+$/.test(key))) invalid();
      seen.add(q.question);
    }
  });
}
export function registerVolumes(l,catalog) {
  validateVolumes(l);
  if (catalog.daily.length || catalog.retry.length!==4) invalid();
  catalog.retry.forEach((s,seed)=>{
    if (s.id!==l.id+'-r0'+(seed+1) || !text(s.reviewedBy) || !Array.isArray(s.items) ||
        s.items.length!==5 || !s.items.every((x,i)=>x.seed===seed && x.problemId===l.problems[i].id)) invalid();
  });
  l.challenges=catalog;
  l.reviewSeeds=new Map(l.problems.map(p=>[p.id,[4,5]]));
}

export function volumeVariant(p,seed) {
  if (!Number.isInteger(seed) || seed<0 || seed>5) invalid();
  return {...p,...p.params.variants[seed],type:'generated',seed};
}

export function volumeSolution(p) {
  const {kind,value,unit}=p.answer;
  const answer=kind==='choice'?p.options.find(o=>o.id===value).label:
    value+(['개','배'].includes(unit)?'':' ')+unit;
  return {steps:p.solution,stepKeys:p.stepKeys,answer,check:p.check};
}

// 12 m³를 cm³로 바꾸면 여덟 자리다. 다른 단원의 자리 제한은 그대로 둔다.
export function pressVolume(p,pad,key) {
  if (p.answer.kind!=='natural') return;
  const raw=pad.values[1];
  if (key==='del') pad.values[1]=raw.slice(0,-1);
  else if (!/^\d$/.test(key)) return '숫자만 써 주세요.';
  else if (!raw && key==='0') return '1부터 시작해요.';
  else if (raw.length>=8) return '여덟 자리까지 쓸 수 있어요.';
  else pad.values[1]+=key;
}

export function volumeGrade(p,t) {
  if (p.answer.kind==='choice') return ratioGrade(p,t);
  const {active,mixed,values}=t.pad;
  if (mixed || active!==1 || values.length!==3 || values[0]!=='' || values[2]!=='' ||
      t.optionId!==undefined || !text(values[1]) || !digits.test(values[1]))
    return {valid:false,correct:false,message:'자연수를 입력해 주세요.'};
  return {valid:true,correct:values[1]===p.answer.value};
}

export function volumeSession(l,t) {
  const {active,mixed,values}=t.pad;
  if (active!==1 || mixed || !Array.isArray(values) || values.length!==3 ||
      values[0]!=='' || values[2]!=='' || typeof values[1]!=='string' || t.mode==='daily' ||
      t.review.some(q=>![4,5].includes(q.seed))) return false;
  if (t.activity==='retry' && ![0,1,2,3].some(seed=>t.setId===l.id+'-r0'+(seed+1) &&
      t.items.every((q,i)=>q.problemId===l.problems[i].id && q.seed===seed))) return false;
  if (['concept','example'].includes(t.stage)) return !values[1] && t.optionId===undefined;
  const item=(t.stage==='practice'?t.items:t.review)[t.index];
  const base=item?l.problems.find(p=>p.id===item.problemId):l.problems[t.index];
  if (!base) return false;
  const p=item?volumeVariant(base,item.seed):base;
  if (p.answer.kind==='choice') {
    if (values[1] || (t.optionId!==undefined && !p.options.some(o=>o.id===t.optionId))) return false;
  } else if (t.optionId!==undefined || (values[1] && !digits.test(values[1]))) return false;
  if (!['correct','solution'].includes(t.feedback)) return true;
  const grade=volumeGrade(p,t);
  return grade.valid && grade.correct===(t.feedback==='correct');
}
