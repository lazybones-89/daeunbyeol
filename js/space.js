import { spaceModel, rotateStack } from './space-svg.js';
import { ratioGrade, ratioSession } from './ratio.js';
export { ratioVariant as spaceVariant, pressRatio as pressSpace, ratioSolution as spaceSolution } from './ratio.js';

export const isSpaceLesson=l=>/^m6-2-02-[abc]$/.test(l.id);
const text=s=>typeof s==='string' && !!s.trim();
const pair=a=>Array.isArray(a) && a.length===2 && text(a[0]) && typeof a[1]==='string';
const invalid=()=>{throw new Error('쌓기나무의 모양과 문제 자료를 확인해 주세요.');};
const tasks={
  a:['direction','hidden','floors','rows','numbers'],
  b:['view','cells','atLayer','stack','solid'],
  c:['change','build','min','max','join']
};
const directions=['top','front','side'];
const key=JSON.stringify;
const sum=xs=>xs.reduce((a,b)=>a+b,0);

// Only occupied cells may be varied. The top view fixes those cells,
// and each of the two silhouettes bounds their height. Limit this
// exhaustive validator to small classroom puzzles.
function bounds({heights,front,side}) {
  const rowMax=[...side].reverse();
  const cells=heights.flatMap((row,r)=>row.flatMap((n,c)=>n?[[r,c,Math.min(front[c],rowMax[r])]]:[]));
  if (cells.reduce((n,[,,limit])=>n*limit,1)>10000) invalid();
  const h=heights.map(row=>row.map(()=>0));
  let min=Infinity, max=0;
  function fill(i,count) {
    if (i<cells.length) {
      const [r,c,limit]=cells[i];
      for (let n=1;n<=limit;n++) {
        h[r][c]=n;
        fill(i+1,count+n);
      }
    } else if (h.every((row,r)=>Math.max(...row)===rowMax[r]) &&
        front.every((n,c)=>Math.max(...h.map(row=>row[c]))===n)) {
      min=Math.min(min,count);
      max=Math.max(max,count);
    }
  }
  fill(0,0);
  if (min>=max) invalid();
  return {min,max};
}

function shape(q) {
  const h=q.heights;
  if (!Array.isArray(h) || h.length<2 || h.length>3 || !Array.isArray(h[0]) ||
      h[0].length<2 || h[0].length>(q.op==='join'?4:3) ||
      !h.every(row=>Array.isArray(row) && row.length===h[0].length &&
        row.every(n=>Number.isInteger(n) && n>=0 && n<=4) && row.some(Boolean)) ||
      h[0].some((_,c)=>!h.some(row=>row[c]))) invalid();
  return spaceModel(h);
}

function verify(q) {
  const {op,target,options,answer:{value,kind,unit}}=q;
  const m=shape(q), {heights:h,counts,total,views,side}=m;
  const number=(n,u='개')=>kind==='natural' && !options && unit===u && n>0 && value===String(n);
  const pick=(labels,matches)=>kind==='choice' && unit==='' && options?.length===3 &&
    options.every((o,i)=>o.id==='opt'+(i+1) && o.label===labels[i]) &&
    options.filter(matches).length===1 && options.find(matches).id===value;
  switch(op) {
    case 'direction': case 'view': {
      if (!directions.includes(target) || new Set(Object.values(views).map(key)).size!==3) return false;
      if (op==='direction') return pick(['위','앞','옆'],(_,i)=>directions[i]===target);
      return options?.length===3 && directions.every(v=>options.some(o=>o.view===v)) &&
        pick(['가','나','다'],o=>o.view===target);
    }
    case 'solid': return m.high===2 && h.length===2 && h[0].length===2 &&
      options?.length===3 && options.every(o=>[0,1,2,3].includes(o.turn)) &&
      new Set(options.map(o=>key(rotateStack(h,o.turn)))).size===3 &&
      pick(['가','나','다'],o=>key(rotateStack(h,o.turn))===key(h));
    case 'cells': return directions.includes(target) && number(sum(views[target].flat()),'칸');
    case 'atLayer': return Number.isInteger(target) && target>=2 && number(counts[target-1]);
    case 'change': {
      const {action,amount}=q, start=h.at(-1)[0];
      if (![1,2].includes(amount)) return false;
      if (action==='move') return start>=amount && h.at(-1).at(-1)+amount<=4 && number(total);
      if (action==='add') return start+amount<=4 && number(total+amount);
      return action==='remove' && start>=amount && number(total-amount);
    }
    case 'build': return number(total-(q.base?counts[0]:0)) && typeof q.base==='boolean';
    case 'join': return q.cut===2 && h[0].length===4 && number(sum(side),'칸');
    case 'min': case 'max': return number(bounds(m)[op]);
    case 'hidden': case 'floors': case 'numbers': case 'rows': case 'stack': return number(total);
    default: return false;
  }
}

