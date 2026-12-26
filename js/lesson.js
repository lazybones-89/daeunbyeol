import { isPropLesson, propField, propPad } from './prop.js';
import { isSpaceLesson } from './space.js';
import { isCircleLesson } from './circle.js';
import { isCylinderLesson } from './cylinder.js';
import { circlePicture, cylinderPicture, propPicture, spacePicture } from './illustrations.js';
import { isDecdiv2Lesson, decdiv2Field, decdiv2Pad } from './decdiv2.js';
import { isFracdivLesson } from './fracdiv.js';
import { isVolumeLesson } from './volume.js';
import { isGraphLesson } from './graph.js';
import { isRatioLesson } from './ratio.js';
import { buddy, dots, escape, icon, math, star, syncLabel } from './ui.js';
import { detailedSolution, displayHint } from './explanations.js';
import { model, netPicture, pyramidPicture, decimalPicture, ratioPicture, graphPicture, volumePicture, decdiv2Picture, fracdivPicture } from './illustrations.js';
import { isDecimalLesson } from './decimal.js';
import { pyramidLessonId } from './pyramid.js';
import { isPrismLesson } from './prism.js';
import { netLessonId } from './net.js';
import { currentProblem } from './study.js';
import { fields, keypad, prismField, prismPad, decimalField, decimalPad, ratioField, ratioPad } from './keypad.js';
import { prismSvg } from './prism-svg.js';

const names = { concept:'개념', example:'예제', practice:'연습', review:'복습', wrong:'다시 풀기' };
const next = text => `<button class="btn primary" data-action="next">${text} ${icon('arrow')}</button>`;
const prose = message => escape(message).replace(/(\d+) (\d+\/\d+)/g,'$1&nbsp;$2')
  .replace(/(\d) (cm|km|kg|g|m|L)/g,'$1&nbsp;$2');
const hint = message => `<div class="bubble" role="status">${buddy('hint',38)}<span>${prose(message)}</span></div>`;

// 도형 풀이 속 짧은 계산은 등호나 숫자 한 개만 다음 줄에 남지 않게 묶는다.
const prismText = text => prose(text).replace(/\d+(?: [−+÷×=] \d+)+/g,
  sum => `<span class="measure">${sum}</span>`);

// 길이와 양을 읽을 때 단위만 다음 줄로 넘어가지 않게 한다.
function wordMath(text) {
  return text.split(/((?:\d+ )?\d+\/\d+(?: (?:km|m²|m|L)|시간)|\d+ (?:km|m²|m|L))/g)
    .map((part, i) => i % 2 ? `<span class="measure">${math(part)}</span>` : math(part)).join('');
}

// Keep a ratio or a measured amount together, even in a narrow word problem.
function propText(text) {
  return text.split(/((?:\d+(?:[./]\d+)?|□) : (?:\d+(?:[./]\d+)?|□)|\d+ (?:kg|g|cm|mL|m|L))/g)
    .map((part,i)=>i%2 ? `<span class="measure">${math(part)}</span>` : math(part)).join('');
}

