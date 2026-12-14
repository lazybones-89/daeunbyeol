import { icon, buddy, heading, syncLabel, star, dots } from './ui.js';
import { today, shift, weekCount, due } from './review.js';
import { badgeNames, earned } from './study.js';
import { sticker } from './illustrations.js';
import { isConfigured } from './sync.js';

const sections = [['home','홈'],['records','내 기록'],['settings','설정']];
export const menu = page => sections.map(([id, label]) =>
  `<a href="#/${id}" ${page===id || (page==='units'&&id==='home') || (page==='wrong'&&id==='records')?'aria-current="page"':''}>
    ${icon(id,24)}${label}</a>`).join('');
const shell = s => `<div class="page">${s}</div>`;
const choices = (key, values, selected) => `<div class="toggle">${values.map(([value,label]) =>
  `<button data-${key}="${value}" aria-pressed="${value===selected}">${label}</button>`).join('')}</div>`;
const stats = state => `<div class="stats"><span>${star('full',19)} ${state.stars}개</span>
  <span>${icon('calendar',17)} 이번 주 ${weekCount(state)}/7일</span></div>`;
const rack = ids => `<div class="badges">${ids.map(id => `<span>${star('shine',27)} ${badgeNames[id] || '공부 배지'}</span>`).join('')}</div>`;
const done = (u,s) => u.lessons.filter(l=>s.lessons[l.id]?.done).length;
function progress(u,s) {
  return `<div class="progress"><progress value="${done(u,s)}" max="${u.lessons.length}" aria-label="${u.title} 진도"></progress>
    <small>진행 ${done(u,s)}/${u.lessons.length}</small></div>`;
}

export function home({lesson,unit,subjects}, s) {
  const progress = s.lessons[lesson.id];
  const paused = progress?.resumeAt;
  const ready = due(s);
  const resumeReview = paused?.stage==='review' || s.extra;
  const greeting = s.studyDays.length && s.studyDays.every(d => d < shift(today(),-6)) ? '다은, 반가워요!' : '안녕, 다은!';
  return `<div class="home">
    <header class="sky">
      <div class="brand"><b>${star('shine',29)} 다은별</b>${syncLabel()}</div>
      <h1>${greeting}</h1>${stats(s)}
      <div class="sky-buddy">${buddy('default',130)}</div>
    </header>
    <div class="home-content">
      <section class="card resume">
        <img src="./assets/book.svg" alt="" class="book-art">
        <div class="meta"><span>수학</span> 6학년 1학기 · ${unit.no}단원</div>
        <h2>${unit.title}</h2>
        <p>${lesson.title}</p>
        ${paused ? dots(paused.stage==='practice'?paused.index + Number(['correct','solution'].includes(paused.feedback)):0, lesson.problems.length):''}
        <a class="btn primary" href="#/lesson/${lesson.id}">${paused?'이어서 풀기':progress?.done?'한 번 더 공부하기':'첫 공부 시작하기'} ${icon('arrow',23)}</a>
      </section>
      ${resumeReview || ready.length ? `<button class="review-link" data-action="review">${star('shine',26)}
        ${s.extra?.mode==='wrong'?'다시 풀기':'오늘의 복습'} · ${resumeReview?'이어서 하기':ready.length+'문제'} ${icon('more',19)}</button>` : ''}
      <h2 class="subjects-title">내 과목</h2>
      <div class="subjects">${subjects.map(x => {
        const open = x.status==='open';
        const inner = `${sticker(x.icon)}<strong>${x.title}</strong><small>${open?'6학년 1학기':'준비 중'}</small>`;
        return open ? `<a href="#/units">${inner}${icon('more',16)}</a>` : `<div>${inner}</div>`;
      }).join('')}</div>
    </div>
  </div>`;
}

export function units({units}, s, term) {
  return shell(heading('수학') + choices('term',units.terms.map((t,i)=>[i,t.title]),term) +
    units.terms[term].units.map(u => {
      const title = `<b class="unit-no">${u.no}</b><h2>${u.title}</h2>`;
      return !u.lessons.length ? `<div class="card unit soon">${title}<small>준비 중</small></div>` :
        `<details class="card unit" open><summary><div>${title}${done(u,s)?star('shine',22):''}${icon('down')}</div>${progress(u,s)}</summary>
        ${u.lessons.map(l => {
          const p = s.lessons[l.id];
          return `<a href="#/lesson/${l.id}">${p?.done?star('full',18):''}${l.title} <span>${p?.resumeAt?'이어서':p?.done?'완료 · 다시 풀기':'시작'} ${icon('more',18)}</span></a>`;
        }).join('')}</details>`;
    }).join(''));
}

function calendar(s) {
  const days = Array.from({length:14},(_,i)=>shift(today(),i-13));
  return `<div class="calendar">
    ${days.slice(0,7).map(d=>`<small>${'일월화수목금토'[new Date(d+'T12:00').getDay()]}</small>`).join('')}
    ${days.map(d=>`<span aria-label="${d} ${s.studyDays.includes(d)?'공부한 날':''}" class="${s.studyDays.includes(d)?'studied':''} ${d===today()?'today':''}">${Number(d.slice(-2))}</span>`).join('')}</div>`;
}

