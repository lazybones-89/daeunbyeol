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

// 소수는 편집하는 동안 소수점과 끝자리 0을 지우지 않는다.
export function pressDecimal(pad,key) {
  const raw = pad.values[1];
  if (key === 'del') pad.values[1] = raw.slice(0,-1);
  else if (key === '.') {
    if (raw.includes('.')) return '소수점은 한 번만 찍어요.';
    pad.values[1] = (raw || '0') + '.';
  } else if (/^[0-9]$/.test(key)) {
    if (raw === '0') return '0 다음에는 점을 찍거나 0을 지워요.';
    const [whole, part] = raw.split('.');
    if (part === undefined && whole.length >= 2) return '점 앞은 두 자리까지 써요.';
    if (part?.length >= 3) return '점 뒤는 세 자리까지 써요.';
    pad.values[1] += key;
  } else return '숫자와 소수점만 써 주세요.';
}

export function decimalField(p,t) {
  const raw = t.pad.values[1], unit = p.answer.unit;
  const words = {m:'미터',cm:'센티미터',L:'리터',kg:'킬로그램',g:'그램',km:'킬로미터','%':'퍼센트'};
  const [whole,part] = raw.split('.');
  const value = part === undefined ? whole : whole+' 점 '+(part ? [...part].map(d=>'영일이삼사오육칠팔구'[d]).join(' ') : '입력 중');
  const label = '답, '+(value || '빈칸')+' '+(words[unit] || unit || '');
  return `<output class="decimal-value" tabindex="0" aria-live="polite" aria-atomic="true"
    aria-label="${escape(label)}"><b aria-hidden="true">${raw ? escape(raw) : '<small>답을 입력해요</small>'}</b>
    ${unit ? `<span aria-hidden="true">${escape(unit)}</span>` : ''}</output>`;
}

export function decimalPad(mode='decimal') {
  const pair=mode==='pair';
  const extra=pair ? '<button type="button" data-key="next">다음 칸</button>' :
    mode==='natural' ? '' : '<button type="button" data-key="." aria-label="소수점">.</button>';
  return `<section class="decimal-pad${mode==='natural'?' whole-pad':pair?' pair-pad':''}" aria-label="${pair?'두 칸':mode==='natural'?'숫자':'소수'} 입력 패드">
    ${[1,2,3,4,5,6,7,8,9,0].map(n=>`<button type="button" data-key="${n}">${n}</button>`).join('')}
    ${extra}
    <button type="button" data-key="del">${icon('delete',22)}지우기</button>
    <button type="button" data-key="submit">${icon('check',24)}확인</button>
  </section>`;
}

export function ratioField(p,t) {
  const {kind}=p.answer, pad=t.pad;
  if (kind==='choice') return prismField(p,t);
  if (kind!=='fraction' && kind!=='ratio') return decimalField(p,t);
  const cell=(i,label)=>`<button type="button" class="ratio-cell" data-field="${i}" aria-pressed="${pad.active===i}"
    aria-label="${label} ${pad.values[i]||'빈칸'}"><small>${label}</small><b>${escape(pad.values[i])}</b></button>`;
  const fieldsHtml=kind==='ratio' ?
    cell(1,p.generator==='prop'?'전항':'비교하는 양')+'<b aria-hidden="true">:</b>'+cell(2,p.generator==='prop'?'후항':'기준량') : fields(pad);
  const active=kind==='ratio'?['','앞칸','뒤칸']:labels;
  return `<div class="ratio-entry" role="group" tabindex="0" aria-label="${active[pad.active]} 입력 중, ${pad.values[pad.active]||'빈칸'}">${fieldsHtml}</div>`;
}

export function ratioPad(p,t) {
  const {kind}=p.answer;
  const mode=kind==='ratio'||kind==='fraction'?'pair':kind;
  return `<div class="ratio-pad">${mode==='choice'?prismPad(p,t):decimalPad(mode)}</div>`;
}
