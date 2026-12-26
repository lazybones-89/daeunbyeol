import { isSpaceLesson, pressSpace } from './space.js';
import { isCircleLesson, pressCircle } from './circle.js';
import { isCylinderLesson, pressCylinder } from './cylinder.js';
import { isPropLesson, pressProp } from './prop.js';
import { isDecdiv2Lesson, pressDecdiv2 } from './decdiv2.js';
import { spaceDescription } from './space-svg.js';
import { circleDescription } from './circle-svg.js';
import { cylinderDescription } from './cylinder-svg.js';
import { propDescription } from './prop-svg.js';
import { decdiv2Description } from './decdiv2-svg.js';
import { isFracdivLesson } from './fracdiv.js';
import { fracdivDescription } from './fracdiv-svg.js';
import { isVolumeLesson, pressVolume } from './volume.js';
import { volumeDescription } from './volume-svg.js';
import { isGraphLesson, pressGraph } from './graph.js';
import { graphDescription } from './graph-svg.js';
import { isRatioLesson, paired, pressRatio } from './ratio.js';
import { takeRecoveryToken } from './recovery.js';
import { loadData, recommended, dailyLesson, reviewLesson } from './data.js';
import { fresh, load, save, backup, restore, changed } from './store.js';
import { watchSync, lastSync, failedCount, flush, pendingCount, watchWishes, wishHistory, retryWish, flushWishes } from './sync.js';
import { begin, grade, advance, markStudy, toggleHint, currentProblem } from './study.js';
import { press, pressNatural, pressDecimal } from './keypad.js';
import { isDecimalLesson } from './decimal.js';
import { decimalDescription } from './decimal-svg.js';
import { model } from './illustrations.js';
import { prismDescription } from './prism-svg.js';
import { isPrismLesson } from './prism.js';
import { netDescription } from './net-svg.js';
import { pyramidDescription } from './pyramid-svg.js';
import { lessonView, canTutor } from './lesson.js';
import { openTutor, closeTutor, tutorActive } from './tutor.js';
import { icon, chime, toast, escape } from './ui.js';
import { home, units, settings, result, wrong, records, summary, menu } from './pages.js';
import { showDad, showRecovery } from './dad.js';

import { wishesPage, receiptsPage, chooseWish, openDaily } from './wishes.js';

const root = document.getElementById('app');
const tabs = document.getElementById('tabs');
const dialog = document.getElementById('dialog');
const pages = { home, units, settings, result, wrong, records };
let wishFrom = 'home';
let data, state, page, study, leaveDad, term = 0, clock, syncStatus, localError = false;

function status(text = syncStatus) {
  syncStatus = text;
  const label = localError ? '저장 대기' : text;
  document.querySelectorAll('.sync').forEach(el => {
    el.innerHTML = icon(label==='저장 대기'?'wait':label==='기기에 저장됨'?'check':'saved',16) + label;
  });
  const last = document.getElementById('last-sync');
  if (last) {
    const time = lastSync();
    last.textContent = localError ? '이 기기의 저장 공간을 확인해 주세요.' :
      time ? '마지막 전송 · ' + new Date(time).toLocaleString('ko-KR') : '';
  }
  const failed = document.getElementById('failed-sync');
  if (failed) {
    const count = failedCount();
    failed.hidden = count === 0;
    failed.textContent = count ? '보내지 못한 기록 ' + count + '건은 이 기기에 따로 보관했어요.' : '';
  }
}
function persist() {
  if (changed()) { refreshState(); return; }
  localError = !save(state);
  if (localError) toast('이 기기에 저장할 수 없어요. 설정에서 진도를 백업해 주세요.');
}

// Other windows may have finished a lesson or imported a backup while this one slept.
function refreshState() {
  if (!changed()) return false;
  closeTutor(true);
  state = load(data.lessons);
  if (!state) { location.reload(); return true; }
  if (page === 'dad') return true;
  if (study) {
    const other = study.mode === 'practice' ? state.lessons[study.lessonId]?.resumeAt :
      study.mode === 'daily' ? state.dailySession : state.extra;
    if (other?.id !== study.id) {
      study = null;
      location.hash = '#/home';
      return true;
    }
    study = other;
    clock = document.hidden ? null : performance.now();
  }
  render();
  return true;
}

function tick() {
  if (!study || clock == null || tutorActive()) return;
  const now = performance.now();
  const delta = Math.max(0,Math.round(now-clock));
  study.elapsed += delta;
  study.questionMs += delta;
  clock = now;
}

