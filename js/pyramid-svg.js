// Each entry names a fixed drawing, never an SVG fragment from lesson data.
// P = pyramid, D = the corresponding prism (left) and pyramid (right).
const figures = {
  C1:'P4', C2:'P3', C3:'P4', C4:'P5', C5:'P4', C6:'D5', E1:'P4', E2:'P5'
};
for (const [set, row] of Object.entries({
  O:   ['P4','P3','P5','P6','P4'],
  R01: ['P3','D5','P6','D4','P3'],
  R02: ['P5','D6','P4','D5','P6'],
  R03: ['P6','D5','P3','D6','P5'],
  R04: ['D4','P3','P5','D3','D4']
})) row.forEach((spec, i) => { figures[set+'-p'+(i+1)] = spec; });

// Radius, perpendicular height, lateral edge, optional prism height (cm).
const dimensions = {
  C5:[6,8,10], E2:[5,12,13],
  'O-p5':[3,4,5], 'R01-p5':[6,8,10], 'R02-p5':[9,12,15],
  'R03-p5':[8,15,17], 'R04-p5':[6,8,10,14]
};
const shape = {3:'삼각형',4:'사각형',5:'오각형',6:'육각형'};
const rad = Math.PI / 180;
const ink = '#1E2238', accent = '#4856B8';
const round = value => +value.toFixed(4);
const points = list => list.map(p => p.map(round).join(',')).join(' ');
const mid = (a,b) => a.map((x,i) => (x+b[i])/2);
const indexes = n => Array.from({length:n}, (_,i) => i);

// Determine visibility in space before reflecting the projected coordinates.
function model(kind, {n, alpha, R, h, g}) {
  const prism = kind === 'J', vertices = {}, faces = [], edges = [];
  const side = [], ids = indexes(n);
  if (!prism) vertices.A = [0,0,h];
  for (const i of ids) {
    const a = rad*(alpha+360*i/n);
    const x = R*Math.cos(a), y = R*Math.sin(a);
    vertices['V'+i] = [x,y,0];
    if (prism) vertices['W'+i] = [x,y,g];
    const up = prism ? 0 : R*Math.cos(Math.PI/n)/h;
    side.push(-Math.sin(a+Math.PI/n) + .36*up > 0);
  }
  // Outward winding: bottom clockwise, top counter-clockwise.
  faces.push({id:'base',points:ids.map(i=>'V'+i).reverse(),visible:false});
  if (prism) faces.push({id:'top',points:ids.map(i=>'W'+i),visible:true});
  for (const i of ids) {
    const j = (i+1)%n;
    const vi = 'V'+i, vj = 'V'+j, wi = 'W'+i, wj = 'W'+j;
    faces.push({id:'S'+i,points:prism ? [vi,vj,wj,wi] : [vi,vj,'A'],visible:side[i]});
    edges.push({id:'e'+i,from:vi,to:vj,hidden:!side[i]});
    edges.push({id:'l'+i,from:vi,to:prism ? wi : 'A',hidden:!side[i] && !side[(i+n-1)%n]});
    if (prism) edges.push({id:'w'+i,from:wi,to:wj,hidden:false});
  }
  return {kind, vertices, faces, edges};
}

export function pyramidGeometry(figure, view=0) {
  if (typeof figure !== 'string') throw new Error('각뿔 그림 번호가 필요해요.');
  const id = figure.replace(/^(O-p[1-5])-[MR]$/, '$1');
  if (!Object.hasOwn(figures,id)) throw new Error('등록되지 않은 각뿔 그림이에요.');
  const pair = figures[id][0] === 'D', mirror = figure.endsWith('-M');
  const n = id === 'C2' ? 3+view : +figures[id][1];
  const views = id === 'C2' || id === 'C6' ? 4 : /^[CE]/.test(id) ? 2 : 1;
  if (!Number.isInteger(view) || view < 0 || view >= views) throw new Error('각뿔 그림의 보기 번호를 확인해 주세요.');
  const alpha = figure.endsWith('-R') ? {3:24,4:22,5:14,6:-4}[n] : 8;
  const [R,h,s,g=h] = dimensions[id] || [3,4];
  const d = {id,n,alpha,R,h,g,s,mirror,pair,view};
  const models = (pair ? ['J','P'] : ['P']).map(kind => model(kind,d));
  const all = models.flatMap(m => Object.values(m.vertices));
  const depth = all.map(([,y,z])=>-z-.36*y);
  const lo = Math.min(...depth), hi = Math.max(...depth);
  const radius = Math.max(...all.map(([x])=>Math.abs(x)));
  const special = id === 'R04-p5';
  const scale = special ? 5.48 : Math.min((pair?59:77)/radius,(pair?97:118)/(hi-lo));
  const y0 = special ? 124 : (pair?86:72) - scale*(lo+hi)/2;
  for (const m of models) {
    const x0 = !pair ? 156 : special ? (m.kind==='J'?60:232) : (m.kind==='J'?74:238);
    m.projected = {};
    for (const [key,[x,y,z]] of Object.entries(m.vertices)) {
      m.projected[key] = [x0 + (mirror?-1:1)*scale*x, y0-scale*(z+.36*y)];
    }
    m.center = [x0,y0];
  }
  return {...d,models,scale};
}