function concept(lesson, t) {
  const c = lesson.concept[t.index], fd=isFracdivLesson(lesson) || isPropLesson(lesson);
  return `<div class="reading">
    <article class="card concept" data-swipe>
      <div class="concept-title">${buddy('default',40)}<h1>${c.title}</h1></div>
      ${model(lesson.id, t.index, 0, c)}
      ${lesson.id === pyramidLessonId ? '' : `
        ${c.drawing ? '' : `<p>${isPropLesson(lesson) ? propText(c.text) : fd ? wordMath(c.text) : prose(c.text)}</p>`}
        <div class="equation">${fd ? formula(c.equation) : math(c.equation)}</div>`}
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
  const e = lesson.examples[t.index], fd=isFracdivLesson(lesson);
  const graph = isGraphLesson(lesson);
  const volume = isVolumeLesson(lesson);
  const ratio = volume || graph || isRatioLesson(lesson);
  const dec2 = isDecdiv2Lesson(lesson);
  const space = isSpaceLesson(lesson), prop = isPropLesson(lesson);
  const circle = isCircleLesson(lesson), cylinder = isCylinderLesson(lesson);
  const decimal = isDecimalLesson(lesson) || ratio || dec2 || space || prop || circle || cylinder;
  const prism = isPrismLesson(lesson);
  const net = lesson.id === netLessonId;
  const choose = e.blankStep === t.steps;
  return `<div class="reading">
    <article class="card example">
      <h1>한 줄씩 함께 풀어 봐요</h1>
      ${e.word ? `<div class="word">${prop ? propText(e.question) : circle || cylinder ? roundQuestion(e.question) : dec2 ? prose(e.question) : wordMath(e.question)}</div>` : `<div class="equation">${math(e.question)}</div>`}
      ${circle ? circlePicture(e,t.steps===e.steps.length) : cylinder ? cylinderPicture(e,t.steps===e.steps.length) :
        space ? spacePicture(e,t.steps===e.steps.length) : prop ? propPicture(e,t.steps===e.steps.length) :
        dec2 ? decdiv2Picture(e,t.steps===e.steps.length) : fd ? fracdivPicture(e) : volume ? volumePicture(e) : graph ? graphPicture(e,t.steps===e.steps.length) : ratio ? ratioPicture(e) : decimal ? decimalPicture(e,t.steps) :
        lesson.id === pyramidLessonId ? pyramidPicture(e.figure, Number(t.steps > e.blankStep)) :
        net ? netPicture(e.figure, t.steps > e.blankStep) :
        prism ? prismSvg(null,{example:t.index+1, steps:t.steps}) : ''}
      ${e.steps.slice(0,t.steps).map((s,i) => `<div class="step"><b>${i+1}</b><span>${prop ? propText(s) : decimal ? prose(s) : prism ? prismText(s) : math(s)}</span></div>`).join('')}
      ${choose ? hint(t.message || e.prompt || '다음 줄은 뭘까요? 알맞은 식을 골라 봐요.') +
        e.choices.map((s,i) => `<button class="choice" data-choice="${i}">${math(s)}</button>`).join('') : ''}
      ${(fd || decimal || prism) && t.steps === e.steps.length ? `<div class="solution-check"><b>확인</b><div>${prop ? propText(e.check) : fd ? wordMath(e.check) : decimal ? prose(e.check) : prismText(e.check)}</div></div>` : ''}
    </article>
    ${choose ? '' : next(t.steps !== e.steps.length ? '다음 풀이 보기' :
      t.index + 1 < lesson.examples.length ? '다음 예제로' : '연습 시작하기')}
  </div>`;
}

function diagram(p) {
  if (p.params.diagram === 'pyramid') return pyramidPicture(p.figure);
  return p.params.diagram === 'net' ? netPicture(p.figure) : prismSvg(p.figure);
}

// Keep the supplied constant with its label when a question wraps.
function roundQuestion(text) {
  return prose(text).replace(/\(원주율: (?:3\.14|3\.1|3)\)/g, '<span class="measure">$&</span>');
}

function question(p) {
  if (p.generator==='circle' || p.generator==='cylinder') return `<h1 class="word">${roundQuestion(p.question)}</h1>`;
  if (p.generator==='prop') return `<h1 class="word">${propText(p.question)}</h1>`;
  if (['space','graph','volume'].includes(p.generator)) return `<h1 class="word">${prose(p.question)}</h1>`;
  if (p.generator==='decdiv2') {
    if (p.op==='remain') return `<h1 class="word">${prose(p.question)}</h1>`;
    const expr=p.dividend+' ÷ '+p.divisor;
    return `<h1 class="word decimal-sum"><span>${escape(expr)}</span>${escape(p.question.slice(expr.length))}</h1>`;
  }
  if (p.generator === 'decimalDivNat') {
    if (p.diagram === 'story') return `<h1 class="word">${prose(p.question)}</h1>`;
    const expression = p.dividend + ' ÷ ' + p.divisor;
    return `<h1 class="word decimal-sum"><span>${escape(expression)}</span>${prose(p.question.slice(expression.length))}</h1>`;
  }
  if (p.generator === 'ratio') return `<h1 class="word">${prose(p.question).replace(/(\d+) : (\d+)/g,'<span class="measure">$1 : $2</span>')}</h1>`;
  if (p.generator === 'prism') return `<h1 class="word">${prose(p.question)}</h1>`;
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
  const fd = p.generator==='fracdiv';
  const renderText = p.generator==='prop' ? propText : fd ? wordMath : p.generator === 'prism' ? prismText : prose;
  const line = ([text,eq]) => `<div><p>${renderText(text)}</p>${eq ?
    `<div class="work" role="math" aria-label="${escape(eq)}">${formula(eq)}</div>` : ''}</div>`;
  return `<div class="reading explanation">
    <article class="card detailed-solution">
      <header class="solution-top">
        ${question(p)}
        ${p.generator==='space' ? spacePicture(p,true) : ''}
        ${p.generator==='circle' ? circlePicture(p,true) : ''}
        ${p.generator==='cylinder' ? cylinderPicture(p,true) : ''}
        ${p.generator==='prop' ? propPicture(p,true) : ''}
        ${p.generator==='decdiv2' ? decdiv2Picture(p,true) : ''}
        ${fd && p.model ? fracdivPicture(p) : ''}
        ${p.generator === 'volume' && p.model ? volumePicture(p) : ''}
        ${p.generator === 'graph' && p.model ? graphPicture(p,true) : ''}
        ${p.generator === 'prism' ? diagram(p) : ''}
        ${p.generator === 'decimalDivNat' && p.diagram==='vertical' ? decimalPicture(p,1) : ''}
        <div class="bubble ${right?'good':''}" role="status">${buddy(right?'cheer':'hint',42)}
          <span>${fd ? wordMath(t.message) : prose(t.message)}</span></div>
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

function singleExercise(p, t) {
  const graph = p.generator === 'graph';
  const volume = p.generator === 'volume';
  const space = p.generator==='space', prop = p.generator==='prop';
  const circle = p.generator==='circle', cylinder = p.generator==='cylinder';
  const ratio = volume || graph || space || prop || circle || cylinder || p.generator === 'ratio';
  const dec2 = p.generator==='decdiv2';
  const decimal = p.generator === 'decimalDivNat' || ratio || dec2;
  const drawing = circle ? circlePicture(p) : cylinder ? cylinderPicture(p) :
    space ? spacePicture(p) : prop ? propPicture(p) :
    dec2 ? decdiv2Picture(p) : volume && p.model ? volumePicture(p) : graph && p.model ? graphPicture(p) :
    decimal ? (p.diagram==='vertical' ? decimalPicture(p) : '') : diagram(p);
  const open = t.feedback === 'hint';
  const label = open ? '힌트 접기' : t.hintBeforeSubmit ? '힌트 다시 보기' : '힌트 보기';
  const reminder = t.attempt === 2 ? '<span class="retry-note">다시 한번 생각해 볼까요?</span>' :
    t.index === 0 && !t.hintBeforeSubmit ? '처음에 힌트 없이 맞히면 혼자 해결!' : '';
  return `<div class="solve ${decimal?'decimal-solve':'prism-solve'}">
    <article class="card task question-card">
      <div class="hint-row">
        ${drawing ? `<button type="button" class="diagram-help" data-action="describe" aria-haspopup="dialog">${icon('book',18)} 그림 설명</button>` : ''}
        <span id="hint-status">${t.hintBeforeSubmit ? '✓ 힌트 봄' : ''}</span>
        <button class="hint-toggle" data-action="hint" aria-expanded="${open}" aria-controls="problem-hint"
          aria-describedby="${open ? 'problem-hint' : 'hint-status'}">${icon(open?'close':'info',18)} ${label}</button>
      </div>
      ${question(p)}
      ${drawing}
    </article>
    <section class="${decimal?'decimal-controls':'prism-controls'}">
      <div class="answer-row">${prop ? propField(p,t) : dec2 ? decdiv2Field(p,t) : ratio ? ratioField(p,t) : decimal ? decimalField(p,t) : prismField(p,t)}</div>
      <div class="feedback">
        <div class="input-warning" role="alert"></div>
        <div id="problem-hint" role="status">${open ?
          `<div class="bubble hint-bubble">${buddy('hint',30)}<span>${prose(displayHint(p))}</span></div>` :
          reminder}</div>
      </div>
      ${prop ? propPad(p,t) : dec2 ? decdiv2Pad(p) : ratio ? ratioPad(p,t) : decimal ? decimalPad() : prismPad(p,t)}
    </section>
  </div>`;
}

function exercise(lesson,t) {
  const p = currentProblem(lesson,t);
  if (t.feedback === 'correct' || t.feedback === 'solution') return explanation(p,t);
  if (['space','prop','circle','cylinder','decdiv2','prism','decimalDivNat','ratio','graph','volume'].includes(p.generator)) return singleExercise(p,t);
  const open = t.feedback === 'hint';
  const label = open ? '힌트 접기' : t.hintBeforeSubmit ? '힌트 다시 보기' : '힌트 보기';
  const fd = p.generator==='fracdiv';
  const retry = t.attempt === 2;
  const reminder = !retry && t.index === 0 ? '처음에 힌트 없이 맞히면 혼자 해결!' : '';
  return `<div class="solve">
    <article class="card task question-card">
      <div class="hint-row">
        ${fd && p.model ? `<button type="button" class="diagram-help" data-action="describe" aria-haspopup="dialog">${icon('book',18)} 그림 설명</button>` : ''}
        <span id="hint-status">${t.hintBeforeSubmit ? icon('check',16) + ' 힌트 봄' : fd && p.model ? '' : reminder}</span>
        <button class="hint-toggle" data-action="hint" aria-expanded="${open}" aria-controls="problem-hint"
          aria-describedby="${open ? 'problem-hint' : 'hint-status'}">
          ${icon(open ? 'close' : 'info',18)} ${label}
        </button>
      </div>
      ${question(p)}
      ${fd && p.model ? fracdivPicture(p) : ''}
      <div class="answer-row">
        ${fields(t.pad, p.answer.unit)}
        ${fd ? '' : '<div class="input-warning" role="alert"></div>'}
      </div>
      <div class="feedback">
        ${fd ? '<div class="input-warning" role="alert"></div>' : ''}
        <div id="problem-hint">${open ?
          `<div class="bubble hint-bubble">${buddy('hint',34)}<span>${prose(displayHint(p))}</span></div>` :
          retry ? '<span class="retry-note">다시 한번 생각해 볼까요?</span>' : ''}
        </div>
        ${open || retry ? '' : `<span class="pad-help">${t.pad.mixed ?
          '자연수 → 분자 → 분모 순서로 입력해요.' :
          fd ? '자연수는 분자만 · 분수는 다음 칸까지' : '분자부터 입력하고 <strong>다음 칸</strong>을 눌러요.'}</span>`}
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
  const kind = lesson.id === pyramidLessonId ? ' pyramid-lesson' : lesson.id === netLessonId ? ' net-lesson' : '';
  const layout = isSpaceLesson(lesson) ? ' decimal-lesson space-lesson' :
    isPropLesson(lesson) ? ' decimal-lesson prop-lesson' :
    isCircleLesson(lesson) ? ' decimal-lesson round-lesson circle-lesson' :
    isCylinderLesson(lesson) ? ' decimal-lesson round-lesson cylinder-lesson' :
    isDecdiv2Lesson(lesson) ? ' decimal-lesson decdiv2-lesson' :
    isFracdivLesson(lesson) ? ' fracdiv-lesson' :
    isVolumeLesson(lesson) ? ' decimal-lesson ratio-lesson graph-lesson volume-lesson' :
    isGraphLesson(lesson) ? ' decimal-lesson ratio-lesson graph-lesson' : isRatioLesson(lesson) ? ' decimal-lesson ratio-lesson' :
    isDecimalLesson(lesson) ? ' decimal-lesson' : isPrismLesson(lesson) ? ' prism-lesson' : '';
  return `<div class="lesson${layout}${kind}">
    <div class="lesson-head">
      <div class="lesson-bar"><a href="#/${t.mode==='wrong'?'wrong':'home'}" aria-label="나가기">${icon('close',26)}</a>
        <strong>${t.mode==='daily'?'오늘':names[t.stage]} &nbsp;${t.index+1}/${count}</strong>${syncLabel()}</div>
      <div class="track"><span style="width:${percent}%">${star('full',18)}</span></div>
    </div>
    ${body}
  </div>`;
}
