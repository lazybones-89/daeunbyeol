import { escape } from './ui.js';

const ink='#1E2238', blue='#4856B8';
const sum=xs=>xs.reduce((s,x)=>s+x,0);
const seq=n=>Array.from({length:n},(_,i)=>i);
const names={top:'위',front:'앞',side:'옆'};
let serial=0;

// Rows run from the back to the front. In a right-side view the front is
// on the left. A side or front cell is filled from the floor upwards.
export function spaceModel(heights) {
  const high=Math.max(...heights.flat());
  const front=heights[0].map((_,c)=>Math.max(...heights.map(row=>row[c])));
  const side=heights.map(row=>Math.max(...row)).reverse();
  const profile=h=>seq(high).map(i=>h.map(n=>Number(n>=high-i)));
  const layers=seq(high).map(i=>heights.map(row=>row.map(h=>Number(h>i))));
  return {heights,high,layers,front,side,views:{top:layers[0],front:profile(front),side:profile(side)},
    counts:layers.map(layer=>sum(layer.flat())), total:sum(heights.flat())};
}

export function rotateStack(h,turn) {
  // Rotate clockwise as seen from above, keeping the viewer stationary.
  while (turn-->0) h=h[0].map((_,i)=>h.map(row=>row[i]).reverse());
  return h;
}

const label=(x,y,t)=>`<text x="${x}" y="${y+5}" font-size="14" font-weight="700" text-anchor="middle" fill="${ink}">${escape(t)}</text>`;

function grid(values,cx,cy,size,numbered=false) {
  const x0=cx-values[0].length*size/2, y0=cy-values.length*size/2;
  const rows=values.map((row,r)=>row.map((n,c)=>{
    const x=x0+c*size, y=y0+r*size;
    const fill=!n?'#fff':numbered?'#FFF6DC':'#99A8FF';
    return `<rect x="${x}" y="${y}" width="${size}" height="${size}" stroke="${blue}" stroke-width="1.25" fill="${fill}"/>`+
      (n && numbered ? label(x+size/2,y+size/2,n) : '');
  }).join('')).join('');
  return `<g data-grid="${numbered?'numbers':'cells'}">${rows}</g>`;
}

// Project the three positive axes at equal scale. Increasing c, r or z
// moves a cube towards the observer, so a nearer cube always paints last.
// Neighbours sharing a face never leave an internal edge in the picture.
function iso(h,cx,cy,w,height) {
  const cubes=[];
  h.forEach((row,r)=>row.forEach((n,c)=>{
    for (let z=0;z<n;z++) cubes.push({r,c,z});
  }));
  const depth=({r,c,z})=>r+c+z;
  cubes.sort((a,b)=>depth(a)-depth(b) || a.z-b.z || a.r-b.r);
  const X=cubes.map(({r,c})=>c-r), Y=cubes.map(({r,c,z})=>(c+r)/2-z);
  const left=Math.min(...X)-1, right=Math.max(...X)+1;
  const top=Math.min(...Y)-1, bottom=Math.max(...Y)+1;
  const unit=Math.min(w/((right-left)*Math.sqrt(3)/2),height/(bottom-top));
  const project=(c,r,z)=>[
    (cx+(c-r-(left+right)/2)*unit*Math.sqrt(3)/2).toFixed(3),
    (cy+(c+r-2*z-top-bottom)*unit/2).toFixed(3)
  ].join(',');
  const face=(points,fill)=>`<polygon points="${points.join(' ')}" fill="${fill}"/>`;
  const body=cubes.map(({r,c,z})=>{
    const back=project(c,r,z+1), far=project(c+1,r,z+1);
    const near=project(c,r+1,z+1), middle=project(c+1,r+1,z+1);
    const base=project(c+1,r+1,z);
    const up=h[r][c]===z+1 ? face([back,far,middle,near],'#FFF6DC') : '';
    const front=(h[r+1]?.[c]??0)<=z ? face([near,middle,base,project(c,r+1,z)],'#D9DFFF') : '';
    const side=(h[r][c+1]??0)<=z ? face([middle,far,project(c+1,r,z),base],'#94A4F4') : '';
    return `<g data-cube="${r},${c},${z}">${up}${front}${side}</g>`;
  }).join('');
  return `<g data-iso="" stroke="${blue}" stroke-width="1.3" stroke-linejoin="round">${body}</g>`;
}