// 아빠 리포트의 분모는 현재 공개한 레슨 수다. 공용 단원명과 저장된 제목은 유지한다.
function reportUnits({terms}) {
  return {terms:terms.map(term => ({...term, units:term.units.map(u =>
    u.completionLessonIds?.some(id => !u.lessons.some(l => l.id === id)) ?
      {...u, title:u.title + ' (공개 레슨 기준)'} : u)}))};
}

function render() {
  document.documentElement.classList.toggle('large', state.settings.fontSize==='large' && page!=='dad');
  tabs.hidden = ['lesson','dad','result','wishes'].includes(page);
  if (!tabs.hidden) tabs.innerHTML = menu(page);
  if (page === 'dad' && location.hash === '#/dad/recovery') {
    leaveDad = showRecovery(root, takeRecoveryToken());
  }
  else if (page === 'dad') leaveDad = showDad(root, reportUnits(data.units), data.lessons, data.wishes);
  else if (page === 'wishes') root.innerHTML = location.hash === '#/wishes/history' ?
    receiptsPage(data) : wishesPage(data, state, wishFrom);
  else if (study) root.innerHTML = lessonView(data.lessons.get(study.lessonId), study);
  else root.innerHTML = pages[page](data, state, term);
  status();
}

function route() {
  closeTutor(true);
  if (dialog.open) dialog.close();
  if (leaveDad) { leaveDad(); leaveDad = null; }
  if (study) { tick(); persist(); study = null; }
  if (changed()) state = load(data.lessons);
  if (!state) { location.reload(); return; }
  clock = null;
  const [path, search] = location.hash.slice(2).split('?');
  const [name, id] = path.split('/');
  if (name === 'wishes') {
    const from = history.state?.wishFrom ?? (page === 'wishes' ? wishFrom : page);
    wishFrom = ['result','records'].includes(from) ? from : 'home';
    history.replaceState({wishFrom}, '', location.hash);
  }
  page = name;
  // Old printed links must still reach the original fraction lesson.
  const lesson = data.lessons.get(id === '6-1-1' ? 'm6-1-01-b' : id);
  if (page === 'lesson' && lesson) {
    const params = new URLSearchParams(search);
    let mode = params.get('mode');
    if (!['review','wrong','retry','daily'].includes(mode)) mode = 'practice';
    const paused = state.lessons[lesson.id]?.resumeAt;
    if (mode !== 'daily' && paused?.stage==='review') mode = 'practice';
    if (['review','wrong'].includes(mode) && state.extra) mode = state.extra.mode;
    study = begin(state,lesson,mode,params.get('problem'),params.get('other') === '1');
    if (study) {
      clock = document.hidden ? null : performance.now();
      persist();
    }
  }
  if (!Object.hasOwn(pages,page) && page!=='dad' && page!=='wishes' && !study) {
    page='home';
    history.replaceState(null,'','#/home');
  }
  document.title = (page==='dad'?'아빠 보기 · ':study?data.lessons.get(study.lessonId).title + ' · ':'') + '다은별';
  render();
  window.scrollTo(0,0);
}

function showModal(title, description, buttons, code) {
  if (dialog.open) dialog.close();
  dialog.innerHTML = `<h2 id="dialog-title">${title}</h2><p>${description}</p>
    ${code !== undefined ? '<textarea maxlength="100000" aria-label="백업 코드" spellcheck="false"></textarea>' : ''}
    <p role="alert"></p><div class="actions"><button type="button" class="btn" data-cancel>닫기</button></div>`;
  const box = dialog.querySelector('textarea');
  if (box) { box.value = code; box.readOnly = Boolean(code); }
  dialog.querySelector('[data-cancel]').onclick = () => dialog.close();
  for (const [text, run] of buttons) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn primary';
    button.textContent = text;
    button.onclick = () => run(box);
    dialog.querySelector('.actions').append(button);
  }
  dialog.showModal();
}

