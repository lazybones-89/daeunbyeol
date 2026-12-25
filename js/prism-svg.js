// Coordinates are in the same order as the two rims in the lesson diagrams.
// All other points, panels and hidden edges follow from this one outline.
const outlines = {
  3: [[92,26],[219,18],[160,58]],
  4: [[92,27],[134,11],[220,28],[166,58]],
  5: [[92,28],[150,10],[220,24],[186,56],[120,52]],
  6: [[92,29],[131,11],[181,15],[220,35],[154,58],[109,49]]
};
const ink = '#1E2238', violet = '#4856B8', cream = '#FFF6DC';
const at = ([x,y],[u,v], t = .5) => [x + (u-x)*t, y + (v-y)*t];
const points = list => list.map(p => p.join(',')).join(' ');
const line = ([x,y],[u,v], attrs) => `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" ${attrs}/>`;
const guide = (name, ...path) => `<polyline data-leader="${name}" points="${points(path)}" fill="none" stroke="${violet}" stroke-width="1.2" stroke-linejoin="round"/>`;
const label = (x,y,text,anchor='middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central"
  ${anchor==='start' ? 'style="letter-spacing:-.065em"' : ''} font-weight="700" fill="${ink}">${text}</text>`;
let sequence = 0;

function diagram(code, {concept,alternate,example} = {}) {
  if (concept) code = [null, alternate ? 'R3·K' : 'U3·K', 'U5·N', 'U4·S', 'U3·N', 'R5·N'][concept];
  if (example) code = [null,'U3·K','M4·N'][example];
  const match = /^([UMR])([3-6])·([NKSTZI]|D\(([1-9]\d?),([1-9]\d?)\))$/.exec(code);
  if (!match) throw new RangeError('각기둥 그림 자료를 확인해 주세요.');
  const [,pose,count,mark,baseLength,distance] = match;
  const n = Number(count), outline = outlines[n];
  const turn = ([x,y]) => pose === 'R' ? [228-y,x-84] : pose === 'M' ? [312-x,y] : [x,y];
  const a = outline.map(turn), b = outline.map(([x,y]) => turn([x,y+70]));
  // Work out the back before rotating the paper (including its dashed lines).
  const back = outline.map(([x],i) => x < outline[(i+1)%n][0]);
  const edges = [], visible = [];
  for (let i=0; i<n; i++) {
    const next = (i+1)%n;
    if (!back[i]) visible.push({ side:i+1, corners:[a[i],a[next],b[next],b[i]] });
    edges.push({ id:'a'+(i+1), p:a[i], q:a[next], hidden:false },
               { id:'b'+(i+1), p:b[i], q:b[next], hidden:back[i] },
               { id:'j'+(i+1), p:a[i], q:b[i], hidden:back[i] && back[(i+n-1)%n] });
  }
  return { pose, n, a, b, edges, visible, kind:mark[0], baseLength, distance };
}

function caption({pose,n,kind,baseLength,distance}, {concept,alternate,example,steps} = {}) {
  const orientation = pose === 'R' ? '두 밑면이 왼쪽과 오른쪽에 있어요.' : '두 밑면이 위와 아래에 있어요.';
  const intro = `${orientation} 한 밑면의 둘레는 선분 ${n}개로 닫혀요.`;
  if (concept === 2) return '출발점에서 화살표를 따라가요. 빗금 친 밑면 하나를 옆에 펼쳐 그렸어요.';
  if (concept === 3) return '밑면의 굵은 변에 점무늬 옆면이 이어져요. 옆에 그 옆면을 정면으로 그렸어요.';
  if (concept === 4) return alternate ? '한쪽 테두리, 맞은편 테두리, 둘을 잇는 모서리 순으로 짚어요.' :
    '실제 꼭짓점에만 동그라미가 있어요. 선이 중간에서 겹친 곳에는 없어요.';
  if (concept === 5) return '눕힌 각기둥의 높이는 6 cm예요. 옆면을 정면에서 보면 밑면의 변과 잇는 모서리가 직각으로 만나요.';
  if (example === 2 && steps > 0) return intro + (steps < 3 ? ' 두 밑면의 테두리를 굵게 그렸어요.' : ' 이제 두 밑면을 잇는 선분을 짚어요.');
  switch (kind) {
    case 'K': return intro + ' 두 밑면에는 같은 빗금 표식이 있어요.';
    case 'S': return intro + ' 빗금 친 밑면과 맞은편 밑면을 잇는 옆면 하나에 점무늬와 ‘가’ 표시가 있어요.';
    case 'D': return `${orientation} 밑면의 한 변에 ${baseLength} cm, 두 밑면을 잇는 모서리에 ${distance} cm가 적혀 있어요.`;
    case 'T': return intro + ' 두 밑면을 잇는 모서리 중 두 개에 똑같은 눈금이 있어요.';
    case 'I': return intro + ' 두 밑면을 잇는 모서리에 모두 똑같은 눈금이 있어요.';
    case 'Z': return intro + ' 왼쪽 모서리의 두 끝이 자의 3 cm와 12 cm 눈금에 맞닿아요.';
    default: return intro;
  }
}

// A reader can follow the endpoints in order without the SVG or an answer key.
export function prismDescription(code, options = {}) {
  const d = diagram(code,options);
  const [near,far] = d.pose === 'R' ? ['오른쪽','왼쪽'] : ['위','아래'];
  const sections = ['a','b','j'].map((group,i) => {
    const lines = d.edges.filter(e => e.id[0] === group).map(({id,hidden}) => {
      const p = Number(id.slice(1)), q = p % d.n + 1;
      const pair = group === 'j' ? `${near} ${p}번과 ${far} ${p}번` : `${p}번과 ${q}번`;
      return pair + (hidden ? ' 점선' : ' 실선');
    });
    return [near+' 테두리',far+' 테두리','두 밑면을 잇는 선'][i] + '. ' + lines.join(', ') + '.';
  });
  return caption(d,options) + ' 두 밑면에서 짝이 되는 점에 같은 번호를 붙여요. ' + sections.join(' ');
}

// Break only the dashed stroke at a crossing. Do not introduce a new vertex.
function crossing({p,q},{p:r,q:s}) {
  const [a,b] = [q[0]-p[0],q[1]-p[1]], [u,v] = [s[0]-r[0],s[1]-r[1]];
  const [x,y] = [r[0]-p[0],r[1]-p[1]], det = a*v-b*u;
  if (!det) return null;
  const t = (x*v-y*u)/det, k = (x*b-y*a)/det;
  return t>0 && t<1 && k>0 && k<1 ? at(p,q,t) : null;
}

function stroke(edge, d, {concept,alternate,example,steps}) {
  const {id,p,q,hidden} = edge, rim = id[0] !== 'j';
  const side = d.n === 6 ? 4 : 3;
  const markedFace = d.kind === 'S' && ['a'+side, 'b'+side, 'j'+side, 'j'+(side+1)].includes(id);
  let bold = rim && 'KDTI'.includes(d.kind) || markedFace ||
    d.kind === 'D' && id === 'j1' || concept === 5 && id === 'j1' ||
    concept === 2 && id[0] === 'a';
  if (example === 2) bold = steps > 0 && (steps < 3 ? rim : !rim);
  if (concept === 4 && alternate) bold = true;
  const dash = hidden ? ' data-hidden="true" stroke-dasharray="5 4"' : '';
  const width = bold ? 3 : hidden ? 2 : 2.2;
  const attrs = `data-edge="${id}"${dash} stroke-width="${width}" stroke="${bold ? violet : ink}"`;
  if (concept === 4 && alternate) {
    const start = ['a','b','j'].indexOf(id[0]) * .65;
    return line(p,q,attrs).replace('/>',`><animate attributeName="stroke-width" values="3;5;3" begin="${start}s" dur=".65s"/></line>`);
  }
  return line(p,q,attrs);
}

// Keep text upright. Leader lines move to the outside when the solid turns.
function labels(d, hatch, dots, {concept,alternate}) {
  const {kind,pose,a,b,n} = d;
  const x = u => pose === 'M' ? 312-u : u;
  const tag = (left,y) => {
    const tx = left ? 32 : 280, sx = left ? 59 : 239;
    return `<rect x="${sx}" y="${y-7}" width="14" height="14" rx="3" fill="${hatch}" stroke="${violet}" stroke-width="1.5"/>` + label(tx,y,'밑면');
  };
  const inset = (title,shape) => shape + label(267,95,title) + label(267,128,title==='밑면'?'하나':'정면');
  const rect = (height) => `<rect x="238" y="26" width="58" height="${height}" fill="${dots}" stroke="${violet}" stroke-width="2"/>`;
  if (concept === 2) {
    return inset('밑면', `<polygon points="267,19 296,42 284,73 250,73 238,42" fill="${hatch}" stroke="${violet}" stroke-width="2.2"/>`) +
      `<circle cx="92" cy="28" r="5" fill="${violet}" stroke="white" stroke-width="1.5"/>
       <path d="M106 24l29-9m-9-3 9 3-6 8" stroke="${violet}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` +
      guide('start',[73,30],[85,28]) + label(40,30,'출발');
  }
  if (concept === 4 && !alternate) return [...a,...b].map(([cx,cy]) =>
    `<circle data-vertex="" cx="${cx}" cy="${cy}" r="4.5" fill="${violet}" stroke="white" stroke-width="1.5"/>`).join('');
  if (concept === 5) return guide('height',[78,58],[88,58],[107,3],[165,3],[165,8]) +
    label(42,44,'높이') + label(42,78,'6 cm') +
    inset('옆면', rect(45) + `<path d="M238 37h11v-11" fill="none" stroke="${ink}" stroke-width="2"/>`);
  if (kind === 'Z') {
    const ticks = Array.from({length:10},(_,i) => {
      const y = 29 + i*70/9;
      return line([65,y],[i===0 || i===9 ? 78 : 72,y],`data-scale="${3+i}" stroke="${ink}" stroke-width="1.6"`);
    });
    return line([65,29],[65,99],`stroke="${ink}" stroke-width="2"`) + ticks.join('') +
      guide('start',[78,29],a[0]) + guide('end',[78,99],b[0]) +
      label(8,29,'3 cm','start') + label(8,99,'12 cm','start');
  }
  if (kind==='N') return '';
  let markup = '';
  if (pose === 'R') {
    const anchor = at(a[0],a[1],n===3 ? .26 : .65);
    const i = n===6 ? 3 : n===3 ? 1 : 2;
    const far = at(b[i],b[i+1],n===5 ? .88 : .5);
    markup += tag(false,40) + guide('base',[237,40],anchor) + tag(true,104) + guide('opposite',[75,104],far);
  } else {
    markup += tag(pose!=='M',27) + guide('base',[x(75),27],[x(85),14],at(a[0],a[1],.15));
    if (kind!=='S') markup += tag(pose==='M',117) + guide('opposite',[x(237),117],[x(225),117],at(b[n===3 ? 1 : 2],b[n===3 ? 2 : 3]));
  }
  if (kind==='S') markup += concept===3 ? inset('옆면',rect(48)) :
    guide('side',[249,74],[220,74]) + label(270,74,'가');
  if (kind==='D') {
    const rim = n===3 ? 'a1' : 'a2';
    const edge = d.edges.find(e=>e.id===rim);
    if (pose==='R') {
      markup += label(44,33,d.distance+' cm') + guide('j1',[78,33],[95,33],[112,3],[166,3],[166,8]) +
        label(268,99,d.baseLength+' cm') + guide(rim,[234,99],at(edge.p,edge.q,.7));
    } else {
      markup += label(x(44),66,d.distance+' cm') + guide('j1',[x(78),66],at(a[0],b[0])) +
        label(x(268),28,d.baseLength+' cm') + guide(rim,[x(234),28],[x(220),8],[x(170),8],at(edge.p,edge.q,.6));
    }
  }
  if (kind==='T' || kind==='I') {
    const indices = kind==='T' ? [0,2] : [0,1,2];
    for (const i of indices) {
      const [cx,cy] = at(a[i],b[i],kind==='I' ? .28 : .5);
      const dx = pose==='R' ? 0 : 6, dy = pose==='R' ? 6 : 0;
      markup += line([cx-dx,cy-dy],[cx+dx,cy+dy],`data-tick="j${i+1}" stroke="${violet}" stroke-width="3" stroke-linecap="round"`);
    }
  }
  return markup;
}