function panels(q) {
  const {heights:h,views,layers}=spaceModel(q.heights);
  const numbers=(x=156)=>grid(h,x,66,42,true)+label(x,150,'위에서 본 높이');
  const block=()=>iso(h,80,68,139,118)+label(45,150,'앞')+label(115,150,'옆');
  const many=(parts)=>parts.map(([title,g],i)=>{
    const span=312/parts.length, x=(i+.5)*span;
    return grid(g,x,68,Math.min(36,Math.floor((span-18)/g[0].length)))+label(x,150,title);
  }).join('');
  switch(q.op) {
    case 'direction': return block()+grid(views[q.target],234,68,34)+label(234,150,'어느 쪽?');
    case 'hidden': case 'floors': case 'cells': case 'guide': return block()+numbers(235);
    case 'stack': return many(layers.map((g,i)=>[(i+1)+'층',g]));
    case 'min': case 'max': case 'views':
      return many(Object.entries(views).map(([v,g])=>[names[v],g]));
    case 'view': return numbers(82)+q.options.map(({view,label:t},i)=>
      label(191,30+i*54,t)+grid(views[view],252,30+i*54,16)).join('');
    case 'solid': {
      const clues=layers.map((g,i)=>label(70+i*147,35,(i+1)+'층')+grid(g,121+i*147,35,24)).join('');
      return clues+q.options.map(({turn,label:t},i)=>
        iso(rotateStack(h,turn),52+i*104,97,85,56)+label(52+i*104,150,t)).join('');
    }
    case 'join': return [0,1].map(i=>grid(h.map(row=>i?row.slice(q.cut):row.slice(0,q.cut)),
      78+i*156,68,44,true)+label(78+i*156,150,i?'오른쪽 조각':'왼쪽 조각')).join('');
    default: return numbers();
  }
}

// Describe only the givens. A count, a hidden direction, the identity
// of a correct option and a solution to an extremum are never announced.
export function spaceDescription(q) {
  const {heights:h,views,layers}=spaceModel(q.heights);
  const rows=g=>g.map(row=>row.map(n=>n || '빈칸').join(' ')).join(', ');
  const marks=g=>g.map(row=>row.map(n=>n?'■':'□').join('')).join(', ');
  const stack='앞은 그림의 왼쪽 아래, 옆은 오른쪽 아래예요. 뒤에서 앞 순으로 각 자리의 높이는 '+rows(h)+'.';
  const plain='위에서 본 높이예요. 뒤에서 앞 순으로 '+rows(h)+'.';
  const guide='채운 칸은 ■, 빈칸은 □예요. 위 줄부터 읽어요. ';
  switch(q.op) {
    case 'direction': return stack+' '+guide+'물음표 그림은 '+marks(views[q.target])+'.';
    case 'hidden': case 'floors': case 'cells': case 'guide': return stack;
    case 'stack': case 'solid':
      return guide+layers.map((g,i)=>(i+1)+'층은 '+marks(g)+'.').join(' ')+
        (q.op==='solid'?' 각 보기의 자리별 높이를 뒷줄부터 읽어요. '+q.options.map(o=>o.label+' '+rows(rotateStack(h,o.turn))+'.').join(' '):'');
    case 'min': case 'max': case 'views':
      return guide+Object.entries(views).map(([v,g])=>names[v]+' '+marks(g)+'.').join(' ');
    case 'view': return plain+' '+guide+q.options.map(o=>o.label+' '+marks(views[o.view])+'.').join(' ');
    case 'join': return '두 조각의 높이를 뒷줄부터 읽어요. 왼쪽 조각 '+rows(h.map(row=>row.slice(0,q.cut)))+
      '. 오른쪽 조각 '+rows(h.map(row=>row.slice(q.cut)))+'.';
    default: return plain;
  }
}

export function spaceSvg(q) {
  const id='space-'+(++serial);
  return `<svg class="space-svg" xmlns="http://www.w3.org/2000/svg" width="312" height="168" viewBox="0 0 312 168"
    role="img" aria-labelledby="${id}-title" aria-describedby="${id}-desc">
    <title id="${id}-title">쌓기나무로 만든 모양</title>
    <desc id="${id}-desc">${escape(spaceDescription(q))}</desc>
    ${panels(q)}
  </svg>`;
}