function describe({id,n,pair,view,s,h,g,mirror}) {
  const base = shape[n];
  let parts = pair
    ? ['왼쪽 가와 오른쪽 나의 아래 밑면은 똑같은 '+base+'이에요.',
       '가의 위아래 면에는 빗금이 있고, 나의 옆면들은 위쪽 한 점에서 만나요.']
    : [id==='R02-p1' ? '빗금 친 밑면의 둘레에는 변이 다섯 개 있어요.' : '밑면은 빗금 친 '+base+'이에요.'];
  if (!pair && id !== 'O-p2') parts.push('점무늬 옆면들이 위쪽 한 점에서 만나요.');
  if (id === 'C1' && view) parts.push('위쪽 고리가 각뿔의 꼭짓점이에요.');
  if (id === 'C2') parts.push('강조한 선을 따라 밑면을 한 바퀴 돌아요.');
  if (id === 'C3') parts.push(view ? '밑면의 귀퉁이와 꼭대기에 고리가 있어요.' : '꼭대기에만 고리가 있어요.');
  if (id === 'C4') parts.push(view ? '밑면 둘레와 위로 올라가는 모서리를 짚어요.' : '밑면의 한 변과 그 변에 붙은 옆면을 짚어요.');
  if (id === 'C6') parts.push([
    '빗금 친 면들과 나의 꼭대기를 짚어요.', '두 모형의 꼭짓점마다 고리가 있어요.',
    '두 모형의 모서리를 짚어요.', '가의 오른쪽 모서리와 나의 꼭대기에서 밑면 가운데로 내린 선에 직각 표시가 있어요.'
  ][view]);
  if (id === 'E1' && view) parts.push('밑면의 귀퉁이와 꼭대기에 고리가 있어요.');
  if (id === 'O-p2') parts.push('ㄱ과 ㄴ은 밑면의 서로 다른 귀퉁이, ㄷ은 위쪽 끝에 있어요.');
  if (id === 'R01-p2') parts.push('가에서 위아래 면을 잇는 선들은 서로 나란해요. 두 모형에서 앞쪽 옆면 한 장씩에 진한 점무늬가 있어요.');
  if (id === 'R03-p1') parts.push('밑면의 오른쪽 귀퉁이에 시작 고리가 있어요.');
  if (id === 'R03-p2') parts.push('가의 오른쪽 모서리 ㄱ 아래에 직각 표시가 있어요. 나의 오른쪽 모서리는 ㄴ이에요. 꼭대기에서 밑면 가운데로 내린 선 ㄷ 아래에 직각 표시가 있어요.');
  if (id === 'R03-p3') parts.push('밑면 둘레에 옅은 띠가 있어요.');
  if (s) {
    if (pair) parts.push('가의 오른쪽 모서리에 직각 표시가 있고 길이는 '+g+' cm예요.');
    if (id === 'E2' && view) parts.push('위쪽 끝과 밑면 가운데에 고리가 있어요.');
    if (id === 'C5') parts.push(view ? '비스듬한 모서리의 아래 끝에 고리가 있어요.' : '직각 표시가 있는 선을 짚어요.');
    if (id === 'R03-p5') parts = ['오각형 밑면의 가운데에 직각 표시가 있어요. 거기까지 내린 선은 물음표, 꼭대기에서 밑면 귀퉁이까지는 17 cm예요.'];
    else parts.push((pair?'나의 ':'')+'꼭대기에서 밑면 가운데 직각 표시까지는 '+h+' cm, '+(mirror?'왼쪽':'오른쪽')+' 귀퉁이까지는 '+s+' cm예요.');
  }
  parts.push('가려진 모서리는 점선이에요.');
  return parts.join(' ');
}

export function pyramidDescription(figure,view=0) {
  return describe(pyramidGeometry(figure,view));
}

