// All positions below are in a 312px-wide drawing. The divisor never moves
// when a number is extended with zeros. Each redraw gets its own accessible IDs.
const ink = '#1E2238', indigo = '#4856B8', gold = '#925007';
const cream = '#FFF6DC', lilac = '#EEF0FF', slate = '#515C80';
let sequence = 0;

function division(item) {
  const x = item.dividend, d = item.divisor;
  if (!/^(?:0|[1-9]\d?)(?:\.\d{1,2})?$/.test(x) || !Number.isInteger(d) || d < 2 || d > 9)
    throw new Error('세로셈에 들어갈 수를 확인해 주세요.');
  const [whole, decimal = ''] = String(x).split('.');
  const hundredths = Number(whole + decimal.padEnd(2,'0'));
  if (hundredths % d) throw new Error('그림의 몫을 확인해 주세요.');
  const q = String(hundredths / d).padStart(3,'0');
  const quotient = (q.slice(0,-2) + '.' + q.slice(-2)).replace(/0+$/,'').replace(/\.$/,'');
  return {x:String(x), d, quotient};
}

// Drawing primitives only receive internal labels and validated numbers.
const rect = (x,y,w,h,fill,r=7,attrs='') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${attrs}/>`;
const line = (x,y,u,v,color=ink,width=2,attrs='') =>
  `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="${width}" ${attrs}/>`;
const arrow = (x,y,bottom) =>
  line(x,y,x,bottom,indigo) +
  `<polyline points="${x-5},${bottom-6} ${x},${bottom} ${x+5},${bottom-6}" fill="none" stroke="${indigo}" stroke-width="2"/>`;
const text = (x,y,label,size,color=ink,attrs='') =>
  `<text x="${x}" y="${y}" dy=".34em" text-anchor="middle" font-size="${size}" letter-spacing="normal" font-weight="700" fill="${color}" ${attrs}>${label}</text>`;

// A and B have a single whole digit. C-E1 also uses the tens column.
const keys = ['tens','units','tenths','hundredths'];
function row(role, number, y, size, {compact=false, markZero=false, original=number}={}) {
  const [whole, decimal=''] = number.split('.');
  const cols = compact ? [null,219,273] : [92,132,196,244];
  const point = compact ? 246 : 164;
  const body = [...(whole+decimal)].map((digit,i) => {
    const col = 2 - whole.length + i;
    const appended = col>=2 && col-2 >= (original.split('.')[1]?.length || 0);
    const x = cols[col], focus = (markZero && digit==='0') || appended;
    const shade = focus ? rect(x-15,y-17,30,34,cream,8) : '';
    const mark = appended ? line(x-10,y+24,x+10,y+24,gold,2,'data-added="zero"') : '';
    return shade + mark + text(x,y,digit,size,focus?gold:role==='quotient'?indigo:ink,
      `data-digit="${keys[col]}"` + (focus?' font-style="italic"':''));
  }).join('');
  const dot = decimal ? `<circle data-point="${role}" cx="${point}" cy="${y+6}" r="3" fill="${indigo}"/>` : '';
  return `<g data-row="${role}">${body}${dot}</g>`;
}

function vertical(item, view, font, digit) {
  const {x,d,quotient} = division(item);
  const id = item.figure || '', example = id.includes('-E');
  const staged = id==='a-E1' || id==='a-E2';
  const done = example ? view >= (staged ? 4 : 3) : view===1;
  const align = id==='a-C3' && done;
  const hundreds = id==='a-C5';
  const height = staged && view ? (view===3?122:120) : align ? 126 : hundreds ? 136 : 100;
  const tens = x.split('.')[0].length>1;
  const divider = tens ? 65 : 102, left = tens ? 33 : 70;
  let partial = '', note = '', count = '', place = '';
  if (staged && view) {
    const first = id==='a-E1';
    if (view===4) note = first?'24 − 24 = 0':'16 − 16 = 0';
    else {
      partial = first || view===1 ? '1' : '1.4';
      if (view===3) {
        count = first?'24':'16';
        place = first?'0.1':'0.01';
      } else {
        note = first?'6 − 4 = 2':view===1?'5 − 4 = 1':'17 − 16 = 1';
      }
    }
  }
  const places = done ? (quotient.split('.')[1]?.length || 0) : 0;
  const [a,b=''] = x.split('.');
  const shown = b.length<places ? a+'.'+b.padEnd(places,'0') : x;
  const markZero = id.startsWith('b-') || !id;
  let body = '';
  if (align) {
    body += rect(150,1,28,83,cream,10);
    for (const y of [7,48]) body += line(177,y,177,y+27,indigo,1.6,'stroke-dasharray="4 3"');
  }
  body += line(divider,41,276,41,ink,2,'data-bar="roof"') +
    line(divider,40,divider,82) +
    `<g data-row="divisor">${text(left,67,d,digit)}</g>` +
    row('dividend',shown,67,digit,{original:x});
  if (done || partial) body += row('quotient',done?quotient:partial,19,digit,{markZero});
  let desc = `나누는 수 ${d}, 안쪽 수 ${x}. `;
  if (done) {
    if (shown!==x) desc += `끝에 0을 붙인 수는 ${shown}이에요. `;
    desc += `위에 쓴 몫은 ${quotient}입니다.`;
    if (align) desc += ' 두 소수점이 같은 세로줄에 있어요.';
  } else if (partial) desc += `위에는 지금까지 구한 ${partial}만 적었어요.`;
  else desc += '위쪽은 비어 있어요.';
  if (note) {
    body += rect(52,86,208,34,lilac,9) + text(156,105,note,font,indigo);
    desc += ' '+note+'.';
  }
  if (align) {
    body += rect(15,89,134,35,lilac) + rect(163,89,134,35,cream) +
      text(82,106,'8 − 8 = 0',font,indigo) + text(230,106,'2 − 2 = 0',font,gold);
  }
  if (hundreds) {
    count = '14';
    place = '0.01';
  }
  if (count) {
    const x1 = place==='0.1'?132:196, x2 = place==='0.1'?196:244;
    const y = hundreds?111:106;
    body += rect(x1-17,y-17,x2-x1+34,34,cream) +
      text(x1,y,count[0],digit,gold) + text(x2,y,count[1],digit,gold) +
      text(x1-70,y,place+'의 개수',font,slate);
    desc += ` 지금 나눌 ${place}은 모두 ${count}개예요.`;
  }
  return {title:'나눗셈 세로셈',height,body,desc};
}

// A ten-cell strip has the same width before and after exchanging one unit.
function strip(x,y,n,{split=true,changed=false}={}) {
  const w = n*10, color = changed?indigo:slate;
  let body = rect(x,y,w,18,changed?lilac:cream,3,
    `stroke="${color}" stroke-width="1.5"`+(changed?' stroke-dasharray="4 3"':''));
  if (split) for(let col=1;col<n;col++) body += line(x+col*10,y+1,x+col*10,y+17,color,1);
  return body;
}

function ribbon(view,font) {
  let body = text(156,18,'한 칸은 0.1 m',font,indigo);
  for (const [i,extra] of (view?[1,1]:[0,2]).entries()) {
    const y = 45+i*39;
    if (view) body += rect(15,y-8,282,34,lilac,9);
    body += strip(34,y,10) + strip(146,y,10);
    if (extra) body += strip(258,y,extra);
  }
  const desc = view ? '한 몫마다 열 칸짜리 띠 두 개와 낱칸 한 개가 있어요. 한 칸은 0.1 m예요.' :
    '한 칸은 0.1 m예요. 열 칸짜리 띠 네 개와 낱칸 두 개로 4.2 m를 나타냈어요.';
  return {title:'끈을 같은 길이로 나누기',height:120,body,desc};
}

function ratio(item,view,font,digit) {
  const {x,d,quotient}=division(item);
  const scale = x.split('.')[1].length===1?'10':'100';
  const n = x.replace('.',''), q = quotient.replace('.','');
  let body = rect(8,view?92:2,296,40,lilac,11);
  for(const [i,[a,b]] of [[n,q],[x,quotient]].entries()) {
    const y=i?112:22, color=!!i===!!view?indigo:ink;
    body+=text(59,y,a,digit,color)+text(156,y,'÷ '+d+' =',digit,ink)+text(253,y,b,digit,color);
  }
  for(const x of [16,210]) body+=arrow(x,45,89)+text(x+55,67,'1/'+scale+'배',font,slate);
  return {title:'개수와 크기',height:136,body,
    desc:`${n}개를 ${d}몫으로 나누면 ${q}개씩이에요. 한 개의 크기가 ${scale}분의 1이면, ${x} 나누기 ${d}의 몫은 ${quotient}입니다.`};
}

function exchange(id,view,font,digit) {
  const hundredths = id==='a-C5', small = hundredths?'0.01':'0.1';
  if (!view) {
    const body = text(156,17,hundredths?'0.1은 0.01 열 개':'한 띠는 1, 한 칸은 0.1',font,indigo) +
      strip(39,52,10,{split:hundredths,changed:hundredths}) +
      text(169,61,'+',digit) + strip(hundredths?210:220,52,hundredths?4:2) +
      text(89,98,hundredths?'바꾼 것':'바꿀 것',font,indigo) + text(230,98,'처음 것',font,slate);
    return {title:'같은 크기로 바꾸기',height:124,body,
      desc:hundredths?'0.1을 바꾼 열 칸과 처음의 네 칸이 있어요. 한 칸은 0.01이에요.' :
        '1을 나타낸 큰 띠 하나와 0.1 두 칸이 있어요.'};
  }
  // Place the exchanged units beside the long division and keep the last
  // digit of the intermediate count directly below the matching column.
  const body = text(80,17,'0.1이 12개',font,indigo) +
    strip(14,42,10,{changed:true}) + strip(130,42,2) +
    text(80,85,'바꾼 것 10개',font,indigo) + text(80,120,'처음 것 2개',font,slate) +
    line(199,41,302,41) + line(199,40,199,82) +
    `<g data-row="divisor">${text(178,67,'2',digit)}</g>` +
    row('dividend','5.2',67,digit,{compact:true}) + row('quotient','2.6',19,digit,{compact:true}) +
    rect(202,93,88,36,cream) + text(219,111,'1',digit,gold) + text(273,111,'2',digit,gold);
  return {title:'열 개와 두 개 합치기',height:136,body,
    desc:`왼쪽 점선 안에 바꾼 ${small} 열 개, 실선 안에 두 개가 있어요. 오른쪽 세로셈에서 12를 둘로 나눠요. 5.2 나누기 2의 몫은 2.6이에요.`};
}

function estimate(view,font,digit) {
  const start=26, end=286, y=61, x=start+4*26;
  let body = rect(8,42,296,38,lilac,12) + line(start,y,end,y,indigo,2.5);
  for (let i=0; i<=10; i++) {
    const h=i===0||i===10?10:6;
    body += line(start+i*26,y-h,start+i*26,y+h,indigo,2);
  }
  body += text(start,98,'4',digit)+text(end,98,'5',digit);
  if (view) {
    body += text(x,19,'4.4',digit,gold) + line(x,42,x,54,gold,1.5) +
      `<circle cx="${x}" cy="${y}" r="7" stroke="${gold}" stroke-width="3" fill="${cream}"/>`;
  } else body += text(156,17,'12 &lt; 13.2 &lt; 15',font,indigo);
  return {title:'몫의 범위',height:114,body,desc:view?
    '4와 5 사이를 열 칸으로 나누고 4에서 네 칸 간 4.4에 동그라미를 그렸어요.' :
    '13.2는 12와 15 사이에 있어요. 셋으로 나누면 몫은 4와 5 사이예요.'};
}

function portions(item,view,font,digit) {
  const {x,d,quotient}=division(item);
  const unit={'c-C2':'m','c-C3':'L','c-C4':'kg'}[item.figure];
  const w=280/d;
  let body=text(156,17,'전체 '+x+' '+unit,font,slate);
  for(let i=0;i<d;i++) {
    const focus = view && i===0;
    const left=16+w*i;
    body+=rect(left+2,41,w-4,32,focus?cream:lilac,6,
      `stroke="${focus?gold:indigo}" stroke-width="${focus?2.5:1.4}"`);
  }
  if (view) {
    body+=line(18,81,14+w,81,gold,3) + text(175,101,'한 몫 '+quotient+' '+unit,digit,gold);
  } else body+=text(156,99,'똑같이 '+d+'등분',font,indigo);
  return {title:'같은 크기로 나누기',height:120,body,
    desc:`전체 ${x} ${unit}, 똑같은 크기 ${d}칸이에요.`+(view?` 밑줄을 그은 한 칸은 ${quotient} ${unit}입니다.`:'')};
}

// C-E2 asks for the operation itself. A filled division bracket before the
// choice would give it away, so show only the two containers and total.
function water(font,digit) {
  let body = text(156,16,'전체 7 L',font,indigo);
  for (const x of [104,208]) {
    body += rect(x-17,38,34,12,indigo,4) + rect(x-34,45,68,52,indigo,10) +
      rect(x-32,47,64,48,'white',8) + rect(x-32,60,64,35,lilac,8) +
      text(x,73,'?',digit);
  }
  return {title:'두 통에 나누어 담기',height:100,body,
    desc:'물은 모두 7 L예요. 같은 양의 물을 담을 통 두 개에 각각 물음표가 있어요.'};
}

function drawing(item,large,view) {
  const id = item.figure;
  const font = large ? 19 : 16, digit = large ? 24 : 22;
  const views = id==='a-C1'?3:/^[abc]-E[12]$/.test(id)?5:2;
  if (!Number.isInteger(view) || view<0 || view>=views) throw new Error('그림 단계를 확인해 주세요.');
  if (id==='a-C1' && view!==2) return ribbon(view,font);
  if (id==='a-C1' || id==='a-C2') return ratio(item,view,font,digit);
  if (id==='a-C4' || (id==='a-C5' && !view)) return exchange(id,view,font,digit);
  if (id==='c-C1') return estimate(view,font,digit);
  if (id==='c-E2' && view<3) return water(font,digit);
  if (/^c-C[234]$/.test(id)) return portions(item,view,font,digit);
  if (item.diagram==='vertical' || /^(a-C[35]|b-C[1-5]|[abc]-E[12])$/.test(id))
    return vertical(item,view,font,digit);
  throw new Error('등록되지 않은 소수 그림이에요.');
}

export function decimalDescription(item,view=0) {
  return drawing(item,false,view).desc;
}

export function decimalSVG(item,large=false,view=0) {
  const {body,height,title,desc}=drawing(item,large,view);
  const uid='decimal-'+(++sequence);
  return `<svg class="decimal-svg" viewBox="0 0 312 ${height}" width="312" height="${height}"
    xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="${uid}-title" aria-describedby="${uid}-desc">
    <title id="${uid}-title">${title}</title>
    <desc id="${uid}-desc">${desc}</desc>
    ${body}
  </svg>`;
}