async function copy(text, box) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const field = box || document.createElement('textarea');
    if (!box) {
      field.value = text;
      field.readOnly = true;
      document.body.append(field);
    }
    field.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { /* offer manual copy */ }
    if (!box) field.remove();
    if (!copied) {
      if (box) dialog.querySelector('[role=alert]').textContent = '글을 길게 눌러 복사해 주세요.';
      else showModal('공부 요약', '요약을 길게 눌러 복사해 주세요.',[],text);
      return;
    }
  }
  dialog.close();
  toast('복사했어요!');
}
async function share() {
  const text = summary(data,state);
  if (navigator.share) {
    try { await navigator.share({ text }); return; }
    catch (err) { if (err.name==='AbortError') return; }
  }
  await copy(text);
}
function replaceState(next) {
  closeTutor(true);
  if (!save(next)) return showModal('저장 공간 확인', '이 기기에 저장할 공간이 부족해요.',[]);
  localError = false;
  state = next;
  dialog.close();
  if (!page) { location.reload(); return; }
  location.hash = '#/home';
}
const actions = {
  sync() { void flush(); void flushWishes(); },
  daily() { openDaily(dialog, state, dailyLesson(data), recommended(data, state)); },
  reload() { location.reload(); },
  share,
  async backup() {
    const code = await backup(state);
    showModal('진도 백업 코드','이 코드를 복사해 안전한 곳에 보관해 주세요.',[
      ['복사하기', box => copy(box.value, box)]
    ],code);
  },
  import() {
    showModal('진도 불러오기','백업 코드를 붙여 넣어 주세요.',[
      ['코드 확인', async box => {
        try {
          const next = await restore(box.value, data.lessons);
          if (box.isConnected && dialog.open) showModal('진도를 바꿀까요?',
            '이 기기의 진도를 백업으로 바꿔요. 백업의 예상 별은 '+ next.stars +'개예요.',[['불러오기', () => replaceState(next)]]);
        } catch { dialog.querySelector('[role=alert]').textContent = '백업 코드를 다시 확인해 주세요.'; }
      }]
    ],'');
  },
  reset() {
    const queued = pendingCount() + wishHistory().filter(row=>row.status === 'pending').length;
    showModal('진도를 초기화할까요?', '이 기기의 별, 배지, 복습 노트와 공부 기록을 지워요. 전송 대기 중인 기록은 '+queued+'건이에요.', [
      ['계속', () => showModal('마지막으로 확인해 주세요.', '지우면 되돌릴 수 없어요. 전송 대기 기록, 소원 내역과 아빠 리포트는 남아요.', [
        ['초기화', () => replaceState(fresh())]
      ])]
    ]);
  },
  review() {
    const lesson = reviewLesson(data, state);
    if (lesson) location.hash = '#/lesson/' + lesson.id + '?mode=review';
    else render();
  }
};

