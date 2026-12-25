import { escape, icon, math, buddy } from './ui.js';
import { detailedSolution } from './explanations.js';
import { tutorSteps, classifyIntent } from './tutor-intent.js';
import { classifySafety, safetyCopy, helpLines } from './tutor-safety.js';

// 화면 문구. 질문·답은 data/math/tutor, 고정 안전 안내는 tutor-safety.js에 둔다.
const copy = {
  title:'이 기기 도움말', help:'도움이 필요해요', close:'닫기',
  local:'지금은 이 기기에 있는 설명을 볼 수 있어요.',
  privacy:'쓴 글은 저장하거나 밖으로 보내지 않아요.',
  choose:'어느 줄이 궁금해요?', change:'줄 바꾸기', back:'풀이로 돌아가기',
  ask:'어떤 점이 궁금해요?', write:'직접 쓰기', send:'물어보기',
  placeholder:'이름이나 학교는 빼고 써요.', cancel:'질문 고르기',
  ambiguous:'어느 쪽이 궁금했나요?', unknown:'아래 질문에서 궁금한 내용을 골라 볼까요?',
  long:'120자 안으로 줄여 주세요.', empty:'궁금한 점을 한 줄로 써 주세요.',
  answer:'답 칸 보기', safe:'지금은 안전이 먼저예요', previous:'바로 앞줄',
  missing:'설명 카드를 열지 못했어요. 풀이에서 한 줄씩 다시 볼까요?'
};
const limit = 120;
const segmenter = typeof Intl.Segmenter === 'function' ?
  new Intl.Segmenter('ko', {granularity:'grapheme'}) : null;
function count(text) {
  if (!segmenter) return Array.from(text.normalize('NFC')).length;
  let n = 0;
  for (const part of segmenter.segment(text)) n++;
  return n;
}

let finish = null;
export const tutorActive = () => finish !== null;
export function closeTutor(replacing = false) { finish?.(undefined, false, replacing); }

function action(name, label, extra = '') {
  return `<button type="button" data-tutor="${name}" ${extra}>${label}</button>`;
}
const lineNumber = i => `<span class="tutor-num">${i + 1}</span>`;
const text = s => math(s.replace(/(\d) ([mL])/g,'$1\u00a0$2'));

