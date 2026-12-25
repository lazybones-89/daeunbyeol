import { buddy, dots, escape, icon, math, star, syncLabel } from './ui.js';
import { detailedSolution, displayHint } from './explanations.js';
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

// Keep a mixed number and its unit together. A long equation may wrap at '='.
function formula(expression) {
  return expression.split(' = ').map((part,i) =>
    `<span>${i ? '= ' : ''}${wordMath(part)}</span>`).join(' ');
}

export function canTutor(t) {
  return !t?.completed && ['practice','review','wrong'].includes(t?.stage) &&
    ['correct','solution'].includes(t.feedback);
}

function explanation(p, t) {
  const right = t.feedback === 'correct';
  const {steps, answer, check} = detailedSolution(p);
  const line = ([text,eq]) => `<div><p>${prose(text)}</p>${eq ?
    `<div class="work" role="math" aria-label="${escape(eq)}">${formula(eq)}</div>` : ''}</div>`;
  return `<div class="reading explanation">
    <article class="card detailed-solution">
      <header class="solution-top">
        ${question(p)}
        <div class="bubble ${right?'good':''}" role="status">${buddy(right?'cheer':'hint',42)}
          <span>${prose(t.message)}</span></div>
      </header>
      <ol class="solution-steps" aria-label="한 줄씩 풀이">
        ${steps.map((s,i) => `<li class="solution-step"><b aria-hidden="true">${i+1}</b>${line(s)}</li>`).join('')}
      </ol>
      <div class="equation solution-answer" role="math" aria-label="답 ${escape(answer)}"><small>답</small> ${formula(answer)}</div>
      <div class="solution-check"><b>확인</b>${line(check)}</div>
    </article>
    <div class="solution-actions">
      ${canTutor(t) ? `<button type="button" class="btn tutor-open" aria-haspopup="dialog"
        aria-controls="tutor" data-action="tutor">${icon('book',20)} 이 줄이 궁금해요</button>` : ''}
      ${next(right ? '다음으로' : '이해했어요 · 다음으로')}
    </div>
  </div>`;
}

function exercise(lesson,t) {
  const p = currentProblem(lesson,t);
  if (t.feedback === 'correct' || t.feedback === 'solution') return explanation(p,t);
  const open = t.feedback === 'hint';
  const label = open ? '힌트 접기' : t.hintBeforeSubmit ? '힌트 다시 보기' : '힌트 보기';
  const retry = t.attempt === 2;
  const reminder = !retry && t.index === 0 ? '처음에 힌트 없이 맞히면 혼자 해결!' : '';
  return `<div class="solve">
    <article class="card task question-card">
      <div class="hint-row">
        <span id="hint-status">${t.hintBeforeSubmit ? icon('check',16) + ' 힌트 봄' : reminder}</span>
        <button class="hint-toggle" data-action="hint" aria-expanded="${open}" aria-controls="problem-hint"
          aria-describedby="${open ? 'problem-hint' : 'hint-status'}">
          ${icon(open ? 'close' : 'info',18)} ${label}
        </button>
      </div>
      ${question(p)}
      <div class="answer-row">
        ${fields(t.pad, p.answer.unit)}
        <div class="input-warning" role="alert"></div>
      </div>
      <div class="feedback">
        <div id="problem-hint">${open ?
          `<div class="bubble hint-bubble">${buddy('hint',34)}<span>${prose(displayHint(p))}</span></div>` :
          retry ? '<span class="retry-note">다시 한번 생각해 볼까요?</span>' : ''}
        </div>
        ${open || retry ? '' : `<span class="pad-help">${t.pad.mixed ?
          '자연수 → 분자 → 분모 순서로 입력해요.' :
          '분자부터 입력하고 <strong>다음 칸</strong>을 눌러요.'}</span>`}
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