function studyAction(button) {
  if (!root.contains(button) || dialog.open) return;
  const { action, field, key, choice, option, view } = button.dataset;
  const lesson = data.lessons.get(study.lessonId);
  const unit = data.unitOf.get(lesson.id);
  if (view !== undefined && study.stage === 'concept') {
    const demo = button.closest('.prism-demo');
    if (demo) {
      const card = lesson.concept[study.index];
      demo.outerHTML = model(lesson.id, study.index, Number(view), card);
      if (card.after) root.querySelector('.concept .bubble span').textContent =
        view === '1' ? card.after : card.prompt;
      root.querySelector('.prism-switch [aria-pressed="true"]')?.focus({preventScroll:true});
    }
    return;
  }
  const prism = isPrismLesson(lesson);
  const decimal = isDecimalLesson(lesson);
  const graph = isGraphLesson(lesson);
  const volume = isVolumeLesson(lesson);
  const ratio = volume || graph || isRatioLesson(lesson);
  const fracdiv = isFracdivLesson(lesson);
  const dec2 = isDecdiv2Lesson(lesson);
  const space = isSpaceLesson(lesson), prop = isPropLesson(lesson);
  const circle=isCircleLesson(lesson), cylinder=isCylinderLesson(lesson);
  const single = prism || decimal || ratio || fracdiv || dec2 || space || prop || circle || cylinder;
  const p = single && ['practice','review','wrong'].includes(study.stage) ? currentProblem(lesson,study) : null;
  if ((space || prop || circle || cylinder) && (field!==undefined || key)) {
    if (!p || canTutor(study)) return;
    const two = ['ratio','share'].includes(p.answer.kind);
    if (field!==undefined && (!two || !/^[12]$/.test(field))) return;
    if (key && key!=='submit' && (p.answer.kind==='choice' ||
        (!/^(?:\d|del)$/.test(key) && !(key==='.' && p.answer.kind==='decimal') && !(key==='next' && two)))) return;
  }
  if (action==='describe' && (space || prop || circle || cylinder)) {
    const describe = circle ? circleDescription : cylinder ? cylinderDescription : space ? spaceDescription : propDescription;
    if (p) showModal('그림 설명',escape(describe(p)),[]);
    return;
  }
  if (dec2 && (field!==undefined || key)) {
    if (!p || canTutor(study)) return;
    if (field!==undefined && (!/^[12]$/.test(field) || p.answer.kind!=='remainder')) return;
    if (key && (!/^(?:\d|\.|next|del|submit)$/.test(key) ||
        (key==='next' && p.answer.kind!=='remainder'))) return;
  }
  if (action==='describe' && dec2) {
    if (p) showModal('그림 설명',escape(decdiv2Description(p)),[]);
    return;
  }
  if (fracdiv && (field!==undefined || key)) {
    if (!p || canTutor(study)) return;
    if (field!==undefined && (!/^[012]$/.test(field) || (field==='0' && !study.pad.mixed))) return;
    if (key && !/^(?:\d|del|next|mix|submit)$/.test(key)) return;
  }
  if (action==='describe' && fracdiv) {
    if (p?.model) showModal('그림 설명',escape(fracdivDescription(p)),[]);
    return;
  }
  if (ratio && (field!==undefined || key)) {
    if (!p || canTutor(study)) return;
    if (field!==undefined && (!paired(p) || !/^[12]$/.test(field))) return;
    if (key && (key!=='submit' && p.answer.kind==='choice' || !/^(?:\d|\.|del|next|submit)$/.test(key))) return;
  }
  if (action === 'describe' && (graph || volume) && p?.model) {
    showModal('그림 설명', escape(volume ? volumeDescription(p) : graphDescription(p)), []);
    return;
  }
  if (action === 'describe' && p && !ratio) {
    const describe = p.params.diagram === 'pyramid' ? pyramidDescription :
      p.params.diagram === 'net' ? netDescription : prismDescription;
    showModal('그림 설명', escape(decimal ? decimalDescription(p) : describe(p.figure)), []);
    return;
  }
  if (option !== undefined && (!p?.options?.some(o => o.id === option) || canTutor(study))) return;
  if (decimal && (field!==undefined || (key && (!p || canTutor(study) || !/^(?:\d|\.|del|submit)$/.test(key))))) return;
  if (prism && p && key && key !== 'submit' && (p.answer.kind !== 'natural' || !/^(?:\d|del)$/.test(key))) return;
  tick();
  if (!single) markStudy(state, study);
  const prefixZero = (decimal || ratio || dec2 || circle || cylinder) && key==='.' && study.pad.values[dec2?study.pad.active:1]==='';
  let warning;
  if (action === 'hint') {
    if (!toggleHint(study)) return;
    if (!single) warning = root.querySelector('.input-warning')?.textContent;
  }
  else if (option !== undefined) study.optionId = option;
  else if (field !== undefined) study.pad.active = Number(field);
  else if (key === 'submit') {
    warning = grade(state,lesson,study);
    if (study.feedback === 'correct' && state.settings.sound) chime();
  } else if (fracdiv && key) press(study.pad,key);
  else if (p && key) warning = circle ? pressCircle(p,study.pad,key) :
    cylinder ? pressCylinder(p,study.pad,key) : space ? pressSpace(p,study.pad,key) :
    prop ? pressProp(p,study.pad,key) : dec2 ? pressDecdiv2(p,study.pad,key) :
    volume ? pressVolume(p,study.pad,key) :
    graph ? pressGraph(p,study.pad,key) :
    ratio ? pressRatio(p,study.pad,key) : decimal ? pressDecimal(study.pad,key) : pressNatural(study.pad,key);
  else if (key) press(study.pad,key);
  else if (action==='prev' && study.stage==='concept' && study.index > 0) study.index--;
  else if (action==='next' || choice!==undefined) {
    if (study.stage==='example') {
      const e = lesson.examples[study.index];
      if (study.steps===e.blankStep && e.choices[choice] !== e.steps[e.blankStep]) {
        study.message = (study.message ? e.feedback : e.hint) || '÷2는 × 1/2과 같아요. 한 번 더 골라 봐요.';
        persist();
        return render();
      }
      study.message = '';
    }
    if (single) markStudy(state,study);
    if (advance(state,lesson,study,unit.id,unit.lessons,unit.completionLessonIds)) {
      persist();
      study = null;
      history.replaceState(null,'','#/result');
      route();
      return;
    }
    window.scrollTo(0,0);
  }
  if (single && !warning && action !== 'next' && choice === undefined) markStudy(state,study);
  persist();
  render();
  const box = root.querySelector('.input-warning');
  if (warning && box) box.textContent = warning;
  if ((ratio || dec2 || prop) && field!==undefined) root.querySelector('.ratio-entry')?.focus({preventScroll:true});
  if (prefixZero && !warning && box) box.textContent = '0을 앞에 붙였어요. 점 뒤를 채워요.';
  if (option !== undefined) root.querySelector('[data-option][aria-checked="true"]')?.focus({preventScroll:true});
  if (p && key && (key !== 'submit' || warning)) root.querySelector(`[data-key="${key}"]`)?.focus({preventScroll:true});
  if (action === 'hint') {
    root.querySelector('[data-action="hint"]')?.focus({ preventScroll:true });
  } else if (key === 'submit' && !warning) {
    window.scrollTo(0,0);
    const message = root.querySelector('.retry-note, .solution-top .bubble');
    if (message) {
      message.tabIndex = -1;
      message.focus({ preventScroll:true });
    }
  }
}