// Only a view of the current solution. This module never receives the stored study session.
export function openTutor(trigger, problem, catalog, onExit) {
  const box = document.getElementById('tutor');
  if (finish || !box || box.open || !box.showModal) return false;
  const lines = trigger.closest('.explanation').querySelectorAll('.solution-step');
  let steps;
  try { steps = catalog && tutorSteps(problem, detailedSolution(problem), catalog); }
  catch { steps = null; }
  const available = steps?.length && steps.length === lines.length;
  const scroller = {left:window.scrollX, top:window.scrollY, behavior:'instant'};
  const url = location.href;
  const events = new AbortController();
  const watch = (target, type, listener) => target?.addEventListener(type, listener, {signal:events.signal});
  const find = s => box.querySelector(s);
  const viewport = window.visualViewport;
  let index = -1, composing = false, away, ownsEntry = false, answers = 0;
  const header = `<header class="tutor-head">
    <h2 id="tutor-title">${copy.title}</h2>
    ${action('help',copy.help)}
    ${action('close',icon('close'),`aria-label="${copy.close}"`)}
  </header>`;
  const note = `<p class="tutor-local">${copy.local}<br>${copy.privacy}</p>`;
  const footer = `<footer>${action('resume',icon('back',18)+copy.back)}</footer>`;
  const idle = () => {
    clearTimeout(away);
    if (!find('.tutor-safety')) away = setTimeout(() => finish?.(), 600000);
  };
  function followAnswer() {
    const area = find('.tutor-scroll');
    const bubble = find('.tutor-thread>div:last-child .tutor-response');
    if (!area || !bubble || !find('.writing')) return;
    // If an earlier reply is being read, keep that position. Otherwise fit the
    // current reply above the keyboard, with room to scroll for longer text.
    const view = area.getBoundingClientRect(), last = bubble.getBoundingClientRect();
    if (last.top > view.bottom + 3) return;
    const delta = Math.min(last.top - view.top, last.bottom - view.bottom + 4);
    if (delta > 0) area.scrollTop += delta;
  }
  function fit() {
    const height = viewport?.height ?? innerHeight;
    box.style.setProperty('--view-h', height + 'px');
    box.style.setProperty('--view-w', (viewport?.width ?? innerWidth) + 'px');
    box.style.setProperty('--view-y', (viewport?.offsetTop || 0) + 'px');
    box.style.setProperty('--view-x', (viewport?.offsetLeft || 0) + 'px');
    box.classList.toggle('compact', height < 480);
    box.classList.toggle('short', height < 315);
    followAnswer();
  }
  function clearInput() {
    const field = find('textarea');
    if (field) field.value = '';
    composing = false;
  }
  function exit(target = trigger, popped = false, replacing = false) {
    if (!finish) return;
    clearTimeout(away);
    events.abort();
    clearInput();
    if (box.open) box.close();
    box.replaceChildren();
    box.removeAttribute('style');
    box.className = '';
    finish = null;
    onExit();
    if (location.href !== url) return;
    // A restore or route change owns navigation. Never race it with history.back().
    if (replacing) {
      if (ownsEntry && history.state?.deviceHelp) history.replaceState(null, '', url);
      return;
    }
    const restore = () => {
      if (tutorActive() || !target.isConnected || location.href !== url) return;
      if (target !== trigger) target.tabIndex = -1;
      target.focus({preventScroll:true});
      if (target === trigger) window.scrollTo(scroller);
      else target.scrollIntoView({block:'center',behavior:'instant'});
    };
    restore();
    if (!popped && ownsEntry && history.state?.deviceHelp === true) {
      window.addEventListener('popstate', () => requestAnimationFrame(restore), {once:true});
      history.back();
    } else if (popped) requestAnimationFrame(restore);
  }
  function keyboardFirst() {
    const field = find('textarea');
    if (field && field === document.activeElement && box.classList.contains('compact')) {
      field.blur();
      return true;
    }
    return false;
  }
  function push() {
    // Only a boolean marker. No line, question, problem or input in history.
    try {
      if (!history.state?.deviceHelp) history.pushState({deviceHelp:true}, '', url);
      ownsEntry = true;
    } catch { ownsEntry = false; }
  }
  function choose() {
    clearInput();
    box.innerHTML = header + `<section class="tutor-pick">
      <div class="tutor-welcome">${buddy('hint',48)}<h3>${copy.choose}</h3></div>
      ${note}
      ${available ? steps.map((s,i) => `<button type="button" data-step="${i}">
        ${lineNumber(i)}<span>${escape(s.title)}</span>${icon('more',18)}</button>`).join('') :
        `<p role="alert">${copy.missing}</p>`}
    </section>` + footer;
    find(`[data-step="${Math.max(index,0)}"]`)?.focus({preventScroll:true});
  }
  function safety(kind) {
    clearTimeout(away);
    clearInput();
    box.innerHTML = header + `<section class="tutor-safety" tabindex="-1" aria-labelledby="safety-heading">
      <h3 id="safety-heading">${icon('info')}${copy.safe}</h3>
      ${['unsafe','sexual'].includes(kind) ? `<p>${escape(safetyCopy[kind])}</p>` : ''}
      ${helpLines.map(line => `<p>${escape(line)}</p>`).join('')}
    </section>`;
    find('.tutor-safety').focus();
  }
  function options(indices) {
    find('.tutor-options').innerHTML = steps[index].questions.map((q,i) =>
      !indices || indices.includes(i) ?
        `<button type="button" data-question="${i}">${text(q.label)}</button>` : '').join('');
  }
  function select(i) {
    if (!available || !steps[i]) return;
    clearInput();
    index = i;
    answers = 0;
    // Reuse the actual displayed step, including accessible fraction and unit markup.
    const line = j => lines[j].querySelector('div').innerHTML;
    box.innerHTML = header + `<div class="tutor-panel">
      <section class="tutor-context">
        <div class="tutor-line-title"><h3 tabindex="-1">${lineNumber(i)}${escape(steps[i].title)}</h3>
          ${action('steps',copy.change)}</div>
        ${i ? `<div class="tutor-prev"><small>${copy.previous}</small>${line(i-1)}</div>` : ''}
        <div class="tutor-line">${line(i)}</div>
        ${action('expand',`${i+1}단계 다시 보기`)}
      </section>
      <section class="tutor-chat">
        <div class="tutor-scroll">
          ${note}
          <div class="tutor-prompt">${buddy('hint',36)}<b>${copy.ask}</b></div>
          <div class="tutor-thread" aria-live="polite" aria-relevant="additions"></div>
          <div class="tutor-options"></div>
        </div>
        <div class="tutor-controls">
          ${action('write',copy.write)}
          <div class="tutor-compose" hidden>
            <textarea rows="1" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off"
              aria-label="${copy.write}" aria-describedby="tutor-count" placeholder="${copy.placeholder}"></textarea>
            <div>${action('cancel',icon('back',20)+'<span>'+copy.cancel+'</span>',`aria-label="${copy.cancel}"`)}
              <small id="tutor-count"></small>${action('send',copy.send)}</div>
          </div>
        </div>
      </section>
    </div>` + footer;
    options();
    find('h3').focus({preventScroll:true});
  }
  function sizeField() {
    const field = find('textarea');
    if (!field) return;
    const length = count(field.value);
    const counter = find('#tutor-count');
    counter.textContent = `${length} / ${limit}자`;
    counter.classList.toggle('over', length > limit);
    field.style.height = 'auto';
    field.style.height = field.scrollHeight + 2 + 'px';
    followAnswer();
  }
  function editing(open) {
    if (!open) clearInput();
    find('[data-tutor="write"]').hidden = open;
    find('.tutor-compose').hidden = !open;
    find('.tutor-panel').classList.toggle('writing',open);
    if (open) {
      sizeField();
      find('textarea').focus({preventScroll:true});
    }
  }
  function reply(message, {label, choices, keep, point} = {}) {
    const area = find('.tutor-scroll');
    const thread = find('.tutor-thread');
    const follow = area.scrollHeight - area.clientHeight - area.scrollTop < 25 ||
      !thread.childElementCount || !!find('button:focus');
    if (!keep) editing(false);
    options(choices);
    const pair = document.createElement('div');
    // Render only reviewed local text. Never echo even a fragment of the typed question.
    pair.innerHTML = (label ? `<p class="tutor-label">${text(label)}</p>` : '') +
      `<div class="tutor-response">${text(message)}${point ? action('answer',copy.answer) : ''}</div>`;
    if (thread.childElementCount >= 4) thread.firstElementChild.remove();
    thread.append(pair);
    if (!keep) {
      find('[data-question]')?.focus({preventScroll:true});
    } else find('textarea').focus({preventScroll:true});
    if (follow || keep) area.scrollTop += pair.getBoundingClientRect().top - area.getBoundingClientRect().top - 8;
  }
  function answer(i) {
    const q = steps[index].questions[i];
    if (q) reply(q.answer,{label:q.label});
  }
  function send() {
    const field = find('textarea');
    if (!field || composing || find('.tutor-compose').hidden) return;
    const value = field.value;
    const kind = classifySafety(value);
    if (['danger','unsafe','sexual'].includes(kind)) return safety(kind);
    if (kind === 'private') return reply(safetyCopy.private);
    if (count(value) > limit) return reply(copy.long,{keep:true});
    if (!value.trim()) return reply(copy.empty,{keep:true});
    if (kind) return reply(safetyCopy[kind],{point:kind === 'answer' && ++answers > 1});
    const hits = classifyIntent(value,steps[index]);
    if (hits.length === 1) return answer(hits[0]);
    if (hits.length > 1) return reply(copy.ambiguous,{choices:hits.slice(0,2)});
    reply(copy.unknown);
  }
  function click(event) {
    const b = event.target.closest('button');
    if (!b || !box.contains(b)) return;
    idle();
    const {tutor,step,question} = b.dataset;
    if (step !== undefined) return select(Number(step));
    if (question !== undefined) return answer(Number(question));
    switch (tutor) {
      case 'steps': return choose();
      case 'close': return exit();
      case 'resume': return exit(lines[index] || trigger);
      case 'answer': return exit(trigger.closest('.explanation').querySelector('.solution-answer'));
      case 'help': return safety();
      case 'send': return send();
      case 'write': return editing(true);
      case 'cancel':
        editing(false);
        options();
        return find('[data-tutor="write"]').focus({preventScroll:true});
      case 'expand':
        find('textarea')?.blur();
        return find('.tutor-context').classList.toggle('expanded');
    }
  }
  choose();
  fit();
  try { box.showModal(); } catch { box.replaceChildren(); return false; }
  finish = exit;
  push();
  idle();
  find('[data-step]')?.focus({preventScroll:true});
  watch(box,'click',click);
  watch(box,'cancel',e => { e.preventDefault(); if (!keyboardFirst()) exit(); });
  watch(box,'close',() => { if (!box.open) exit(); });
  watch(box,'input',() => { idle(); sizeField(); });
  watch(box,'compositionstart',() => { composing = true; });
  watch(box,'compositionend',() => { composing = false; sizeField(); });
  watch(box,'keydown',event => {
    idle();
    if (event.target.matches('textarea') && event.key === 'Enter' &&
        !composing && !event.isComposing && event.keyCode !== 229) event.stopPropagation();
  });
  watch(window,'popstate',() => {
    if (location.href === url && keyboardFirst()) return push();
    exit(trigger,true);
  });
  watch(viewport,'resize',fit);
  watch(viewport,'scroll',fit);
  watch(window,'resize',fit);
  return true;
}