export function prismSvg(code, options = {}) {
  const d = diagram(code,options), id = 'prism-' + (++sequence);
  const hatch = `url(#${id}-h)`, dots = `url(#${id}-d)`;
  const fill = d.kind==='N' && options.concept!==2 ? '#fff' : hatch;
  const faces = d.visible.map(({side,corners},i) => {
    const color = d.kind==='S' && i===0 ? dots : ['#F7F8FC','#EFF1F8','#E8ECF6'][i];
    return `<polygon data-face="s${side}" points="${points(corners)}" fill="${color}"/>`;
  }).join('');
  const hidden = d.edges.filter(e=>e.hidden), front = d.edges.filter(e=>!e.hidden);
  const gaps = hidden.flatMap(e=>front.map(f=>crossing(e,f))).filter(Boolean)
    .map(([cx,cy])=>`<circle cx="${cx}" cy="${cy}" r="2.25" fill="black"/>`).join('');
  return `<svg class="prism-svg" role="img" viewBox="0 0 312 144" width="312" height="144"
      aria-labelledby="${id}-title" aria-describedby="${id}-desc" xmlns="http://www.w3.org/2000/svg">
    <title id="${id}-title">각기둥 그림</title>
    <desc id="${id}-desc">${prismDescription(code,options)}</desc>
    <defs>
      <pattern id="${id}-h" width="7" height="7" patternUnits="userSpaceOnUse">
        <rect width="7" height="7" fill="#EEF0FF"/><path d="M-1 1l2-2M0 7l7-7M6 8l2-2" stroke="#8895E2" stroke-width="1.6"/>
      </pattern>
      <pattern id="${id}-d" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill="${cream}"/><circle cx="4" cy="4" r="1.35" fill="#CB8C26"/>
      </pattern>
      <mask id="${id}-g" maskUnits="userSpaceOnUse" x="0" y="0" width="312" height="144">
        <rect width="312" height="144" fill="white"/>${gaps}
      </mask>
    </defs>
    ${faces}<polygon data-face="a" points="${points(d.a)}" fill="${fill}"/>
    <g stroke-linecap="round">
      <g mask="url(#${id}-g)" stroke-linecap="butt">${hidden.map(e=>stroke(e,d,options)).join('')}</g>
      ${front.map(e=>stroke(e,d,options)).join('')}
    </g>
    ${labels(d,hatch,dots,options)}
  </svg>`;
}