// Device help owns no study state. Freeze both clocks before entering it.
function explainLine(button) {
  if (page !== 'lesson' || document.hidden || dialog.open || !canTutor(study) ||
      button !== root.querySelector('.explanation [data-action="tutor"]') ||
      !button.getClientRects().length || !root.querySelector('.detailed-solution')?.getClientRects().length) return;
  const session = study;
  const problem = currentProblem(data.lessons.get(session.lessonId),session);
  tick();
  clock = null;
  const resume = () => {
    if (study === session && !document.hidden && !changed()) clock = performance.now();
  };
  if (!openTutor(button, problem, data.tutor, resume)) resume();
}

function handleClick(event) {
  const button = event.target.closest('button');
  if (!button || page==='dad' || tutorActive()) return;
  if (refreshState()) return;
  if (button.dataset.action === 'tutor') return explainLine(button);
  if (study) return studyAction(button);
  const {action,term: index, note,font,sound} = button.dataset;
  if (page === 'wishes') {
    if (button.dataset.wish) chooseWish(dialog, data.wishes, button.dataset.wish);
    else if (button.dataset.resend) retryWish(button.dataset.resend);
    return;
  }
  if (action) return actions[action]();
  if (note) {
    const owner = data.ownerOf.get(note);
    if (owner) location.hash = '#/lesson/' + owner.id + '?mode=wrong&problem=' + note;
    return;
  }
  if (index !== undefined) term = Number(index);
  if (font) state.settings.fontSize = font;
  if (sound) { state.settings.sound = sound === 'yes'; if (state.settings.sound) chime(); }
  if (font || sound) persist();
  render();
}

