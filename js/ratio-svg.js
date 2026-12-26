import { escape } from './ui.js';

const ink = '#1E2238', blue = '#4856B8', gold = '#925007';
const cream = '#FFF6DC', lilac = '#EDF0FF', slate = '#697399';
let nextId = 0;

function model(item) {
  const m = item.model;
  const valid = n => Number.isSafeInteger(n) && n > 0;
  const name = s => typeof s === 'string' && s.length > 0 && s.length <= 3;
  if (m && valid(m.x) && valid(m.y)) {
    if (m.kind === 'bars' && name(m.left) && name(m.right) && Math.max(m.x,m.y)<=99) return m;
    if (m.kind === 'part' && [4,5,8,10,20].includes(m.y) && m.x < m.y) return m;
    if (m.kind === 'grid' && m.y === 100 && m.x < m.y) return m;
  }
  throw new Error('비와 비율 그림의 수와 이름을 확인해 주세요.');
}

export function ratioViews(item) {
  const {kind} = model(item);
  if (item.figure==='a-C1') return ['두 양','짝짓기'];
  if (item.figure==='a-C2') return ['두 양','묶어 보기'];
  if (kind === 'bars') return ['두 양','기준 찾기'];
  return [kind === 'grid' ? '모눈 보기' : '전체 보기', '색칠한 칸'];
}

const text = (x,y,s,size,color=ink) =>
  `<text x="${x}" y="${y}" dy=".34em" text-anchor="middle" font-size="${size}"
    font-weight="700" letter-spacing="normal" fill="${color}">${escape(s)}</text>`;
const panel = (x,y,w,h,color) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${color}"/>`;

// The two bars share an origin and one scale. The dashed guide keeps the
// reference length visible when the short and long bars change places.
function bars({x,y,left,right},view,font,id,figure) {
  const unit = 160 / Math.max(x,y);
  const flowers = left==='빨강' && right==='하양';
  const upper = flowers ? '#B43148' : blue, lower = flowers ? ink : gold;
  const pair = figure==='a-C1', group = figure==='a-C2';
  const count = x/y;
  if ((pair && x<=y) || (group && !Number.isInteger(count))) throw new Error('구슬 묶음을 확인해 주세요.');
  const row = (n,name,top) => {
    const cy = top ? (view?24:36) : (view?69:96);
    const width = unit*n, color = top ? upper : lower;
    let ticks = '';
    for (let i=1;i<n;i++) {
      const u = 90 + i*unit;
      const thick = view && top && group && i%y===0;
      ticks += `<line x1="${u}" y1="${cy-12}" x2="${u}" y2="${cy+12}" stroke="${top?'white':lower}" stroke-width="${thick?5:1.2}"/>`;
    }
    return `<g data-bar="${top?'x':'y'}">
      ${text(42,cy,name,font)}
      <rect x="90" y="${cy-13}" width="${width}" height="26" rx="4" data-value="${n}"
        fill="${top?upper:'url(#'+id+'-dots)'}" stroke="${color}" stroke-width="1.6"/>
      ${ticks}${text(282,cy,n,font+3,color)}</g>`;
  };
  let body = `<defs><pattern id="${id}-dots" patternUnits="userSpaceOnUse" width="7" height="7">
    <rect width="7" height="7" fill="${flowers?'white':cream}"/><circle cx="3.5" cy="3.5" r="1.15" fill="${flowers?slate:'#E5AC47'}"/>
    </pattern></defs>` + row(x,left,true) + row(y,right,false);
  let desc = `위 막대는 ${left} ${x}칸, 아래 점무늬 막대는 ${right} ${y}칸이에요.`;
  if (view) {
    const end = 90 + y*unit;
    let caption = '기준량 · '+right+' '+y;
    if (pair) {
      caption = '짝이 없는 '+left+' '+(x-y)+'개';
      desc += ` 한 칸씩 짝지으면 위 막대 오른쪽에 ${x-y}칸이 남아요.`;
      body += `<line x1="${end+3}" y1="45" x2="250" y2="45" stroke="${gold}" stroke-width="3"/>`;
    } else if (group) {
      caption = y+'개씩 '+count+'묶음';
      desc += ` 위 막대는 ${y}칸씩 ${count}묶음이에요.`;
    } else desc += ` 기준량은 아래 막대의 ${y}칸이에요. 아래 막대 끝에 점선을 그었어요.`;
    body += `<line x1="${end}" y1="4" x2="${end}" y2="54" stroke="${ink}" stroke-width="2" stroke-dasharray="4 3"/>` +
      panel(38,95,236,36,cream) + text(156,113,caption,font,gold);
  }
  return {title:'두 양을 나타낸 막대',height:136,body,desc};
}

