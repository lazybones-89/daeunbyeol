import { ratioGrade, ratioSession } from './ratio.js';
export { ratioVariant as circleVariant, pressRatio as pressCircle } from './ratio.js';

export const isCircleLesson=l=>/^m6-2-05-[abc]$/.test(l.id);
const fail=()=>{throw Error('원의 둘레와 넓이 자료를 확인해 주세요.');};
const text=x=>typeof x==='string' && !!x.trim();
const pair=x=>Array.isArray(x)&&x.length===2&&x.every(text);
const tasks={
  a:['diamRound','radRound','diamBack','radBack','wheel'],
  b:['bound','radArea','diamArea','roundArea','cut'],
  c:['halfLine','quarterLine','halfArea','quarterArea','ring']
};
const measures={
  radius:['radRound','bound','radArea','halfLine','quarterLine','halfArea','quarterArea','squares','grid'],
  diameter:['diamRound','diamArea','wheel','straight'], round:['diamBack','radBack','roundArea'],
  radii:['ring'],both:['rate'],square:['cut'],slices:['slices']
};

// To avoid rounding, all products here use hundredths of the requested unit.
export function circleModel(q,defaultPi=3.14) {
  const {op,r,inner,pi,lengthUnit:u,measure}=q;
  const p=pi===defaultPi && defaultPi===3.14 ? 314 : pi===3.1 ? 310 : pi===3 ? 300 : 0;
  const d=2*r;
  if (!p || !Number.isInteger(d) || d<=0 || d>32 ||
      !measures[measure]?.includes(op) || !['cm','m'].includes(u) ||
      (op==='ring' ? !Number.isInteger(inner)||inner<=0||inner>=r : inner!==undefined)) fail();
  const C=d*p, A=r*r*p, perimeter=['diamRound','radRound','wheel','diamBack','radBack','halfLine','quarterLine'].includes(op);
  const amount={
    diamRound:C,radRound:C,wheel:C,diamBack:d*100,radBack:r*100,radArea:A,diamArea:A,roundArea:A,
    cut:d*d*100-A,halfLine:C/2+d*100,quarterLine:C/4+2*r*100,halfArea:A/2,quarterArea:A/4,
    ring:A-(inner||0)**2*p,bound:A
  }[op];
  if (amount!==undefined && (!Number.isInteger(amount)||amount<=0)) fail();
  const given={diameter:d,radius:r,square:d,round:C/100,both:d,radii:r,slices:r}[measure];
  return {given,value:amount===undefined?'':String(amount/100),unit:perimeter?u:u+'²',circ:String(C/100)};
}

function verify(q,pi) {
  const {answer:a,op,r,options,question}=q;
  const {given,value,unit}=circleModel(q,pi);
  if(!text(question) || !question.includes(given+' '+q.lengthUnit) ||
      !question.endsWith('(원주율: '+q.pi+')') || (op==='ring' && !question.includes(q.inner+' '+q.lengthUnit))) fail();
  if (op==='bound') {
    const valid=2*r*r+'~'+4*r*r+' '+unit, wrong=4*r*r+'~'+6*r*r+' '+unit;
    if(a.kind!=='choice'||a.unit!==''||options?.length!==2||
       !options.every((o,j)=>o.id==='opt'+(j+1)) ||
       !options.some(o=>o.label===valid&&o.id===a.value)||!options.some(o=>o.label===wrong)) fail();
  } else if (options || !/^[1-9]\d?(?:\.\d{1,2})?$/.test(value) ||
      a.kind!==(value.includes('.')?'decimal':'natural') || a.value!==value || a.unit!==unit ||
      !question.includes('몇 '+unit)) fail();
}

export function validateCircle(l,pi=3.14) {
  const k=l.id.at(-1),seen=new Set();
  if(!isCircleLesson(l)||pi!==3.14||l.concept.length!==5||l.examples.length!==2||l.problems.length!==5)fail();
  for(const [i,c] of l.concept.entries()) {
    if(c.figure!==k+'-C'+(i+1)||![c.title,c.text,c.equation,c.prompt].every(text)||!c.text.endsWith('(원주율: '+c.pi+')'))fail();
    circleModel(c,pi);
  }
  for(const [i,e] of l.examples.entries()){
    if(e.figure!==k+'-E'+(i+1)||!e.word||e.steps.length!==4||e.blankStep!==2||
       ![e.question,e.prompt,e.hint,e.feedback,e.check,...e.steps].every(text)||!pair(e.choices)||
       !e.question.endsWith('(원주율: '+e.pi+')')||e.choices.filter(s=>s===e.steps[2]).length!==1)fail();
    circleModel(e,pi);
  }
  l.problems.forEach((p,i)=>{
    if(p.id!==l.id+'-p'+(i+1)||p.generator!=='circle'||!text(p.label)||p.type!=='practice'||
       p.params?.word!==true||!Array.isArray(p.params.variants)||p.params.variants.length!==6)fail();
    for(const q of [p,...p.params.variants]){
      if(q!==p&&['id','type','label','generator','params'].some(prop=>prop in q))fail();
      if(q.op!==tasks[k][i]||seen.has(q.question)||q.hints?.length!==1||!text(q.hints[0])||
         /[\d={}]/.test(q.hints[0])||!Array.isArray(q.solution)||q.solution.length!==3||
         !q.solution.every(pair)||!pair(q.check)||q.stepKeys?.length!==3||
         !q.stepKeys.every(s=>/^ci[A-Z][A-Za-z]+$/.test(s)))fail();
      verify(q,pi);
      seen.add(q.question);
    }
  });
}

export function registerCircle(l,catalog) {
  validateCircle(l);
  if (catalog.lessonId!==l.id || catalog.daily.length || catalog.retry.length!==4) fail();
  catalog.retry.forEach((s,seed)=>{
    if(s.id!==l.id+'-r0'+(seed+1)||!text(s.reviewedBy)||!Array.isArray(s.items)||
       s.items.length!==5||!s.items.every((x,i)=>x.seed===seed&&x.problemId===l.problems[i].id))fail();
  });
  l.challenges=catalog;
  l.reviewSeeds=new Map(l.problems.map(p=>[p.id,[4,5]]));
}

export function circleSolution(p) {
  const {kind,value,unit}=p.answer;
  const answer=kind==='choice'?p.options.find(o=>o.id===value).label:value+' '+unit;
  return {answer,steps:p.solution,check:p.check,stepKeys:p.stepKeys};
}
export function circleGrade(p,t) {
  const a=t.pad.values;
  if(!Array.isArray(a)||a.length!==3||a[0]!==''||!a.every(s=>typeof s==='string')||
     (p.answer.kind==='natural'&&!/^[1-9]\d?$/.test(a[1])))return {valid:false,correct:false,message:'답칸에 자연수를 써 주세요.'};
  return ratioGrade(p,t);
}
export function circleSession(l,t) {
  return ratioSession(l,t) && t.pad.values[1].split('.')[0].length<=2;
}
