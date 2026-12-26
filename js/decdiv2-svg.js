import { escape } from './ui.js';

const ink='#1E2238', blue='#4856B8', gold='#8A4905', slate='#525C79';
const cream='#FFF6DC', lilac='#E9ECFF';
let sequence=0;

function invalid() { throw new Error('소수점과 세로셈의 수를 확인해 주세요.'); }

function split(value) {
  if (typeof value!=='string' || !/^(?:0|[1-9]\d?)(?:\.\d{1,2})?$/.test(value)) invalid();
  const [whole,tail='']=value.split('.');
  return {whole,tail};
}

function padded({whole,tail},places) {
  const fraction=tail.padEnd(places,'0');
  return {original:whole.length+tail.length,point:whole.length,digits:whole+fraction,
    written:whole+'.'+fraction};
}

function decimal(n,places) {
  const digits=String(n).padStart(places+1,'0');
  return digits.slice(0,-places)+'.'+digits.slice(-places);
}

// Read only the two given numbers and the operation. Neither a hidden
// answer nor any of its digits are part of the initial drawing.
function model({dividend,divisor,op,places},reveal) {
  const left=split(dividend), right=split(divisor);
  if (!right.tail || !/[1-9]/.test(right.tail) || !['exact','round','remain'].includes(op) ||
      (op==='round' && ![1,2].includes(places))) invalid();
  const move=Math.max(left.tail.length,right.tail.length);
  const inside=padded(left,move), outside=padded(right,move);
  const a=BigInt(inside.digits), b=BigInt(outside.digits);
  if (!a || b>999n) invalid();
  const remain=op==='remain', round=op==='round';
  let quotient='', rest='';
  if (reveal) {
    if (remain) {
      quotient=String(a/b);
      rest=decimal(a%b,move);
    } else if (round) {
      const precision=places+1;
      quotient=decimal(a*10n**BigInt(precision)/b,precision);
    } else {
      if (a*1000n%b) invalid();
      quotient=decimal(a*1000n/b,3).replace(/0+$/,'').replace(/\.$/,'');
    }
    if (quotient.split('.')[0].length>2) invalid();
  }
  return {dividend,divisor,inside,outside,move,remain,round,quotient,rest};
}

function describe({dividend,divisor,inside,outside,move,remain,round,quotient,rest}) {
  const zeros=[];
  if (inside.original<inside.digits.length) zeros.push(inside.written);
  if (outside.original<outside.digits.length) zeros.push(outside.written);
  return '세로셈 안쪽 수는 '+dividend+', 바깥쪽 수는 '+divisor+'입니다. '+
    (zeros.length?'끝에 0을 붙여 '+zeros.join(', ')+'처럼 써요. ':'')+
    '두 수의 소수점을 오른쪽으로 '+(move===1?'한':'두')+' 칸씩 옮겨요. '+
    (remain?'남는 양의 소수점은 안쪽 수의 처음 점과 같은 세로줄에 놓아요.':
      '몫의 소수점은 안쪽 수의 옮긴 점 바로 위에 와요.')+
    (!quotient?'':round?' 반올림하려고 '+quotient+'까지 구했어요. 맨 끝 숫자를 살펴요.':
      ' 몫은 '+quotient+(rest?', 남는 양은 '+rest:'')+'입니다.');
}

export function decdiv2Description(item,reveal=false) {
  return describe(model(item,reveal));
}

const rect=(x,y,w,h,color)=>
  `<rect data-backdrop="true" x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${color}"/>`;
const text=(x,y,value,size,color=ink,attrs='')=>
  `<text x="${x}" y="${y}" dy=".34em" text-anchor="middle" font-size="${size}" font-weight="700" fill="${color}" letter-spacing="normal" ${attrs}>${value}</text>`;
const point=(x,y,role,filled,color)=>
  `<circle data-point="${role}" cx="${x}" cy="${y}" r="${filled?3:2.7}" fill="${filled?color:'white'}"${filled?'':' stroke="'+color+'" stroke-width="1.6"'}/>`;

// A place-value grid needs extra room for each point, including the
// original one. The same column array positions the two result rows.
function grid(data,start) {
  const cols=[start];
  for (let i=1;i<data.digits.length;i++) cols.push(cols[i-1]+(i===data.point?40:23));
  return {...data,cols,before:cols[data.point]-20,after:cols.at(-1)+20};
}