// A white diagonal in each marked cell distinguishes it independently of hue.
function cells({kind,x,y},view,font) {
  const grid = kind === 'grid', cols = grid || y===20 ? 10 : y;
  const rows = y/cols, pitch = grid ? 12 : Math.min(56,280/cols);
  const h = grid ? pitch : rows===2 ? 29 : 52;
  const gap = grid ? 0 : 5;
  const left = grid ? 12 : (312-cols*pitch)/2, top = grid ? 10 : 65;
  let body = '';
  for (let i=0;i<y;i++) {
    const a = left + (i%cols)*pitch + gap/2, b = top + Math.floor(i/cols)*h + gap/2;
    const w = pitch-gap, height = h-gap, marked = i<x;
    const stroke = grid && marked ? 'white' : marked ? blue : slate;
    body += `<rect data-cell="${i+1}" data-marked="${marked?'yes':'no'}" x="${a}" y="${b}"
      width="${w}" height="${height}" rx="${grid?0:4}" stroke="${stroke}"
      stroke-width="${grid?1:1.5}" fill="${marked?blue:'white'}"/>`;
    if (marked) {
      const pad = grid ? 3.5 : 6;
      body += `<line x1="${a+pad}" y1="${b+height-pad}" x2="${a+w-pad}" y2="${b+pad}"
        stroke="white" stroke-linecap="round" stroke-width="${grid?1.5:2.5}"/>`;
    }
  }
  const whole = '전체 '+y+'칸', filled = '색칠 '+x+'칸', empty = '빈칸 '+(y-x)+'칸';
  const lineCount = Math.floor(x/10), last = x%10;
  const grouped = (lineCount ? lineCount+'줄' : '') + (last ? (lineCount?'과 ':'')+last+'칸' : '');
  if (grid) {
    body += `<rect x="12" y="10" width="120" height="120" fill="none" stroke="${slate}" stroke-width="1.5"/>`;
    if (view) {
      body += text(222,25,'한 줄에 10칸',font) + text(222,69,grouped,font) +
        panel(150,94,144,39,lilac) + text(222,113,filled,font,blue);
    } else {
      body += panel(150,24,144,39,cream) + text(222,43,whole,font,gold) + text(222,93,filled,font,blue);
    }
  } else {
    body += panel(9,7,138,38,view?lilac:cream) + text(78,26,view?filled:whole,font,view?blue:gold) +
      text(234,26,view?empty:filled,font,view?ink:blue);
  }
  const desc = (grid ? '가로 열 칸, 세로 열 칸인 모눈판이에요. ' : '') +
    `전체 ${y}칸 중 왼쪽부터 ${x}칸을 빗금으로 표시했어요.` +
    (view ? (grid ? ` 표시한 칸은 ${grouped}이에요.` : ` 빈칸은 ${y-x}칸이에요.`) : '');
  return {title:grid?'백분율 모눈판':'전체 칸과 색칠한 칸',height:grid?140:130,body,desc};
}

export function ratioSVG(item,large=false,view=0) {
  const m = model(item), id = 'ratio-figure-'+(++nextId);
  if (view!==0 && view!==1) throw new Error('그림 단계를 확인해 주세요.');
  const draw = m.kind==='bars' ? bars : cells;
  const {title,height,body,desc} = draw(m,view,large?19:16,id,item.figure);
  return `<svg class="ratio-svg" xmlns="http://www.w3.org/2000/svg" width="312" height="${height}"
    viewBox="0 0 312 ${height}" role="img" aria-labelledby="${id}-title" aria-describedby="${id}-desc">
    <title id="${id}-title">${title}</title><desc id="${id}-desc">${escape(desc)}</desc>${body}</svg>`;
}
