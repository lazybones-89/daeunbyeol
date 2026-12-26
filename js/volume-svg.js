import { escape } from './ui.js';

const ink='#1E2238', blue='#4856B8', cream='#FFF6DC';
const round=n=>Number(n.toFixed(7));
const points=list=>list.map(p=>p.map(round).join(',')).join(' ');
const line=([x,y],[u,v],detail,color=ink,width=1.8)=>
  `<line x1="${round(x)}" y1="${round(y)}" x2="${round(u)}" y2="${round(v)}" stroke="${color}" stroke-width="${width}" ${detail}/>`;
const guide=(...path)=>`<polyline points="${points(path)}" fill="none" stroke="${blue}" stroke-width="1.3" stroke-linejoin="round"/>`;
const label=(x,y,s,font,color=ink,attrs='')=>
  `<text x="${round(x)}" y="${round(y)}" text-anchor="middle" dy=".34em" font-size="${font}" font-weight="700" fill="${color}" letter-spacing="normal" ${attrs}>${escape(s)}</text>`;
let serial=0;

function checked(item) {
  const m=item?.model;
  const dims=a=>Array.isArray(a) && a.length===3 && a.every(n=>Number.isInteger(n) && n>0 && n<=99);
  if (!m || !['blocks','box','net','compare','double'].includes(m.kind) ||
      !['cm','m'].includes(m.unit) || !dims(m.dims) ||
      (m.hide!==undefined && (m.kind!=='box' || m.hide!==2)) ||
      (m.kind==='blocks' && (m.unit!=='cm' || m.dims.some((n,i)=>n>[6,4,4][i]))) ||
      (['compare','double'].includes(m.kind) ? !dims(m.second) : m.second!==undefined) ||
      (m.kind==='double' && !m.second.every((n,i)=>n===2*m.dims[i])))
    throw new Error('입체도형의 길이와 단위를 확인해 주세요.');
  return m;
}

const titles={blocks:'쌓기나무',box:'상자의 세 모서리',net:'상자의 전개도',compare:'두 상자',double:'크기가 달라진 상자'};
const names=kind=>kind==='compare'?['가','나']:['처음','나중'];
const measure=(m,dims,i)=>(i===m.hide?'?':dims[i])+' '+m.unit;
const dimension=(m,dims,i,x,y,font)=>label(x,y,measure(m,dims,i),font,ink,`data-dim="${i}"`);

// Both representations omit the hidden length, including after grading.
export function volumeDescription(item) {
  const m=checked(item);
  const lengths=dims=>['가로','세로','높이'].map((name,i)=>name+' '+measure(m,dims,i)).join(', ')+'.';
  if (m.second) return names(m.kind).map((name,i)=>name+' 상자. '+lengths(i?m.second:m.dims)).join(' ');
  if (m.kind==='net') return lengths(m.dims)+' 가운데 줄은 왼쪽부터 왼쪽 면, 앞면, 오른쪽 면, 뒷면이에요. 앞면의 위아래에 빗금 친 면이 붙어 있어요. 점선은 접는 선이에요.';
  if (m.kind==='blocks') return lengths(m.dims)+' 한 모서리가 1 cm인 쌓기나무를 빈틈없이 쌓았어요. 겉의 칸은 쌓기나무 한 면씩이에요.';
  return lengths(m.dims)+' 보이지 않는 모서리는 점선이에요.'+(m.hide===2?' 높이는 물음표로 표시했어요.':'');
}

function patterns(id) {
  const tiles=[
    [cream,'<circle cx="4" cy="4" r="1.25" fill="#DDA54A"/>'],
    ['#C6F0EA','<path d="M0 4H8" stroke="#74BBB1" stroke-width="1.3"/>'],
    ['#E4E8FF','<path d="M-1 1L1 -1M-1 9L9 -1M7 9L9 7" stroke="#9FADEA" stroke-width="1.45"/>']
  ];
  return '<defs>'+tiles.map(([bg,mark],i)=>
    `<pattern id="${id}-p${i}" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${bg}"/>${mark}</pattern>`
  ).join('')+'</defs>';
}
const paint=(id,i)=>'url(#'+id+'-p'+i+')';

// Four sides in a row. The upper and lower flaps hinge on the front.
// Every cut edge is solid and each shared fold is drawn only once.
function net(m,id,font) {
  const [w,d,h]=m.dims;
  const scale=Math.min(152/(2*(w+d)),114/(2*d+h));
  const W=w*scale,D=d*scale,H=h*scale;
  const x=156-(W+D),y=63-H/2,F=x+D;
  let body='<g data-part="0">';
  const face=(name,pattern,x,y,width,height)=>
    `<rect data-face="${name}" x="${round(x)}" y="${round(y)}" width="${round(width)}" height="${round(height)}" fill="${paint(id,pattern)}"/>`;
  body+=face('left',1,x,y,D,H)+face('front',0,F,y,W,H)+face('right',1,F+W,y,D,H)+
    face('back',0,F+W+D,y,W,H)+face('top',2,F,y-D,W,D)+face('bottom',2,F,y+H,W,D);
  const end=x+2*(W+D);
  body+=line([x,y],[x,y+H],'')+line([end,y],[end,y+H],'');
  const hinge=(a,b)=>line(a,b,'data-fold="true" stroke-dasharray="4 3"',blue,1.7);
  for (const u of [F,F+W,F+W+D]) body+=hinge([u,y],[u,y+H]);
  for (const [v,t] of [[y,y-D],[y+H,y+H+D]]) {
    body+=hinge([F,v],[F+W,v]);
    const rim=[[x,v],[F,v],[F,t],[F+W,t],[F+W,v],[end,v]];
    body+=`<polyline points="${points(rim)}" fill="none" stroke="${ink}" stroke-width="1.8"/>`;
  }
  const tabY=y-D/2, depthY=Math.max(19,tabY), cx=F+W/2;
  body+=guide([73,63],[x,63])+guide([239,depthY],[end+1,tabY],[F+W,tabY]);
  if (y+H+D<115) body+=guide([cx,y+H+D],[cx,119]);
  body+=dimension(m,m.dims,0,cx,146,font)+dimension(m,m.dims,1,277,depthY,font)+
    dimension(m,m.dims,2,35,63,font);
  return body+'</g>';
}