export function records({unit},s) {
  return shell(heading('내 기록') + `<div class="card record-count">
    <div><small>모은 별</small><h2>${star()} ${s.stars}개</h2></div><div><small>이번 주 공부</small><h2>${icon('calendar')} ${weekCount(s)}/7일</h2></div>
  </div>
  <a class="card note-link" href="#/wrong"><div><h2>복습 노트</h2><p>다시 만날 문제 ${s.wrongNote.length}개</p></div>
    <strong>${s.wrongNote.length?'지금 다시 풀기':'노트 보기'} ${icon('more',18)}</strong></a>
  <section class="card"><h2>최근 2주</h2>${calendar(s)}</section>
  <section class="card"><h2>단원별 진도</h2><p>1학기 · ${unit.no}단원 ${unit.title}</p>${progress(unit,s)}</section>
  <section class="card"><h2>모은 배지</h2>${s.badges.length ? rack(s.badges) : '<p>첫 공부를 마치면 배지를 받을 수 있어요.</p>'}</section>`);
}

export function wrong({lesson,unit},s) {
  const main = s.lessons[lesson.id]?.resumeAt;
  const paused = s.extra || main?.stage === 'review';
  return shell(heading('복습 노트','records') +
    `<p class="intro">두 번 연속 맞히면 졸업해요. 지금까지 ${s.graduated}문제를 졸업했어요.</p>
    ${paused?'<button data-action="review" class="btn primary">이어서 풀기</button>':''}
    ${s.wrongNote.length ? s.wrongNote.map(n => `<section class="card">
      <small>${unit.no}단원 · ${unit.title}</small>
      <h2>${lesson.problems.find(p=>p.id===n.problemId).label}</h2>
      <p>다음 복습 · ${n.nextReview<=today()?'오늘':n.nextReview} &nbsp; 맞힌 횟수 ${n.streak}/2</p>
      ${paused?'':`<button class="btn" data-note="${n.problemId}">다시 풀기 ${icon('arrow',18)}</button>`}
    </section>`).join('') : `<div class="card empty">${buddy('default',70)}<h2>다시 만날 문제가 없어요.</h2><a class="btn" href="#/home">홈으로</a></div>`}`);
}

export function settings(data, s) {
  return shell(heading('설정') + `<section class="card settings">
    <h2>글자 크기</h2>${choices('font',[['normal','보통'],['large','크게']],s.settings.fontSize)}
    <h2>효과음</h2>${choices('sound',[['yes','켜짐'],['no','꺼짐']],s.settings.sound?'yes':'no')}
  </section>
  <section class="card"><h2>저장 상태</h2>
    <p>진도는 이 기기에 자동 저장돼요.</p>
    <p>${isConfigured()?'인터넷에 연결되면 공부 기록을 보내요.':'인터넷 저장소를 설정하면 이전 기록도 보낼 수 있어요.'}</p>
    <p id="last-sync"></p>
    <p id="failed-sync" hidden></p>
    ${isConfigured()?'<button class="btn" data-action="sync">다시 보내기</button>':''}
  </section>
  <section class="card"><h2>진도 백업</h2><p>다른 기기에서 이어서 공부하려면 백업 코드를 옮겨 주세요.</p>
    <button class="btn" data-action="backup">백업 코드 만들기</button>
    <button class="btn" data-action="import">진도 불러오기</button>
  </section>
  <button class="reset" data-action="reset">이 기기 진도 초기화</button>`);
}

export function result({lesson,unit},s) {
  const r = s.result;
  if (!r) return shell(heading('공부 결과') + '<div class="card empty"><p>공부를 마치면 결과를 볼 수 있어요.</p><a href="#/home" class="btn primary">홈으로</a></div>');
  const total = earned(r.reward);
  const title = r.mode==='practice' ? '레슨 완료' : r.mode==='review' ? '오늘의 복습 완료' : '다시 풀기 완료';
  const praise = r.reward.retry ? '다시 풀어 맞혔어요. 오늘 공부 정말 알찼어요.' : '차분하게 끝까지 해냈어요. 다은, 수고 많았어요!';
  return `<div class="result"><header class="sky">
    ${syncLabel()}${buddy('celebrate',82)}
    <h1>${total?star('shine',30)+' 별 '+ total+'개 획득!':title+'!'}</h1><p>${praise}</p>
    </header>
    <div class="home-content">
      <section class="card"><h2>${unit.no}단원 · ${lesson.title}</h2>
        ${[['lesson','레슨 완료'],['retry','다시 풀기'],['review','오늘의 복습']].filter(([key])=>r.reward[key]).map(([key,label])=>
          `<p class="result-line">${label} <b>${star()} +${r.reward[key]}</b></p>`).join('')}
        <p class="result-line">맞힌 문제 <b>${r.score}/${r.total}</b></p>
        <p class="result-line">이번 주 공부 <b>${weekCount(s)}/7일</b></p>
      </section>
      ${r.badges.length?`<div class="card"><h2>새로 받은 배지</h2>${rack(r.badges)}</div>`:''}
      <a class="btn primary" href="#/home">홈으로</a>
      <div class="share"><button data-action="share">${icon('letter',20)} 아빠에게 보내기</button>
        <small>오늘 공부한 내용을 보낼 수 있어요.</small></div>
    </div></div>`;
}

export function summary({unit, lesson},s) {
  if (s.result.mode === 'review') return `[다은별] 오늘의 복습까지 깔끔하게 끝! 다은별에서 ⭐ ${s.stars}개째 모았어요.`;
  if (s.result.mode === 'wrong') return `[다은별] 다은이가 오늘 다시 풀기를 마쳤어요! ⭐ 누적 별 ${s.stars}개 · 이번 주 ${weekCount(s)}/7일 공부`;
  return `[다은별] 다은이가 오늘 '${unit.no}단원 ${lesson.title}' 레슨을 끝까지 완료했어요! ⭐ 누적 별 ${s.stars}개 · 이번 주 ${weekCount(s)}/7일 공부`;
}
