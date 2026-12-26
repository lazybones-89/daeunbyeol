import { ratioGrade, ratioSession } from './ratio.js';
export { ratioVariant as cylinderVariant, pressRatio as pressCylinder } from './ratio.js';

export const isCylinderLesson=l=>/^m6-2-06-[abc]$/.test(l.id);
const invalid=()=>{throw new Error('원기둥, 원뿔, 구의 수업 자료를 확인해 주세요.');};
const text=s=>typeof s==='string' && s.trim().length>0;
const pair=xs=>Array.isArray(xs) && xs.length===2 && text(xs[0]) && typeof xs[1]==='string';
const len=n=>Number.isInteger(n) && n>=1 && n<100;
const ops={a:['part','diameterWidth','radiusWidth','height','validNet'],
  b:['part','sphere','view','cut','judge'],c:['turn','turnSize','identify','object','count']};
const solids={
  cyl:{baseCount:2,tipCount:0,curve:true,front:'box',top:'disk',roll:'straight'},
  cone:{baseCount:1,tipCount:1,curve:true,front:'tri',top:'disk',roll:'arc',equalSlant:false},
  ball:{baseCount:0,tipCount:0,curve:true,front:'disk',top:'disk',roll:'free',equalRadius:true}
};
const items={'통조림 통':'cyl','탁구공':'ball','고깔모자':'cone','둥근 양초':'cyl','유리구슬':'ball','뾰족한 아이스크림 콘':'cone','둥근 과자 통':'cyl'};
const rotations={box:'cyl',rt:'cone',half:'ball'};
function net(q,pi) {
  const {d,h,op,question,edge,same}=q;
  if (!len(d)||!len(h)||![pi,3.1,3].includes(q.pi)) invalid();
  const w=d*({3:300,3.1:310,3.14:314})[q.pi]/100;
  if (op==='netGuide') {
    if(q.focus==='width' && !q.text.includes('(원주율: '+q.pi+')')) invalid();
  } else if (op!=='height') {
    if (!question.includes('(원주율: '+q.pi+')') || !question.includes(
        (op==='radiusWidth'?'반지름이 '+d/2:'지름이 '+d)+' cm')) invalid();
    if (op==='validNet' && (typeof same!=='boolean'||!(edge>0 && edge<100))) invalid();
  }
  return w;
}

