import { icon } from './ui.js';

const labels = ['자연수','분자','분모'];
export function fields(pad, unit = '') {
  const cell = i => `<button class="cell" aria-label="${labels[i]} ${pad.values[i] || '빈칸'}" aria-pressed="${pad.active === i}" data-field="${i}">${pad.values[i]}</button>`;
  return `<div class="fields" role="group" aria-label="답 입력">
    ${pad.mixed ? cell(0) : ''}
    <div class="pair">${cell(1)}<i></i>${cell(2)}</div>
    ${unit ? `<b>${unit}</b>` : ''}</div>`;
}
export function keypad(pad) {
  return `<section aria-label="숫자 패드" class="pad">
    ${[1,2,3,4,5,6,7,8,9].map(n => `<button data-key="${n}">${n}</button>`).join('')}
    <button data-key="mix" aria-pressed="${pad.mixed}">대분수</button>
    <button data-key="0">0</button>
    <button data-key="del" aria-label="지우기">${icon('delete',26)}</button>
    <button data-key="next">다음 칸 ${icon('arrow',20)}</button>
    <button data-key="submit">확인 ${icon('check',24)}</button>
  </section>`;
}
export function press(pad, key) {
  if (key === 'mix') {
    pad.mixed = !pad.mixed;
    pad.active = pad.mixed ? 0 : 1;
    pad.values[0] = '';
  } else if (key === 'next') {
    pad.active = pad.active < 2 ? pad.active + 1 : (pad.mixed ? 0 : 1);
  } else if (key === 'del') {
    if (!pad.values[pad.active] && pad.active > (pad.mixed ? 0 : 1)) pad.active--;
    pad.values[pad.active] = pad.values[pad.active].slice(0, -1);
  } else if (/^\d$/.test(key) && pad.values[pad.active].length < 4) {
    pad.values[pad.active] += key;
  }
}
