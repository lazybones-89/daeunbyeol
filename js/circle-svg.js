import { circleModel } from './circle.js';
import { escape } from './ui.js';

const ink='#1E2238',blue='#4856B8',gold='#985100',cream='#FFF6DC',mist='#E9EDFF';
let serial=0;
const line=(x,y,x2,y2,part,stroke=ink,dash='')=>`<line data-part="${part}" x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="2" ${dash?'stroke-dasharray="'+dash+'"':''}/>`;
const disk=(cx,cy,r,part,fill=mist,stroke=blue)=>`<circle data-part="${part}" cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
const box=(x,y,w,h,part,fill='none',stroke=blue)=>`<rect data-part="${part}" x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`;
const label=(x,y,t,part)=>`<text data-part="${part}" x="${x}" y="${y}" text-anchor="middle" fill="${ink}" font-size="17" font-weight="700">${escape(t)}</text>`;
const path=(d,part,fill,stroke=blue)=>`<path data-part="${part}" d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round"/>`;
const which=q=>['halfLine','halfArea'].includes(q.op)?'반원':['quarterLine','quarterArea'].includes(q.op)?'사분원':'원';
function labels(q){
  const {given,circ}=circleModel(q),u=' '+q.lengthUnit;
  switch(q.measure){
    case 'diameter': return ['지름 '+given+u];
    case 'radius': return ['반지름 '+given+u];
    case 'round': return ['원주 '+circ+u];
    case 'both': return ['지름 '+given+u,'원주 '+circ+u];
    case 'square': return ['한 변 '+given+u];
    case 'radii': return ['큰 반지름 '+q.r+u,'작은 반지름 '+q.inner+u];
    case 'slices':return ['16조각','번갈아 붙이기'];
  }
}

function description(q){
  const notes=labels(q).join(', ')+'. ';
  switch(q.op){
    case 'straight':return notes+'원을 한 바퀴 두른 끈을 펼쳤어요. 지름을 세 번 이어도 조금 남아요.';
    case 'slices':return '원을 똑같이 나눈 16조각을 위아래로 번갈아 붙여 직사각형에 가깝게 만든 모습이에요.';
    case 'grid':return notes+'한 칸이 1 cm²인 모눈 위의 원이에요.';
    case 'squares':case 'bound':return notes+'안쪽 정사각형의 꼭짓점과 바깥쪽 정사각형의 각 변의 가운데가 원에 닿아요.';
    case 'cut':return notes+'네 변에 닿는 원을 오려 낸 정사각형이에요. 네 귀퉁이가 남았어요.';
    case 'ring':return notes+'중심이 같은 두 원 사이의 고리예요. 작은 원 안은 비었어요.';
    case 'halfLine':case 'halfArea':return notes+'원을 똑같이 둘로 나눈 반원이에요. 곧은 변의 가운데가 원의 중심이에요.';
    case 'quarterLine':case 'quarterArea':return notes+'원을 똑같이 넷으로 나눈 사분원이에요. 두 직선이 만나는 점이 원의 중심이에요.';
    case 'wheel':return notes+'바퀴 중앙을 가로지른 선이 지름이에요.';
    default:return notes+(q.measure==='round'?'테두리가 원주예요.':q.measure==='radius'?'중심에서 원 위까지 이은 선이 반지름이에요.':'중심을 지나 양 끝을 이은 선이 지름이에요.');
  }
}