// The front face is true to scale. A step towards the back projects
// right and up, so the three concealed edges meet behind the front.
const span=([w,d,h])=>[w+.48*d,h+.36*d];
const fit=(dims,width,height)=>Math.min(...span(dims).map((n,i)=>(i?height:width)/n));
function solid(dims,id,x,y,s,blocks,mini) {
  const [w,d,h]=dims;
  const point=(a,b,c)=>[x+s*(a+.48*b),y-s*(c+.36*b)];
  const [A,B,C,D,E,F,G,H]=[
    point(0,0,0),point(w,0,0),point(w,d,0),point(0,d,0),
    point(0,0,h),point(w,0,h),point(w,d,h),point(0,d,h)
  ];
  const face=(name,i,corners)=>
    `<polygon data-face="${name}" points="${points(corners)}" fill="${paint(id,i)}" fill-opacity="${blocks ? 0.48 : 1}"/>`;
  let body=face('front',0,[A,B,F,E])+face('right',1,[B,C,G,F])+face('top',2,[E,F,G,H]);
  if (blocks) {
    const grid=(axis,p,q)=>line(p,q,`data-grid="${axis}"`,'#485074',1.4);
    for (let i=1;i<w;i++)
      body+=grid(0,point(i,0,0),point(i,0,h))+grid(0,point(i,0,h),point(i,d,h));
    for (let i=1;i<d;i++)
      body+=grid(1,point(w,i,0),point(w,i,h))+grid(1,point(w,i,h),point(0,i,h));
    for (let i=1;i<h;i++)
      body+=grid(2,point(0,0,i),point(w,0,i))+grid(2,point(w,0,i),point(w,d,i));
  }
  const edges=[[A,B],[B,C],[A,E],[B,F],[C,G],[E,F],[F,G],[G,H],[H,E],[A,D],[D,C],[D,H]];
  edges.forEach(([p,q],i)=>{
    const hidden=i>=9;
    body+=line(p,q,`data-edge="${i}"`+(hidden?` data-hidden="true" stroke-dasharray="${mini?'2 2':'5 4'}"`:''),
      hidden?'#555D80':ink,hidden?(mini?1:1.5):(mini?1.4:2));
  });
  return body;
}

function box(m,id,font) {
  const blocks=m.kind==='blocks';
  // The sketch for an unknown height must be independent of the answer.
  const dims=m.dims.map((n,i)=>i===m.hide?3.5:n);
  const [w,d,h]=dims, s=fit(dims,152,112), [width,height]=span(dims);
  const x=156-s*width/2,y=64+s*height/2;
  const count=blocks?` data-cubes="${w*d*h}"`:'';
  const mid=y-h*s/2, cx=x+w*s/2;
  return `<g data-part="0"${count}>`+solid(dims,id,x,y,s,blocks,false)+
    guide([73,mid],[x,mid])+guide([239,y],[x+s*width+5,y],[x+s*(w+.24*d),y-.18*d*s])+
    (y<115?guide([cx,y],[cx,119]):'')+
    dimension(m,dims,0,cx,146,font)+dimension(m,dims,1,277,y,font)+
    dimension(m,dims,2,35,mid,font)+'</g>';
}

// Both boxes use one common scale. Dimension columns keep their labels
// legible regardless of how short any one projected edge becomes.
function pair(m,id,font) {
  const rows=[m.dims,m.second];
  const scale=Math.min(...rows.map(d=>fit(d,58,52)));
  const centers=[150,213,276];
  let body=['가로','세로','높이'].map((v,i)=>label(centers[i],18,v,font,blue)).join('');
  rows.forEach((dims,i)=>{
    const [w,h]=span(dims), y=i?134:69;
    body+=`<g data-part="${i}">`+label(24,y,names(m.kind)[i],font,blue)+
      solid(dims,id,82-scale*w/2,y+scale*h/2,scale,false,true)+
      centers.map((cx,j)=>dimension(m,dims,j,cx,y,font)).join('')+'</g>';
  });
  return body;
}

export function volumeSVG(item,large=false) {
  const m=checked(item), font=large?17:15, id='volume-'+(++serial);
  const body=m.kind==='net'?net(m,id,font):m.second?pair(m,id,font):box(m,id,font);
  return `<svg class="volume-svg" xmlns="http://www.w3.org/2000/svg" width="312" height="166" viewBox="0 0 312 166"
    role="img" aria-labelledby="${id}-title" aria-describedby="${id}-desc" stroke-linejoin="round">
    <title id="${id}-title">${titles[m.kind]}</title><desc id="${id}-desc">${escape(volumeDescription(item))}</desc>
    ${patterns(id)}${body}
  </svg>`;
}
