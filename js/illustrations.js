import { graphSVG } from './graph-svg.js';
import { ratioSVG, ratioViews } from './ratio-svg.js';
import { isSpaceLesson } from './space.js';
import { isCircleLesson } from './circle.js';
import { isCylinderLesson } from './cylinder.js';
import { isPropLesson } from './prop.js';
import { isDecdiv2Lesson } from './decdiv2.js';
import { spaceSvg } from './space-svg.js';
import { circleSvg } from './circle-svg.js';
import { cylinderSvg } from './cylinder-svg.js';
import { propSvg } from './prop-svg.js';
import { decdiv2Svg } from './decdiv2-svg.js';
import { isFracdivLesson } from './fracdiv.js';
import { isVolumeLesson } from './volume.js';
import { fracdivSVG } from './fracdiv-svg.js';
import { volumeSVG } from './volume-svg.js';
import { isGraphLesson } from './graph.js';
import { isRatioLesson } from './ratio.js';
import { prismSvg } from './prism-svg.js';
import { netSVG } from './net-svg.js';
import { netLessonId } from './net.js';
import { pyramidLessonId } from './pyramid.js';
import { pyramidSVG } from './pyramid-svg.js';
import { escape } from './ui.js';
import { isDecimalLesson } from './decimal.js';
import { decimalSVG } from './decimal-svg.js';

export const decimalPicture = (item,view=0) =>
  decimalSVG(item, !!globalThis.document?.documentElement?.classList.contains('large'), view);

export const ratioPicture = (item,view=0) =>
  ratioSVG(item, !!globalThis.document?.documentElement?.classList.contains('large'), view);

export const spacePicture = (item,reveal=false) => spaceSvg(item,reveal);
export const circlePicture = (item,reveal=false) => circleSvg(item,reveal);
export const cylinderPicture = (item,reveal=false) => cylinderSvg(item,reveal);
export const propPicture = (item,reveal=false) => propSvg(item,reveal);
export const decdiv2Picture = (item,reveal=false) => decdiv2Svg(item,reveal);
export const fracdivPicture = item =>
  fracdivSVG(item, !!globalThis.document?.documentElement?.classList.contains('large'));

export const volumePicture = item =>
  volumeSVG(item, !!globalThis.document?.documentElement?.classList.contains('large'));

export const graphPicture = (item,solved=false) =>
  graphSVG(item, !!globalThis.document?.documentElement?.classList.contains('large'), solved);

function graphModel(card,view) {
  const m=card.model;
  const names=m.kind==='picture'?['그림','수량']:m.kind==='table'?['수량','백분율']:
    m.hide!==undefined?['눈금','백분율']:null;
  const controls=names?'<div class="prism-switch" role="group" aria-label="그림 바꿔 보기">'+
    names.map((name,i)=>'<button type="button" data-view="'+i+'" aria-pressed="'+(view===i)+'">'+name+'</button>').join('')+
    '</div>':'';
  return '<div class="prism-demo decimal-demo"><div aria-live="polite">'+graphPicture(card,view===1)+'</div>'+controls+'</div>';
}

function decimalModel(card,view,ratio=false) {
  const names=ratio?ratioViews(card):card.views;
  return `<div class="prism-demo decimal-demo">
    <div aria-live="polite">${ratio?ratioPicture(card,view):decimalPicture(card,view)}</div>
    <div class="prism-switch" role="group" aria-label="그림 바꿔 보기">
      ${names.map((s,i)=>`<button type="button" data-view="${i}" aria-pressed="${view===i}">${escape(s)}</button>`).join('')}
    </div></div>`;
}

export const pyramidPicture = (figure, view = 0) =>
  pyramidSVG(figure, !!globalThis.document?.documentElement?.classList.contains('large'), view);

function pyramidModel(card, view) {
  const pair = card.comparison?.[view];
  // C6의 옆면 모양 요약은 ‘면’ 보기에서 보여 준다. 다른 탭은 해당 비교에 집중한다.
  const line = pair && view !== 0 ? '' : card.equations?.[view] ?? card.equation;
  const buttons = card.views.map((label,i) =>
    `<button type="button" data-view="${i}" aria-pressed="${i === view}">${escape(label)}</button>`);
  return `<div class="prism-demo" data-card="${card.figure}">
    ${pyramidPicture(card.figure,view)}
    <div class="prism-switch" role="group" aria-label="그림 바꿔 보기">${buttons.join('')}</div>
    <div aria-live="polite">
      ${pair ? `<div class="pyramid-pair">
        <div><b>가 · 오각기둥</b>${escape(pair[0])}</div>
        <div><b>나 · 오각뿔</b>${escape(pair[1])}</div>
      </div>` : ''}
      <p>${escape(card.text)}</p>
      ${line ? `<div class="equation">${escape(line)}</div>` : ''}
    </div>
  </div>`;
}