function slices(){
  // Congruent circular pieces, each with the same chord and arc radius.
  const radius=42,angle=2*Math.acos(-1)/16,w=2*radius*Math.sin(angle/2),h=radius*Math.cos(angle/2);
  const point=t=>[52+radius*Math.cos(t),61+radius*Math.sin(t)].join(' ');
  let out='';
  for(let i=0;i<16;i++){
    const fill=i%2?cream:mist;
    out+=path(`M52 61 L${point(i*angle)} A42 42 0 0 1 ${point((i+1)*angle)} Z`,'sector',fill);
    const x=145+(i+1)*w/2,y=61+(i%2?-h:h)/2,y2=122-y;
    out+=path(`M${x} ${y} L${x-w/2} ${y2} A42 42 0 0 ${i%2?0:1} ${x+w/2} ${y2} Z`,'tile',fill);
  }
  return out+path('M105 61 H130 M123 54 L130 61 L123 68','arrow','none',ink);
}
function drawing(q){
  const t=labels(q);
  if(q.op==='slices')return slices()+label(52,134,t[0],'pieces')+label(215,134,t[1],'action');
  if(q.op==='straight'){
    const diameter=64, len=q.pi*diameter;
    return disk(68,49,32,'outline')+line(36,49,100,49,'diameter')+
      label(207,51,t[0],'length')+label(207,90,'펼친 원주','strip')+
      box(56,115,len,14,'tape',cream)+[1,2,3].map(i=>line(56+i*diameter,115,56+i*diameter,129,'tick',ink)).join('');
  }
  const dia=104,x=72,y=72,R=52;
  const marker=()=>disk(x,y,2,'center',ink,ink);
  const rLine=()=>line(x,y,x+R,y,'radius',gold)+marker();
  let shape='';
  if (which(q)==='반원'){
    shape=path('M16 92 A56 56 0 0 1 128 92 Z','half',mist)+line(72,92,128,92,'radius',gold)+disk(72,92,2,'center',ink,ink);
  } else if(which(q)==='사분원'){
    shape=path('M27 119 L27 23 A96 96 0 0 1 123 119 Z','quarter',mist)+line(27,119,123,119,'radius',gold)+disk(27,119,2,'center',ink,ink);
  } else if(q.op==='ring'){
    const rr=R*q.inner/q.r;
    shape=disk(x,y,R,'outline',cream)+disk(x,y,rr,'hole','#fff')+
      line(x,y,x,y-R,'radius',gold)+line(x,y,x+rr,y,'inner',ink,'4 2')+marker();
  } else if(q.op==='cut'){
    shape=box(20,20,dia,dia,'square',cream)+disk(x,y,R,'outline','#fff');
  } else if(q.op==='grid'){
    shape=disk(x,y,R,'outline');
    for(let i=0;i<=6;i++){
      const s=i*dia/6;
      shape+=line(20+s,20,20+s,124,'grid','#AAB3E3')+line(20,20+s,124,20+s,'grid','#AAB3E3');
    }
    shape+=disk(x,y,R,'boundary','none')+rLine();
  } else if(['squares','bound'].includes(q.op)){
    shape=box(20,20,dia,dia,'square')+disk(x,y,R,'outline')+
      path('M72 20 L124 72 L72 124 L20 72 Z','inside',cream)+rLine();
  } else {
    shape=disk(x,y,R,'outline',q.measure==='round'?cream:mist);
    if(q.measure==='diameter'||q.measure==='both')shape+=line(20,y,124,y,'diameter',gold)+marker();
    if(q.measure==='radius')shape+=rLine();
    if(q.op==='wheel')shape+=line(14,124,130,124,'floor');
  }
  return shape+label(219,t.length===1?78:55,t[0],'length')+(t[1]?label(219,99,t[1],'second'):'');
}
export function circleDescription(q){return description(q);}
export function circleSvg(q){
  const id='ci-figure-'+(++serial);
  const subject=({cut:'정사각형 속 원',ring:'고리',slices:'원을 잘라 붙이는 방법'})[q.op]||which(q);
  return `<svg class="circle-svg" xmlns="http://www.w3.org/2000/svg" width="312" height="144" viewBox="0 0 312 144"
    role="img" aria-labelledby="${id}-title" aria-describedby="${id}-desc">
    <title id="${id}-title">${subject} 그림</title>
    <desc id="${id}-desc">${escape(description(q))}</desc>
    ${drawing(q)}
  </svg>`;
}
