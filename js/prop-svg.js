import { escape } from './ui.js';
import { josa } from './josa.js';

const ink='#1E2238', blue='#4856B8', amber='#8A4905';
let sequence=0;
const invalid=()=>{throw new Error('비의 두 항과 계산 방법을 확인해 주세요.');};
const natural=v=>typeof v==='string' && /^[1-9]\d?$/.test(v);
const gcd=(a,b)=>b ? gcd(b,a%b) : a;

// Use integer units for the first arrow. Even a short decimal such as 0.3
// must move by the same number of places as its partner, e.g. 0.45.
function scaled(op,terms,factor) {
  if (!Number.isInteger(factor) || factor<2 || factor>100) invalid();
  if (op==='decimal') {
    if (!terms.every(s=>/^\d\.\d{1,2}$/.test(s))) invalid();
    const places=Math.max(...terms.map(s=>s.length-2));
    if (factor!==10**places) invalid();
    return terms.map(s=>Number(s.replace('.','').padEnd(places+1,'0')));
  }
  if (op==='fraction') {
    if (!terms.every(s=>/^[1-9]\/[1-9]\d?$/.test(s))) invalid();
    const [[a,b],[c,d]]=terms.map(s=>s.split('/').map(Number));
    if (a>=b || c>=d || factor!==b*d/gcd(b,d)) invalid();
    return [a*factor/b,c*factor/d];
  }
  if (!terms.every(natural) || !['multiply','divide','reduce'].includes(op)) invalid();
  const [a,b]=terms.map(Number);
  if (op==='reduce' && factor!==gcd(a,b)) invalid();
  return terms.map(s=>op==='multiply'? Number(s)*factor : Number(s)/factor);
}

// The diagram and validation read the same givens, never answer.value.
export function propModel({op,terms,factor,total,labels,answer,unit}) {
  if (!Array.isArray(terms) || !terms.every(s=>typeof s==='string')) invalid();
  if (op==='judge' || op==='missing') {
    const blank=terms.indexOf('□');
    if (terms.length!==4 || terms.filter(natural).length!==(op==='judge'?4:3) ||
        (blank<0)!==(op==='judge')) invalid();
    const [a,b,c,d]=terms.map(Number);
    if (blank<0) return {kind:'choice',value:a*d===b*c?'opt1':'opt2'};
    const product=blank===0 || blank===3 ? b*c : a*d;
    const value=String(product/Number(terms[3-blank]));
    if (!natural(value)) invalid();
    return {kind:'natural',value};
  }
  if (terms.length!==2 || terms[0]===terms[1]) invalid();
  if (op==='share') {
    const [a,b]=terms.map(Number);
    if (!terms.every(natural) || a+b>12 || Math.max(a,b)>3*Math.min(a,b) ||
        !Number.isInteger(total) || total<1 || total>9999 || total%(a+b) ||
        !Array.isArray(labels) || labels.length!==2 || labels[0]===labels[1] ||
        !labels.every(label=>/^[가-힣]{1,3}$/.test(label)) ||
        !['장','개','원','mL','g'].includes(answer?.unit ?? unit)) invalid();
    const one=total/(a+b);
    return {kind:'share',value:(one*a)+':'+(one*b),unit:answer?.unit ?? unit};
  }
  const first=scaled(op,terms,factor);
  if (first[0]===first[1] || !first.every(n=>Number.isInteger(n) && n>0 && n<1000)) invalid();
  const divisor=['decimal','fraction'].includes(op)?gcd(...first):1;
  return {kind:'ratio',value:first.map(n=>n/divisor).join(':'),first};
}

function describe({op,terms:[a,b,c,d],factor,total,labels},data,show) {
  if (op==='share') return '전체 '+total+' '+data.unit+(['장','원','g'].includes(data.unit)?'을':'를')+' 나타내는 띠예요. 크기가 같은 칸 중 왼쪽 '+
    a+'칸은 '+labels[0]+', 오른쪽 '+b+'칸은 '+labels[1]+' 몫이에요.';
  if (op==='judge' || op==='missing') {
    return '윗선은 양 끝의 '+a+', '+d+' 두 외항을 이어요. 아랫선은 안쪽의 '+b+', '+c+' 두 내항을 이어요.';
  }
  const divide=op==='divide' || op==='reduce';
  const known=show || op==='multiply' || op==='divide';
  const how=known?(divide?'나누기 ':'곱하기 ')+factor+josa(factor,'이에요.','예요.'):
    (divide?'같은 수로 나눈다는 뜻이에요.':'같은 수를 곱한다는 뜻이에요.');
  return '전항 '+a+', 후항 '+b+'에서 아래로 화살표가 있어요. 두 화살표 모두 '+
    how+(show?' 바꾼 비는 '+data.first.join(' : ')+'입니다.':'');
}
export function propDescription(item,reveal=false) {
  return describe(item,propModel(item),reveal);
}