// 화면 버튼과 같은 저장 상태 확인 경로를 거친다. 대화창·상담의 키 입력은 가로채지 않는다.
function exerciseKey(e) {
  if (!study || e.defaultPrevented || document.hidden || e.isComposing || e.keyCode===229 ||
      e.ctrlKey || e.metaKey || e.altKey || (e.shiftKey && e.key!==':') || dialog.open || tutorActive() ||
      e.target.closest('input,textarea,select,[contenteditable],dialog')) return;
  const fractionPad=root.querySelector('.fracdiv-lesson .pad');
  if (fractionPad) {
    if (e.key==='Enter' && e.target.closest('button,a')) {
      if (e.repeat) e.preventDefault();
      return;
    }
    const key=({Backspace:'del',Enter:'submit','/':'next',ArrowRight:'next',m:'mix'})[e.key] ||
      (/^[0-9]$/.test(e.key)?e.key:'');
    if (!key && e.key!=='ArrowLeft') return;
    e.preventDefault();
    if (e.repeat && (key==='mix'||key==='submit')) return;
    if (e.key==='ArrowLeft') {
      const fields=[...root.querySelectorAll('.fields [data-field]')];
      const i=fields.findIndex(el=>el.getAttribute('aria-pressed')==='true');
      fields[(i+fields.length-1)%fields.length]?.click();
    } else fractionPad.querySelector(`[data-key="${key}"]`)?.click();
    const entry=root.querySelector('.fracdiv-lesson .fields');
    if (entry) {
      entry.tabIndex=-1;
      entry.focus({preventScroll:true});
    }
    return;
  }
  if (!root.querySelector('.decimal-pad,.ratio-pad')) return;
  const pad=root.querySelector('.ratio-pad') || root.querySelector('.decimal-pad');
  if (pad.querySelector('[data-option]') && /^[123]$/.test(e.key)) {
    e.preventDefault();
    pad.querySelectorAll('[data-option]')[Number(e.key)-1]?.click();
    root.querySelector('.pick-value')?.setAttribute('tabindex','-1');
    root.querySelector('.pick-value')?.focus({preventScroll:true});
    return;
  }
  const fields=pad.querySelector('[data-key="next"]');
  if (fields && ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','/',':'].includes(e.key)) {
    e.preventDefault();
    if (/^Arrow/.test(e.key)) root.querySelector('[data-field="'+(/Right|Down/.test(e.key)?2:1)+'"]')?.click();
    else fields.click();
    root.querySelector('.ratio-entry')?.focus({preventScroll:true});
    return;
  }
  if (e.key==='Enter' && e.target.closest('button,a')) {
    if (e.repeat) e.preventDefault();
    return;
  }
  const key = e.code==='NumpadDecimal' ? '.' : e.key==='Backspace' ? 'del' :
    e.key==='Enter' ? 'submit' : /^[0-9.]$/.test(e.key) ? e.key : '';
  if (!key) return;
  e.preventDefault();
  if (e.repeat && key==='submit') return;
  pad.querySelector(`[data-key="${key}"]`)?.click();
  if (key!=='submit' || root.querySelector('.input-warning:not(:empty)'))
    root.querySelector('.decimal-value,.ratio-entry')?.focus({preventScroll:true});
}

function bind() {
  document.addEventListener('keydown',exerciseKey);
  window.addEventListener('hashchange',route);
  window.addEventListener('storage', refreshState);
  window.addEventListener('pageshow', () => {
    if (!refreshState() && study && !document.hidden && !tutorActive() && clock == null) clock = performance.now();
  });
  root.addEventListener('click',handleClick);
  root.addEventListener('keydown', e => {
    if (!e.target.matches('[data-option]') || !study || tutorActive()) return;
    const step = {ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];
    if (!step) return;
    e.preventDefault();
    const group = [...root.querySelectorAll('[data-option]')];
    group[(group.indexOf(e.target) + step + group.length) % group.length].click();
  });
  let start;
  root.addEventListener('touchstart', e => {
    start = !e.target.closest('button') && e.target.closest('[data-swipe]') ? e.touches[0] : null;
  }, {passive:true});
  root.addEventListener('touchend', e => {
    if (!start || study?.stage!=='concept') return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5)
      root.querySelector(dx<0?'[data-action=next]':'[data-action=prev]')?.click();
    start=null;
  }, {passive:true});
  const pause = () => {
    closeTutor();
    if (study && !changed()) { tick(); persist(); clock = null; }
  };
  window.addEventListener('pagehide', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else if (refreshState()) return;
    else if (study && !tutorActive()) clock = performance.now();
    else if (page==='home' || page==='records' || page==='wrong') render();
  });
  watchSync(status);
  watchWishes(() => {
    if (page === 'wishes' && location.hash === '#/wishes/history') render();
  });
}

async function open() {
  data = await loadData();
  state = load(data.lessons);
  if (!state) {
    root.innerHTML = '<div class="page"><h1>진도를 읽지 못했어요.</h1><p>기존 기록은 그대로 두었어요. 백업 코드를 불러오거나 초기화할 수 있어요.</p><button class="btn primary">백업으로 복구하기</button><button class="btn retry-load">다시 열기</button><button class="reset">이 기기 진도 초기화</button></div>';
    root.querySelector('.btn').onclick = actions.import;
    root.querySelector('.reset').onclick = actions.reset;
    root.querySelector('.retry-load').onclick = () => location.reload();
    return;
  }
  bind();
  route();
  navigator.storage?.persist?.().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() =>
    toast('오프라인 준비를 마치지 못했어요. 인터넷 연결을 확인해 주세요.'));
}
open().catch(err => {
  console.error(err);
  root.innerHTML = '<div class="page"><h1>다은별을 열지 못했어요.</h1><p>진도는 그대로 두었어요. 인터넷에 연결한 뒤 다시 시도해 주세요.</p><button class="btn primary">다시 열기</button></div>';
  root.querySelector('button').onclick = () => location.reload();
});