function line([x,y],[u,v],color,width,extra='') {
  return `<line x1="${round(x)}" y1="${round(y)}" x2="${round(u)}" y2="${round(v)}" stroke="${color}" stroke-width="${width}" ${extra}/>`;
}
function poly(path,width,extra='',color=accent) {
  return `<polyline points="${points(path)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" ${extra}/>`;
}

function draw(d, m, uid, large) {
  const {id,view,n,pair,mirror,h,s,g} = d;
  const {kind,projected:p,center:H} = m;
  const prism = kind==='J', sign = mirror?-1:1;
  const height = !!s || id==='R03-p2' || (id==='C6' && view===3);
  const motion = !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const layers = [], clips = [];
  const put = svg => layers.push(svg);
  function label(key,text,x,y,path=[],bold=false) {
    if (path.length) put(poly(path,1.2,`data-guide="${key}"`,bold?accent:'#555F86'));
    put(`<text data-label="${key}" x="${round(x)}" y="${round(y)}" text-anchor="middle" dy=".34em" font-weight="${bold?850:700}" font-size="${large?18:15}" letter-spacing="normal" fill="${bold?accent:ink}">${text}</text>`);
  }
  function ring(key,delay=0) {
    const [x,y] = key==='H' ? H : p[key];
    const appear = delay && motion ? `<animate attributeName="opacity" values="0;0;1" keyTimes="0;.8;1" dur="${delay}s" fill="freeze"/>` : '';
    put(`<circle data-ring="${key}" cx="${round(x)}" cy="${round(y)}" r="3.5" fill="white" stroke="${accent}" stroke-width="2.3">${appear}</circle>`);
  }
  if (pair) label(kind,prism?'가':'나',H[0],15);

  // Clip the solid-colour stroke to the face to inset its texture by 3 px.
  const faces = m.faces.filter(f=>f.visible || f.id==='base').sort((a,b)=>(a.id==='base')-(b.id==='base'));
  for (const face of faces) {
    const key = face.id, clip = uid+'-'+kind+'-'+key;
    const coords = points(face.points.map(k=>p[k]));
    const base = key==='base' || key==='top';
    const marked = key==='S3' && (id==='R01-p2' || (id==='C4' && !view));
    const emphasis = (id==='C6' || id==='C4') && !view;
    const texture = base ? (emphasis?'deep':'hatch') : marked ? 'dots-bold':'dots';
    clips.push(`<clipPath id="${clip}"><polygon points="${coords}"/></clipPath>`);
    put(`<polygon data-face="${key}" points="${coords}" fill="url(#${uid}-${texture})" opacity="${key==='base'?.83:1}" stroke="${base?'#EEF0FF':'#FFF6DC'}" stroke-width="6" stroke-linejoin="round" clip-path="url(#${clip})"/>`);
  }
  if (id==='R03-p3') {
    const rim = [...indexes(n),0].map(i=>p['V'+i]);
    put(poly(rim,9,'data-band="base" opacity=".5"','#A5AFF2'));
  }
  if (prism && height) put(line(p.V0,p.W0,'#C2C9FF',7,'data-band="Jl0"'));
  if (id==='C5' && view) put(line(p.A,p.V0,'#CDD3FF',7,'data-band="l0"'));

  // Draw the hidden strokes first, then the visible outline, once per edge.
  for (const e of [...m.edges].sort((a,b)=>b.hidden-a.hidden)) {
    const rim = e.id[0]==='e';
    const selected = (id==='C2' && rim) || (id==='C4' && (view || e.id==='e3')) ||
      (id==='C6' && view===2) || (e.id==='l0' && ((prism && height) || (id==='C5' && view)));
    const attrs = `data-edge="${e.id}"`+(e.hidden?' stroke-dasharray="5 3"':'');
    let edge = line(p[e.from],p[e.to],selected?accent:ink,e.hidden?2:2.2,attrs);
    if (motion && selected && (id==='C2' || (id==='C4' && view))) {
      const t = id==='C2' ? +e.id[1]*.28 : rim?0:.6;
      edge = edge.replace('/>',`><animate attributeName="stroke" values="${ink};#A44A00;${accent}" begin="${round(t)}s" dur=".55s" fill="freeze"/></line>`);
    }
    put(edge);
  }
  if (height) {
    if (!prism) {
      put(line(p.A,H,'white',5.5,'data-underlay="AH"'));
      put(line(p.A,H,accent,2.6,'data-height="AH" stroke-dasharray="8 3 2 3"'));
    }
    const [x,y] = prism?p.V0:H, dir = prism?1:(n<=4?-sign:sign);
    put(line([x,y],[x+dir*9,y],accent,1.8,`data-foot="${kind}"`));
    put(poly([[x+dir*6,y],[x+dir*6,y-6],[x,y-6]],1.8,`data-right="${kind}"`));
  }
  if (id==='C1') {
    label('base','밑면',42,106,[[70,106],[132,106]]);
    label('S3','옆면',267,66,[[239,66],[209,66],[178,79]]);
    if (view) {
      label('A','각뿔의 꼭짓점',241,15,[[175,15],p.A],true);
      ring('A');
    }
  }
  if (id==='C3' || (id==='C6' && view===1)) {
    if (view) indexes(n).forEach(i=>ring('V'+i));
    if (prism) indexes(n).forEach(i=>ring('W'+i));
    else ring('A');
  }
  if (id==='C6' && !view && !prism) ring('A');
  if (id==='C5' && view) ring('V0');
  if (id==='E1' && view) { indexes(n).forEach(i=>ring('V'+i)); ring('A',.65); }
  if (id==='E2' && view) { ring('A'); ring('H',.65); }
  if (id==='R03-p1') ring('V0');
  if (id==='O-p2') {
    for (const [key,text,x,y] of [['V2','ㄱ',64,119],['V0','ㄴ',267,108],['A','ㄷ',214,16]]) {
      label(key,text,mirror?312-x:x,y,[[mirror?312-x-(x<156?18:-18):x+(x<156?18:-18),y],p[key]]);
      ring(key);
    }
  }
  if (id==='R03-p2') {
    if (prism) label('Jl0','ㄱ',157,58,[[140,58],mid(p.V0,p.W0)]);
    else {
      label('l0','ㄴ',289,53,[[289,72],mid(p.A,p.V0)]);
      label('AH','ㄷ',175,91,[[192,91],mid(p.A,H)]);
    }
  }
  if (s) {
    if (prism) label('Jl0',g+' cm',132,61,[[132,81],mid(p.V0,p.W0)]);
    else {
      const x = pair?192:156-sign*81, y = (p.A[1]+H[1])/2;
      const dimColor = id==='C5' && !view ? accent : '#555F86';
      put(line([x,p.A[1]],[x,H[1]],dimColor,1.2,'data-dimension="AH"'));
      for (const k of [p.A,H]) put(line([x-4*sign,k[1]],[x+5*sign,k[1]],dimColor,1.2,'data-tick="AH"'));
      const hLabel = id==='R03-p5'?'? cm':h+' cm';
      label('AH',hLabel,pair?157:156-sign*121,pair?107:y,[[x-4*sign,y],[x,y]],id==='C5' && !view);
      const path = pair ? [[278,69],[278,92],mid(p.A,p.V0)] : [[156+sign*84,y-8],mid(p.A,p.V0)];
      label('l0',s+' cm',pair?278:156+sign*121,pair?48:y-8,path,id==='C5' && view);
    }
  }
  return {clips:clips.join(''),body:`<g data-model="${kind}">${layers.join('')}</g>`};
}

