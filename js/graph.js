import { graphDescription } from './graph-svg.js';
import { pressRatio } from './ratio.js';
export { ratioGrade as graphGrade, ratioSession as graphSession,
  ratioVariant as graphVariant } from './ratio.js';

export const isGraphLesson = l => /^m6-1-05-[abc]$/.test(l.id);
const tasks = {
  a:['count','difference','table','width','extreme'],
  b:['sector','other','amount','share','combined'],
  c:['select','feature','change','gap','interpret']
};
const charts = {
  a:['picture','picture','table','band','band'],
  b:['pie','pie','pie','pie','pie'],
  c:[undefined,undefined,'bands','pies','bands']
};
const names={table:'표',bar:'막대그래프',line:'꺾은선그래프',picture:'그림그래프',band:'띠그래프',pie:'원그래프'};
const invalid=()=>{throw new Error('그래프의 문제와 도전 자료를 확인해 주세요.');};
const text=s=>typeof s==='string' && s.trim().length>0;
const line=a=>Array.isArray(a) && a.length===2 && text(a[0]) && typeof a[1]==='string';

function validAnswer(q) {
  const {model:m,target:i,op,options,answer:{kind,value,unit}}=q;
  if (m) {
    graphDescription(q);
    if (new Set(m.labels).size!==m.labels.length) return false;
    if (op!=='extreme' && (!Number.isInteger(i) || !m.labels[i])) return false;
  }
  const number=(n,pct=false)=>!options && Number.isInteger(n) && n>0 &&
    value===String(n) && kind===(pct?'percent':'natural') && unit===(pct?'%':m.unit);
  const pick=(label,labels)=>kind==='choice' && unit==='' && options?.length===3 &&
    new Set(options.map(o=>o.label)).size===3 &&
    options.every((o,j)=>o.id===['ga','na','da'][j] && text(o.label) && labels.includes(o.label)) &&
    options.find(o=>o.id===value)?.label===label;
  switch (op) {
    case 'count': return number(m.counts[i]);
    case 'difference': return number(Math.abs(m.counts[0]-m.counts[1]));
    case 'table': return m.counts.every(n=>n*100%m.total===0) && number(m.counts[i]*100/m.total,true);
    case 'width': case 'sector': case 'other': case 'share':
      return m.hide===i && number(m.pct[i],true);
    case 'amount': return number(m.counts[i]);
    case 'combined': return number(m.counts[0]+m.counts[1]);
    case 'extreme': {
      if (!['max','min'].includes(q.direction)) return false;
      const n=Math[q.direction](...m.pct);
      return m.pct.filter(x=>x===n).length===1 && pick(m.labels[m.pct.indexOf(n)],m.labels);
    }
    case 'select': case 'feature': return !!names[q.fact] && pick(names[q.fact],Object.values(names));
    case 'change': {
      const [a,b]=m.series.map(s=>s.pct[i]);
      return pick(b>a?'늘었어요':b<a?'줄었어요':'같아요',['늘었어요','줄었어요','같아요']);
    }
    case 'gap': case 'interpret': {
      const [a,b]=m.series.map(s=>s.counts[i]);
      return op==='gap'?number(Math.abs(a-b)):
        pick(a===b?'같아요':m.groups[a>b?0:1],[...m.groups,'같아요']);
    }
    default: return false;
  }
}

export function validateGraphs(l) {
  const k=l.id.slice(-1), seen=new Set();
  if (!isGraphLesson(l) || l.concept.length!==5 || l.examples.length!==2 || l.problems.length!==5) invalid();
  l.concept.forEach((c,i)=>{
    if (c.figure!==k+'-C'+(i+1) || ![c.title,c.text,c.equation,c.prompt].every(text)) invalid();
    graphDescription(c);
  });
  l.examples.forEach((e,i)=>{
    if (e.figure!==k+'-E'+(i+1) || e.blankStep!==2 || e.steps.length!==4 ||
        ![e.question,e.prompt,e.hint,e.feedback,e.check,...e.steps,...e.choices].every(text) ||
        e.choices.length!==2 || e.choices.filter(x=>x===e.steps[e.blankStep]).length!==1) invalid();
    graphDescription(e);
  });
  l.problems.forEach((p,i)=>{
    const variants=p.params?.variants;
    if (p.id!==l.id+'-p'+(i+1) || p.generator!=='graph' || !text(p.label) ||
        !Array.isArray(variants) || variants.length!==6) invalid();
    for (const q of [p,...variants]) {
      if (q!==p && ['id','params','generator','label'].some(key=>key in q)) invalid();
      if (q.op!==tasks[k][i] || q.model?.kind!==charts[k][i] || !validAnswer(q) ||
          !text(q.question) || seen.has(q.question) || q.hints?.length!==1 || !text(q.hints[0]) ||
          !Array.isArray(q.solution) || q.solution.length!==3 || !q.solution.every(line) ||
          !line(q.check) || q.stepKeys?.length!==q.solution.length ||
          !q.stepKeys.every(key=>/^gr[A-Z][a-zA-Z]+$/.test(key))) invalid();
      seen.add(q.question);
    }
  });
}
export function registerGraphs(l,catalog) {
  validateGraphs(l);
  if (catalog.daily.length || catalog.retry.length!==4) invalid();
  catalog.retry.forEach((s,seed)=>{
    if (s.id!==l.id+'-r0'+(seed+1) || !text(s.reviewedBy) || !Array.isArray(s.items) ||
        s.items.length!==5 || !s.items.every((x,i)=>x.seed===seed && x.problemId===l.problems[i].id)) invalid();
  });
  l.challenges=catalog;
  l.reviewSeeds=new Map(l.problems.map(p=>[p.id,[4,5]]));
}

// 그림그래프의 큰 별 한 개는 100명을 나타낼 수 있다.
export function pressGraph(p,pad,key) {
  if (p.answer.kind!=='natural') return pressRatio(p,pad,key);
  if (key==='del') pad.values[1]=pad.values[1].slice(0,-1);
  else if (!/^\d$/.test(key)) return '숫자만 써 주세요.';
  else if (!pad.values[1] && key==='0') return '1부터 시작해요.';
  else if (pad.values[1].length>=4) return '네 자리까지 쓸 수 있어요.';
  else pad.values[1]+=key;
}