function operand(role,row,size) {
  const {digits,original,cols,before,after}=row;
  let body='';
  for (const [i,digit] of [...digits].entries()) {
    const added=i>=original;
    if (added) body+=rect(cols[i]-10,53,20,29,cream);
    body+=text(cols[i],67,digit,size,added?gold:ink,
      `data-digit="${i}"`+(added?' data-added="zero"':''));
  }
  body+=point(before,73,'before',false,gold)+point(after,73,'after',true,blue);
  body+=`<polyline data-arrow="${role}" points="${before},88 ${before},96 ${after},96 ${after},88"
    fill="none" stroke="${blue}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <polyline points="${after-5},93 ${after},88 ${after+5},93" fill="none" stroke="${blue}"
    stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<g data-row="${role}">${body}</g>`;
}

function result(role,row,value,size,round=false) {
  const remain=role==='remainder', y=remain?124:16;
  const color=remain?gold:blue, [whole,tail='']=value.split('.');
  const dot=remain?row.before:row.after, stop=remain?row.point:row.cols.length;
  let body='';
  if (!value) body=text(row.cols[stop-1],y,'?',size,color);
  for (const [i,digit] of [...(whole+tail)].entries()) {
    const index=stop-whole.length+i;
    const x=index<row.cols.length?row.cols[index]:row.after+20+(index-row.cols.length)*23;
    const extra=round && i===whole.length+tail.length-1;
    if (extra) body+=rect(x-10,y-14,20,29,'#DDF4EF');
    body+=text(x,y,digit,size,extra?'#146156':color,`data-digit="${i}"`);
  }
  body+=point(dot,y+6,role,!!tail,color);
  return `<g data-row="${role}">${body}</g>`;
}

function legend(added,font) {
  const start=added?12:52;
  return `<circle data-legend="before" cx="${start}" cy="124" r="3" fill="white" stroke="${gold}" stroke-width="1.6"/>`+
    text(start+46,124,'처음 점',font,gold)+
    `<polyline points="${start+86},124 ${start+110},124 ${start+105},119" fill="none" stroke="${slate}" stroke-width="2"/>
    <polyline points="${start+110},124 ${start+105},129" fill="none" stroke="${slate}" stroke-width="2"/>
    <circle data-legend="after" cx="${start+130}" cy="124" r="3" fill="${blue}"/>`+
    text(start+176,124,'옮긴 점',font,blue)+
    (added?rect(228,109,81,30,cream)+text(268,124,'채운 0',font,gold):'');
}

export function decdiv2Svg(item,reveal=false) {
  const data=model(item,reveal), {inside,outside,remain,round,quotient,rest}=data;
  const id='ds-division-'+(++sequence);
  const large=!!globalThis.document?.documentElement?.classList.contains('large');
  const size=large?19:17, font=large?17:15;
  // Center the complete calculation, reserving only the visible decimal places.
  const places=quotient.split('.')[1]?.length||0;
  const width=grid(outside,0).after+34+grid(inside,0).after+(places?20+(places-1)*23:0);
  const left=grid(outside,Math.round((312-width)/2)), wall=left.after+15, right=grid(inside,wall+19);
  const added=[inside,outside].some(row=>row.original<row.digits.length);
  const banner=round?'한 자리 더':remain?'몫':'몫의 자리';
  const guide=remain?rect(right.before-7,52,14,86,cream):rect(right.after-7,6,14,80,lilac);
  const bottom=remain?text(48,124,'남는 양',font,gold)+result('remainder',right,rest,size):legend(added,font);
  return `<svg class="decdiv2-svg" xmlns="http://www.w3.org/2000/svg" width="312" height="144" viewBox="0 0 312 144"
    role="img" aria-labelledby="${id}-title" aria-describedby="${id}-desc">
    <title id="${id}-title">소수점을 옮기는 세로셈</title>
    <desc id="${id}-desc">${escape(describe(data))}</desc>
    ${guide}${text(48,16,banner,font,round?'#146156':slate)}${result('quotient',right,quotient,size,round)}
    <line data-bar="roof" x1="${wall}" y1="40" x2="${right.after+12+(places?20+(places-1)*23:0)}" y2="40" stroke="${ink}" stroke-width="2"/>
    <line data-bar="wall" x1="${wall}" y1="39" x2="${wall}" y2="82" stroke="${ink}" stroke-width="2"/>
    ${operand('divisor',left,size)}${operand('dividend',right,size)}${bottom}
  </svg>`;
}