export const netPicture = (figure, answered = false) =>
  netSVG(figure, !!globalThis.document?.documentElement?.classList.contains('large'), answered);

function netModel(index, view, card) {
  const phases = index === 2 ? ['C2-1','C2-2','C2'] : index === 3 ? ['C3가','C3나'] : null;
  if (!phases) return netPicture(card?.figure ?? ['C1','C2',null,null,'C4','C5'][index]);
  const labels = index === 2 ? ['띠 보기','밑면 붙이기','선 확인'] : ['옮기기 전','옮긴 뒤'];
  const note = index === 2 ? card?.drawing[view] : '';
  return `<div class="prism-demo">
    <div aria-live="polite">${netPicture(phases[view])}
      ${note ? `<p class="net-instruction">${escape(note)}</p>` : ''}</div>
    <div class="prism-switch" role="group" aria-label="그림 바꿔 보기">
      ${labels.map((label,j) => `<button type="button" data-view="${j}" aria-pressed="${j === view}">${label}</button>`).join('')}
    </div></div>`;
}

// Small subject stickers and fraction models. All artwork is local.
const stickers = {
  math: `<g transform="rotate(-12 32 31)"><rect x="12" y="8" width="36" height="46" rx="7" fill="#5665c9"/><rect x="12" y="5" width="36" height="46" rx="7" fill="#8696fa"/>
  <rect x="17" y="10" width="26" height="12" rx="3" fill="#e6f9ff"/>
  <g fill="#fff">${[18,27,36].map(x => [27,36].map(y=>`<rect x="${x}" y="${y}" width="6" height="6" rx="1.5"/>`).join('')).join('')}</g></g>
  <g transform="rotate(9 45 42)"><path fill="#f6ac33" d="M31 34q0-3 3-1l26 20q3 3-1 3H33q-2 0-2-2Z"/><path fill="#ffda74" fill-rule="evenodd" d="M31 30q0-3 3-1l26 21q3 3-1 3H33q-2 0-2-2ZM37 39v9h11Z"/></g>`,
  english: `<g transform="rotate(9 32 32)"><path fill="#4bb398" d="M11 12q0-5 6-5h31q4 0 4 4v42q0 3-4 3H17q-6 0-6-6Z"/><rect x="14" y="43" width="36" height="10" rx="4" fill="#fffbeb"/><path fill="#80d6be" d="M11 13q0-6 6-6h33q3 0 3 4v32H17q-5 0-6 5Z"/><path d="M17 8v34" stroke="#62c5aa" stroke-width="3"/><path fill="none" stroke="white" d="m26 34 7-17h2l7 17m-12-6h8" stroke-width="4.5" stroke-linecap="round"/><path fill="#fcab74" d="M35 47v12l4-3 4 3V47Z"/></g>`,
  korean: `<g transform="rotate(-8 30 30)"><path d="M11 8h34q7 0 7 7v34q0 7-7 7H11Z" fill="#dc826c"/><rect x="11" y="10" width="39" height="43" rx="5" fill="#fff8ea"/><rect x="9" y="6" width="41" height="43" rx="5" fill="#ffac8e"/><path d="M9 11h4m-4 9h4m-4 9h4m-4 9h4" stroke="#da755a" stroke-width="3" stroke-linecap="round"/><path d="M21 20h9q-1 11-10 15m17-18v21m0-12h5" fill="none" stroke="white" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/></g>`
};
export const sticker = id => `<svg aria-hidden="true" class="sticker" viewBox="0 0 64 64">${stickers[id]}</svg>`;