const text=(x,y,value,size,color=ink,tag='')=>
  `<text x="${x}" y="${y}" dy=".34em" text-anchor="middle" fill="${color}" font-size="${size}" font-weight="700" letter-spacing="normal" data-part="${tag}">${escape(String(value))}</text>`;
const line=(points,color,tag)=>
  `<polyline data-link="${tag}" points="${points}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;

function arrows({terms,op,factor},data,show,n,s) {
  const symbol=op==='divide' || op==='reduce' ? '÷' : '×';
  const change=symbol+' '+(show || op==='multiply' || op==='divide' ? factor : '?');
  return terms.map((term,i)=>{
    const x=i?212:100, color=i?amber:blue;
    return text(i?272:40,26,i?'후항':'전항',s,color,'name')+text(x,26,term,n,color,'term')+
      line(x+',52 '+x+',92',color,'arrow')+line((x-7)+',85 '+x+',92 '+(x+7)+',85',color,'tip')+
      text(i?264:48,72,change,s,color,'change')+text(x,118,show?data.first[i]:'?',n,color,'result');
  }).join('')+text(156,26,':',n)+text(156,118,':',n);
}

function brackets({op,terms,figure},data,n,s) {
  // Only concept cards state the relation. A judgement task always asks.
  const sign=op!=='judge'?'=':figure?.startsWith('b-C')?(data.value==='opt1'?'=':'≠'):'?';
  return line('32,44 32,26 122,26',blue,'outer')+line('190,26 280,26 280,44',blue,'outer')+
    line('104,100 104,118 122,118',amber,'inner')+line('190,118 208,118 208,100',amber,'inner')+
    text(156,26,'외항',s,blue,'name')+text(156,118,'내항',s,amber,'name')+
    terms.map((v,i)=>text([32,104,208,280][i],72,v,n,i===0||i===3?blue:amber,'term')).join('')+
    text(68,72,':',n)+text(156,72,sign,n,ink,'relation')+text(244,72,':',n);
}

function strip({terms,labels,total},data,n,s) {
  const [a,b]=terms.map(Number), w=264/(a+b);
  const amount=total+(['g','mL'].includes(data.unit)?' ':'')+data.unit;
  let html=text(156,26,'전체 '+amount,n,ink,'total');
  for (let i=0;i<a+b;i++) {
    const x=24+i*w;
    html+=`<rect data-cell="${i<a?'first':'second'}" x="${x}" y="54" width="${w}" height="36" fill="${i<a?'#E9ECFF':'#FFF6DC'}" stroke="${ink}" stroke-width="1.5"/>`;
    // One hatch per right-hand cell keeps the two parts distinct in grayscale.
    if (i>=a) html+=line((x+w/2-5)+',79 '+(x+w/2+5)+',65',amber,'hatch');
  }
  return html+text(24+w*a/2,118,labels[0]+' '+a+'칸',s,blue,'name')+
    text(288-w*b/2,118,labels[1]+' '+b+'칸',s,amber,'name');
}

export function propSvg(item,reveal=false) {
  const data=propModel(item), id='pp-diagram-'+(++sequence);
  const large=!!globalThis.document?.documentElement?.classList.contains('large');
  const n=large?19:18, s=large?17:16;
  const ratio=data.kind==='ratio', share=data.kind==='share';
  const drawing=ratio?arrows(item,data,reveal,n,s):share?strip(item,data,n,s):brackets(item,data,n,s);
  const title=ratio?'두 항에 같은 계산 하기':share?'비에 맞춰 나눈 띠':'외항과 내항의 위치';
  return `<svg class="prop-svg" xmlns="http://www.w3.org/2000/svg" width="312" height="144" viewBox="0 0 312 144" role="img" aria-labelledby="${id}-title" aria-describedby="${id}-desc">
    <title id="${id}-title">${title}</title>
    <desc id="${id}-desc">${escape(describe(item,data,reveal))}</desc>
    ${drawing}
  </svg>`;
}