let sequence = 0;
export function pyramidSVG(figure, large=false, view=0) {
  const d = pyramidGeometry(figure,view), uid = 'pyramid-'+(++sequence);
  const drawings = d.models.map(m=>draw(d,m,uid,large));
  const stripe = (id,color) => `<pattern id="${uid}-${id}" width="7" height="7" patternUnits="userSpaceOnUse">
    <rect width="7" height="7" fill="#EEF0FF"/>
    <path d="M-1 1l2-2M0 7l7-7M6 8l2-2" stroke="${color}" stroke-width="1.6"/>
  </pattern>`;
  const dots = (id,color,size) => `<pattern id="${uid}-${id}" width="8" height="8" patternUnits="userSpaceOnUse">
    <rect width="8" height="8" fill="#FFF6DC"/><circle cx="4" cy="4" r="${size}" fill="${color}"/>
  </pattern>`;
  return `<svg class="pyramid-svg" viewBox="0 0 312 144" width="312" height="144" role="img"
    aria-labelledby="${uid}-title" aria-describedby="${uid}-desc" xmlns="http://www.w3.org/2000/svg">
    <title id="${uid}-title">${d.pair?'두 입체도형 가와 나':'입체도형의 겨냥도'}</title>
    <desc id="${uid}-desc">${describe(d)}</desc>
    <defs>${stripe('hatch','#8996D9')}${stripe('deep',accent)}
      ${dots('dots','#D5A94D',1.15)}${dots('dots-bold','#A0630C',1.6)}
      ${drawings.map(x=>x.clips).join('')}</defs>
    ${drawings.map(x=>x.body).join('')}
  </svg>`;
}