function pizza(count, x) {
  return `<g transform="translate(${x} 65)"><circle r="51" fill="#fff" stroke="#c6ccec" stroke-width="2" stroke-dasharray="4 4"/>
  ${Array.from({length:count}, (_,i) => `<g transform="rotate(${i*40})">
   <path d="M0 0V-51A51 51 0 0 1 32.78-39.07Z" fill="#ef9943" stroke="white" stroke-width="2"/>
   <path d="M0-2v-42A44 44 0 0 1 27-35Z" fill="#ffda74"/>
   <circle cx="10" cy="-30" r="6" fill="#ed7657"/><circle cx="5" cy="-17" r="2" fill="#7eab63"/>
  </g>`).join('')}</g>`;
}
function bar(x,y,w,n,filled,color) {
  return Array.from({length:n}, (_,i) => `<rect x="${x+i*w/n}" y="${y}" width="${w/n-2}" height="30" rx="3" fill="${i<filled?color:'#dde1f5'}"/>`).join('');
}
// Keep each supplied SVG in its own image document. The height ends just
// above its equation chip, since the card renders that equation at text size.
const ribbons = [
  [138, '1 m를 셋이 나눠 한 사람은 한 칸을 받아요.'],
  [208, '두 줄에서 한 조각씩 모으면 2/3 m예요.'],
  [190, '작은 네 조각과 큰 두 조각의 끝이 같은 곳에 있어요.'],
  [232, '한 줄을 받고도 2/3 m가 더 있어요.']
];
const water = [
  '물 4 L를 다섯 병에 나누니 한 병에 4/5 L씩 들어 있어요.',
  '컵 하나에 반 리터를 덜고 다섯 병에 7/10 L씩 담았어요.',
  '병마다 반 리터씩 덜었더니 한 병에 3/10 L가 남았어요.',
  '다섯 병에 든 물과 컵에 든 물을 합치면 처음의 4 L예요.'
];
export function model(lessonId, i, view = 0, card) {
  if (isSpaceLesson({id:lessonId})) return spacePicture(card,true);
  if (isCircleLesson({id:lessonId})) return circlePicture(card,true);
  if (isCylinderLesson({id:lessonId})) return cylinderPicture(card,true);
  if (isPropLesson({id:lessonId})) return propPicture(card,true);
  if (isDecdiv2Lesson({id:lessonId})) return decdiv2Picture(card,true);
  if (isFracdivLesson({id:lessonId})) return fracdivPicture(card);
  if (isVolumeLesson({id:lessonId})) return volumePicture(card);
  if (isGraphLesson({id:lessonId})) return graphModel(card,Number(view));
  if (isRatioLesson({id:lessonId})) return decimalModel(card,Number(view),true);
  if (isDecimalLesson({id:lessonId})) return decimalModel(card,Number(view));
  if (lessonId === pyramidLessonId) return pyramidModel(card, Number(view));
  if (lessonId === netLessonId) return netModel(i, Number(view), card);
  if (lessonId === 'm6-1-02-a') {
    const alternate = Boolean(view);
    const modes = i === 0 ? ['세워 보기','눕혀 보기'] : i === 3 ? ['점 보기','선 보기'] : null;
    const figure = prismSvg(null, {concept:i+1, alternate});
    if (!modes) return figure;
    return `<div class="prism-demo">
      <div aria-live="polite">${figure}</div>
      <div class="prism-switch" role="group" aria-label="그림 바꿔 보기">
        ${modes.map((label,j) => `<button type="button" data-view="${j}" aria-pressed="${Boolean(j) === alternate}">${label}</button>`).join('')}
      </div></div>`;
  }
  if (lessonId === 'm6-1-01-c') {
    return `<img class="water-model" src="./assets/m6-1-01-c-c${i+1}.svg"
      width="360" height="238" alt="${water[i]}" draggable="false">`;
  }
  if (lessonId === 'm6-1-01-a') {
    const [height, alt] = ribbons[i];
    return `<div class="ribbon-model" style="aspect-ratio:320/${height}">
      <img src="./assets/m6-1-01-a-c${i+1}.svg" alt="${alt}" draggable="false"></div>`;
  }
  const arrow = '<path d="M139 65h23m-8-8 8 8-8 8" fill="none" stroke="#7a87de" stroke-width="4" stroke-linecap="round"/>';
  const drawings = [
    pizza(8,70) + arrow + pizza(2,228),
    bar(24,19,252,6,5,'#8595ed') + bar(24,78,70,5,5,'#f5b731') + bar(94,78,70,5,5,'#70c6ad') + bar(164,78,70,5,5,'#8595ed') + bar(234,78,42,3,0) +
    '<path stroke="#b0b7e1" stroke-dasharray="4 3" d="M24 52v21m42-21v21m42-21v21m42-21v21m42-21v21m42-21v21m42-21v21"/>',
    `<rect x="21" y="25" width="98" height="80" rx="18" fill="#e2e6ff"/>${arrow}<rect x="181" y="25" width="98" height="80" rx="18" fill="#ffebbc"/><g font-size="30" font-weight="700" fill="#4856b8" text-anchor="middle"><text x="70" y="76">÷ 3</text><text x="209" y="76">×</text><text x="247" y="58">1</text><text x="247" y="94">3</text><path d="M234 65h26" stroke="#4856b8" stroke-width="3"/></g>`,
    bar(26,19,78,3,3,'#7789e8')+bar(112,19,78,3,3,'#7789e8')+bar(198,19,78,3,1,'#7789e8')+bar(25,80,252,7,7,'#f5b731')+
    '<path d="M150 55v16m-6-6 6 6 6-6" fill="none" stroke="#7a87de" stroke-width="3" stroke-linecap="round"/>'
  ];
  return `<svg class="model" viewBox="0 0 300 130" role="img" aria-label="${['피자 아홉 조각 중 여덟 조각을 넷으로 나눈 한 몫은 두 조각','여섯 칸 중 다섯 칸을 각각 세 조각으로 자르고 색깔별로 다섯 조각씩 나눈 모습','3으로 나누면 3분의 1을 곱한 값과 같아요','두 개와 3분의 1은 3분의 1이 일곱 개예요'][i]}">${drawings[i]}</svg>`;
}