function verify(q,pi) {
  const {op,solid,mark,flat,axis,answer:a,options:opts}=q;
  function pick(t,fig=false) {
    const k=fig?'shape':'label';
    return a.kind==='choice' && a.unit==='' && [2,3].includes(opts?.length) &&
      opts.every((o,i)=>o.id==='opt'+(i+1) && text(o.label) && (!fig || o.label==='가나다'[i] && text(o.shape))) &&
      opts.some(o=>o.id===a.value && o[k]===t) && new Set(opts.map(o=>o[k])).size===opts.length;
  }
  const truth=ok=>pick(ok?'맞아요':'아니요');
  const number=(x,u='cm')=>!opts && x>0 && x<100 && a.value===String(x) && a.unit===u &&
    a.kind===(Number.isInteger(x)?'natural':'decimal');
  switch(op){
    case 'part':
      return ['cyl','net','ball','cone'].includes(solid) &&
        pick(({upper:'밑면',lower:'밑면',side:'옆면',height:'높이',tip:'꼭짓점',slant:'모선',center:'중심',radius:'반지름'})[mark]);
    case 'diameterWidth': case 'radiusWidth': return number(net(q,pi));
    case 'height': net(q,pi); return typeof q.back==='boolean' && number(q.h);
    case 'validNet': return truth(q.edge===net(q,pi) && !q.same);
    case 'sphere': return len(q.n) && number(({radius:q.n*2,diameter:q.n/2,equal:q.n})[q.given]);
    case 'view': return ['top','front','side'].includes(q.dir) &&
      pick(solids[solid][q.dir==='top'?'top':'front'],true);
    case 'cut': return ({cyl:['upright','flat'],cone:['upright','flat'],ball:['center','nearTop','nearBottom']})[solid].includes(q.cut)
      && pick(q.cut==='upright'?solids[solid].front:'disk',true);
    case 'judge': return q.fact in solids[solid] && truth(solids[solid][q.fact]===q.claim);
    case 'turn': return ['left','right','bottom'].includes(axis) && pick(rotations[flat],true);
    case 'turnSize': return len(q.n) && ['left','right'].includes(axis) && flat in rotations &&
      number(({height:q.n,radius:flat==='half'?q.n/2:q.n,diameter:q.n*2})[q.ask]);
    case 'object': return pick(items[q.item],true);
    case 'identify': {
      const match=Object.keys(solids).filter(k=>Object.entries(q.test).every(([p,v])=>solids[k][p]===v));
      return match.length===1 && pick(match[0],true);
    }
    case 'count': return q.counts.length===3 && q.counts.every(len) && number(2*q.counts[0]+q.counts[1],'개');
  }
}
export function validateCylinder(l,pi=3.14) {
  if (!isCylinderLesson(l)||pi!==3.14||l.concept.length!==5||l.examples.length!==2||l.problems.length!==5) invalid();
  const k=l.id.at(-1),seen=new Set();
  l.concept.forEach((q,i)=>{
    if (q.figure!==k+'-C'+(i+1)||![q.title,q.text,q.equation,q.prompt].every(text)) invalid();
    if(q.op==='netGuide') net(q,pi);
  });
  l.examples.forEach((q,i)=>{
    if(q.figure!==k+'-E'+(i+1)||q.word!==true||q.steps.length!==4||q.blankStep!==2||
      ![q.question,q.hint,q.prompt,q.feedback,q.check,...q.steps,...q.choices].every(text)||
      q.choices.length!==2||q.choices.filter(v=>v===q.steps[2]).length!==1) invalid();
    if(k==='a') net(q,pi);
  });
  l.problems.forEach((p,i)=>{
    const v=p.params?.variants;
    if(p.id!==l.id+'-p'+(i+1)||p.generator!=='cylinder'||p.type!=='practice'||
      p.params?.word!==true||!text(p.label)||!Array.isArray(v)||v.length!==6) invalid();
    for(const q of [p,...v]){
      if(q!==p && ['id','label','type','generator','params'].some(k=>k in q)) invalid();
      if(q.op!==ops[k][i]||!text(q.question)||!verify(q,pi)||q.hints?.length!==1||!text(q.hints[0])||
        q.solution?.length!==3||!q.solution.every(pair)||!pair(q.check)||
        q.stepKeys?.length!==3||!q.stepKeys.every(s=>/^cy[A-Z][a-zA-Z]+$/.test(s))) invalid();
      const signature=[q.question,q.edge,q.same].join('|');
      if(seen.has(signature)) invalid();
      seen.add(signature);
    }
  });
}
export function registerCylinder(l,catalog) {
  validateCylinder(l);
  if(catalog.lessonId!==l.id||catalog.daily.length||catalog.retry.length!==4) invalid();
  catalog.retry.forEach((s,seed)=>{
    if(s.id!==l.id+'-r0'+(seed+1)||!text(s.reviewedBy)||s.items.length!==5||
      !s.items.every((x,i)=>x.problemId===l.problems[i].id && x.seed===seed)) invalid();
  });
  l.challenges=catalog;
  l.reviewSeeds=new Map(l.problems.map(p=>[p.id,[4,5]]));
}
export function cylinderSolution(p) {
  const {value,kind,unit}=p.answer;
  const answer=kind==='choice'?p.options.find(o=>o.id===value).label:value+(unit==='cm'?' ':'')+unit;
  return {steps:p.solution,stepKeys:p.stepKeys,answer,check:p.check};
}
export function cylinderGrade(p,t) {
  if(p.answer.kind==='natural' && !/^[1-9]\d?$/.test(t.pad.values[1]))
    return {valid:false,correct:false,message:'1부터 99까지 자연수를 써 주세요.'};
  return ratioGrade(p,t);
}
export function cylinderSession(l,t) {
  return /^\d{0,2}(?:\.\d{0,3})?$/.test(t.pad.values[1]) && ratioSession(l,t);
}
