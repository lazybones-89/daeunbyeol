import { escape, icon } from './ui.js';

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

const circled = '①②③④';

export function prismField(p,t) {
  if (p.answer.kind === 'choice') {
    const i = p.options.findIndex(o => o.id === t.optionId);
    return `<output class="pick-value" aria-live="polite">${i < 0 ? '보기 선택' : circled[i] + ' 선택'}</output>`;
  }
  return `<output class="integer-value" aria-label="입력한 답" aria-live="polite">
    <b>${escape(t.pad.values[1])}</b> ${escape(p.answer.unit)}</output>`;
}

export function prismPad(p,t) {
  const submit = `<button data-key="submit">확인 ${icon('check',21)}</button>`;
  if (p.answer.kind === 'choice') {
    const items = p.options.map(({id,label},i) => {
      const selected = id === t.optionId;
      return `<button type="button" role="radio" aria-checked="${selected}" data-option="${id}"
        tabindex="${selected || (!t.optionId && i === 0) ? 0 : -1}">
        <span>${circled[i]} ${escape(label)}</span>${selected ? icon('check',21) : ''}</button>`;
    });
    return `<section class="pick-pad">
      <div role="radiogroup" aria-label="보기" class="pick-grid ${items.length === 4 ? 'four' : ''}">${items.join('')}</div>
      ${submit}</section>`;
  }
  const digit = n => `<button data-key="${n}">${n}</button>`;
  return `<section aria-label="숫자 패드" class="pad integer-pad">
    ${[1,2,3,4,5,6,7,8,9].map(digit).join('')}
    <button data-key="del" aria-label="지우기">${icon('delete',24)} 지우기</button>
    ${digit(0)}${submit}</section>`;
}

export function pressNatural(pad,key) {
  const digits = pad.values[1];
  if (key === 'del') pad.values[1] = digits.slice(0,-1);
  else if (/^\d$/.test(key)) {
    if (!digits && key === '0') return '1부터 시작해요.';
    if (digits.length >= 2) return '두 자리까지 써요.';
    pad.values[1] += key;
  }
}