export function validateSpace(l) {
  const k=l.id.slice(-1), seen=new Set();
  if (!isSpaceLesson(l) || l.concept.length!==5 || l.examples.length!==2 || l.problems.length!==5) invalid();
  l.concept.forEach((c,i)=>{
    if (c.figure!==k+'-C'+(i+1) || ![c.title,c.text,c.equation,c.prompt].every(text)) invalid();
    shape(c);
  });
  l.examples.forEach((e,i)=>{
    if (e.figure!==k+'-E'+(i+1) || !e.word || e.blankStep!==2 || e.steps.length!==4 ||
        ![e.question,e.prompt,e.hint,e.feedback,e.check,...e.steps,...e.choices].every(text) ||
        e.choices.length!==2 || e.choices.filter(x=>x===e.steps[e.blankStep]).length!==1) invalid();
    shape(e);
  });
  l.problems.forEach((p,i)=>{
    const variants=p.params?.variants;
    if (p.id!==l.id+'-p'+(i+1) || p.generator!=='space' || !p.params.word || !text(p.label) ||
        !Array.isArray(variants) || variants.length!==6) invalid();
    for (const q of [p,...variants]) {
      if (q!==p && ['id','params','generator','label','type'].some(name=>name in q)) invalid();
      if (q.op!==tasks[k][i] || !text(q.question) || !verify(q) ||
          q.hints?.length!==1 || !text(q.hints[0]) || !Array.isArray(q.solution) ||
          q.solution.length!==3 || !q.solution.every(pair) || !pair(q.check) ||
          !Array.isArray(q.stepKeys) || q.stepKeys.length!==q.solution.length ||
          !q.stepKeys.every(x=>/^cb[A-Z][a-zA-Z]+$/.test(x))) invalid();
      const m=spaceModel(q.heights);
      const token=key([q.op,['min','max'].includes(q.op)?m.views:q.heights,q.target]);
      if (seen.has(token)) invalid();
      seen.add(token);
    }
  });
}

export function registerSpace(l,catalog) {
  validateSpace(l);
  if (catalog.lessonId!==l.id || catalog.daily.length || catalog.retry.length!==4) invalid();
  catalog.retry.forEach((s,seed)=>{
    if (s.id!==l.id+'-r0'+(seed+1) || !text(s.reviewedBy) || !Array.isArray(s.items) ||
        s.items.length!==5 || !s.items.every((x,i)=>x.seed===seed && x.problemId===l.problems[i].id)) invalid();
  });
  l.challenges=catalog;
  l.reviewSeeds=new Map(l.problems.map(p=>[p.id,[4,5]]));
}

export function spaceGrade(p,t) {
  if (p.answer.kind==='natural' && !/^[1-9]\d?$/.test(t.pad.values[1]))
    return {valid:false,correct:false,message:'1부터 99까지 자연수를 써 주세요.'};
  return ratioGrade(p,t);
}

export function spaceSession(l,t) {
  return /^\d{0,2}$/.test(t.pad.values[1]) && ratioSession(l,t);
}
