import { gcd } from './fraction.js';
import { josa } from './josa.js';
import { escape } from './ui.js';

const ink='#1E2238', blue='#4856B8';
const x0=74, length=226, height=26;
const round=x=>Number(x.toFixed(6));
let sequence=0;

function invalid() { throw new Error('분수 막대의 두 양을 확인해 주세요.'); }

// Keep the written denominator. A strip for 4/6 must have six original cells.
function amount(s) {
  if (typeof s!=='string') invalid();
  const parts=/^(?:([1-9]\d*) )?([1-9]\d*)(?:\/([1-9]\d*))?$/.exec(s);
  if (!parts) invalid();
  const w=Number(parts[1]||0), n=Number(parts[2]), d=Number(parts[3]||1);
  if (w && n>=d) invalid();
  return {n:w*d+n,d,spoken:(w?w+josa(w,'과 ','와 '):'')+(d===1?String(n):d+'분의 '+n)};
}

function layout(item) {
  const left=amount(item?.model?.left), right=amount(item?.model?.right);
  const common=left.d*right.d/gcd(left.d,right.d);
  const wholes=Math.ceil(Math.max(left.n/left.d,right.n/right.d));
  const cells=common*wholes;
  if (right.n%right.d===0 || !Number.isSafeInteger(cells) || cells>60) invalid();
  return {left,right,common,wholes,cells,travel:item.figure==='c-C5'};
}

function describe({left,right,wholes,travel}) {
  const start=travel
    ? '위 막대에서 빗금 친 부분은 걸은 거리 '+left.spoken+' km입니다. '+
      '아래 막대에서 점무늬를 칠하고 묶은 부분은 걸린 시간 '+right.spoken+'시간입니다.'
    : '위 막대에서 빗금 친 부분은 처음 양 '+left.spoken+'입니다. '+
    '아래 막대에서 점무늬를 칠하고 묶은 부분은 한 묶음 '+right.spoken+'입니다.';
  const unit=travel
    ? ' 굵은 선까지의 길이는 위에서는 1 km, 아래에서는 1시간을 나타내요.'
    : wholes>1?' 굵게 표시한 선이 한 단위의 경계예요.':' 두 막대 전체의 길이는 각각 1이에요.';
  return start+unit+(left.d!==right.d?' 실선으로 나눈 칸을 점선으로 더 잘게 나누어 두 막대의 칸 크기를 맞췄어요.':'');
}

export function fracdivDescription(item) {
  return describe(layout(item));
}

function patterns(id) {
  return `<defs>
    <pattern id="${id}-0" width="8" height="8" patternUnits="userSpaceOnUse">
      <rect width="8" height="8" fill="#DDE2FF"/>
      <path d="M-1 1L1 -1M-1 9L9 -1M7 9L9 7" stroke="#808ED9" stroke-width="1.7"/>
    </pattern>
    <pattern id="${id}-1" width="8" height="8" patternUnits="userSpaceOnUse">
      <rect width="8" height="8" fill="#FFF6DC"/>
      <circle cx="4" cy="4" r="1.6" fill="#D98E1F"/>
    </pattern>
  </defs>`;
}

function strip(id,model,index,size) {
  const {left,right,common,cells}=model;
  const value=index?right:left, step=common/value.d, filled=value.n*step;
  const y=index?63:11;
  const x=i=>round(x0+i*length/cells);
  const caption=(model.travel?['거리','시간']:['처음 양','한 묶음'])[index];
  let body=`<g data-row="${index}"><text x="34.5" y="${y+height/2}" dy=".34em" text-anchor="middle"
    font-size="${size}" font-weight="700" fill="${ink}" letter-spacing="normal">${caption}</text>`;
  for(let i=0;i<cells;i++) {
    const color=i<filled?'url(#'+id+'-'+index+')':'#F7F8FC';
    body+=`<rect data-cell="${i}" data-filled="${Number(i<filled)}" x="${x(i)}" y="${y}" width="${round(length/cells)}" height="${height}" fill="${color}"/>`;
  }
  // Dashed lines introduce the smaller equal parts without losing the
  // original partition. Full unit boundaries project above both strips.
  for(let i=1;i<cells;i++) {
    const whole=i%common===0, fine=i%step!==0;
    const kind=whole?'whole':fine?'fine':'original';
    body+=`<line data-cut="${i}" data-kind="${kind}" x1="${x(i)}" x2="${x(i)}" y1="${y-(whole?5:0)}" y2="${y+height}"
      stroke="${fine?'#556181':ink}" stroke-width="${whole?2.6:fine?1:1.45}"${fine?' stroke-dasharray="3 2"':''}/>`;
  }
  body+=`<rect data-frame="${index}" x="${x0}" y="${y}" width="${length}" height="${height}" fill="none" stroke="${ink}" stroke-width="1.8"/>`;
  if (index) {
    const end=x(filled);
    body+=`<polyline data-group="1" points="${x0},93 ${x0},100 ${end},100 ${end},93" stroke="${blue}" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  return body+'</g>';
}

// Never read the quotient or a hidden answer from the problem.
export function fracdivSVG(item,large=false) {
  const model=layout(item),id='fd-strip-'+(++sequence),size=large?17:15;
  return `<svg class="fracdiv-svg" xmlns="http://www.w3.org/2000/svg" width="312" height="108" viewBox="0 0 312 108"
    role="img" aria-labelledby="${id}-title" aria-describedby="${id}-desc">
    <title id="${id}-title">${model.travel?'걸은 거리와 걸린 시간을':'처음 양과 한 묶음을'} 나타낸 분수 막대</title>
    <desc id="${id}-desc">${escape(describe(model))}</desc>
    ${patterns(id)}${strip(id,model,0,size)}${strip(id,model,1,size)}
  </svg>`;
}
