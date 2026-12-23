import { buddy, dots, escape, icon, math, star, syncLabel } from './ui.js';
import { model } from './illustrations.js';
import { currentProblem } from './study.js';
import { fields, keypad } from './keypad.js';

const names = { concept:'개념', example:'예제', practice:'연습', review:'복습', wrong:'다시 풀기' };
const next = text => `<button class="btn primary" data-action="next">${text} ${icon('arrow')}</button>`;
const prose = message => escape(message).replace(/(\d+) (\d+\/\d+)/g,'$1&nbsp;$2')
  .replace(/(\d) (m|L)/g,'$1&nbsp;$2');
const hint = message => `<div class="bubble" role="status">${buddy('hint',38)}<span>${prose(message)}</span></div>`;

// 길이와 양을 읽을 때 단위만 다음 줄로 넘어가지 않게 한다.
function wordMath(text) {
  return text.split(/((?:\d+ )?\d+\/\d+ [mL]|\d+ [mL])/g)
    .map((part, i) => i % 2 ? `<span class="measure">${math(part)}</span>` : math(part)).join('');
}

function concept(lesson, t) {
  const c = lesson.concept[t.index];
  return `<div class="reading">
    <article class="card concept" data-swipe>
      <div class="concept-title">${buddy('default',40)}<h1>${c.title}</h1></div>
      ${model(lesson.id, t.index)}
      <p>${prose(c.text)}</p>
      <div class="equation">${math(c.equation)}</div>
      ${c.tip ? `<p class="tip">${prose(c.tip)}</p>` : ''}
      ${c.prompt ? hint(c.prompt) : ''}
    </article>
    <div class="turn">
      <button class="btn" data-action="prev" ${t.index===0?'disabled':''}>이전</button>
      ${dots(t.index+1, lesson.concept.length)}
      ${next(t.index === lesson.concept.length-1 ? '예제로' : '다음')}
    </div></div>`;
}

function example(lesson,t) {
  const e = lesson.examples[t.index];
  const choose = e.blankStep === t.steps;
  return `<div class="reading">
    <article class="card example">
      <h1>한 줄씩 함께 풀어 봐요</h1>
      ${e.word ? `<div class="word">${wordMath(e.question)}</div>` : `<div class="equation">${math(e.question)}</div>`}
      ${e.steps.slice(0,t.steps).map((s,i) => `<div class="step"><b>${i+1}</b><span>${math(s)}</span></div>`).join('')}
      ${choose ? hint(t.message || '다음 줄은 뭘까요? 알맞은 식을 골라 봐요.') +
        e.choices.map((s,i) => `<button class="choice" data-choice="${i}">${math(s)}</button>`).join('') : ''}
    </article>
    ${choose ? '' : next(t.steps !== e.steps.length ? '다음 풀이 보기' :
      t.index + 1 < lesson.examples.length ? '다음 예제로' : '연습 시작하기')}
  </div>`;
}

function question(p) {
  if (p.params.word) return `<h1 class="word">${wordMath(p.question)}</h1>`;
  const expression = p.question.split(/[가-힣]/, 1)[0].trimEnd();
  const instruction = p.question.slice(expression.length).trimStart();
  return `<h1 class="sum"><span>${math(expression)}</span><small>${escape(instruction)}</small></h1>`;
}

function exercise(lesson, t) {
  const p = currentProblem(lesson,t);
  const right = t.feedback === 'correct';
  if (right || t.feedback === 'solution') {
    return `<div class="reading explanation">
      <article class="card">
        ${question(p)}
        <div class="bubble ${right?'good':''}" role="status">${buddy(right?'cheer':'hint',44)}
          <span>${escape(t.message)}</span></div>
        ${right ? '' : p.solution.map((s,i)=> `<div class="step"><b>${i+1}</b><span>${math(s)}</span></div>`).join('')}
        <div class="equation"><small>정답</small> ${math(p.answer.value)} ${p.answer.unit || ''}</div>
      </article>
      ${next(right ? '다음으로' : '이해했어요 · 다음으로')}
    </div>`;
  }
  return `<div class="solve">
    <article class="card task">
      ${question(p)}
      ${fields(t.pad, p.answer.unit)}
      <div class="feedback" aria-live="polite">
        ${t.feedback==='hint' ? hint(t.message) : t.pad.mixed ?
          '<span>자연수 → 분자 → 분모 순서로 입력해요.</span>' :
          '<span>분자부터 입력하고 <strong>다음 칸</strong>을 눌러요.</span>'}
      </div>
    </article>
    ${keypad(t.pad)}
  </div>`;
}

export function lessonView(lesson,t) {
  const count = {concept:lesson.concept.length,example:lesson.examples.length,practice:t.mode==='daily'?2:lesson.problems.length,
    review:t.review.length,wrong:t.review.length}[t.stage];
  const percent = 100*(t.index+1)/count;
  const body = t.stage==='concept'?concept(lesson,t):t.stage==='example'?example(lesson,t):exercise(lesson,t);
  return `<div class="lesson">
    <div class="lesson-head">
      <div class="lesson-bar"><a href="#/${t.mode==='wrong'?'wrong':'home'}" aria-label="나가기">${icon('close',26)}</a>
        <strong>${t.mode==='daily'?'오늘':names[t.stage]} &nbsp;${t.index+1}/${count}</strong>${syncLabel()}</div>
      <div class="track"><span style="width:${percent}%">${star('full',18)}</span></div>
    </div>
    ${body}
  </div>`;
}
