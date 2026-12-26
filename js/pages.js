import { icon, buddy, heading, syncLabel, star, dots } from './ui.js';
import { today, shift, weekCount, pausedReview } from './review.js';
import { badgeNames, earned, unitFinished } from './study.js';
import { sticker } from './illustrations.js';
import { dailyCard, starsCard } from './wishes.js';
import { retryAvailable, dailyStatus } from './rewards.js';
import { availableReviews, dailyLesson, recommended, reviewLesson } from './data.js';
import { isConfigured } from './sync.js';

const sections = [['home','홈'],['records','내 기록'],['settings','설정']];
export const menu = page => sections.map(([id, label]) =>
  `<a href="#/${id}" ${page===id || (page==='units'&&id==='home') || (page==='wrong'&&id==='records')?'aria-current="page"':''}>
    ${icon(id,24)}${label}</a>`).join('');
const shell = s => `<div class="page">${s}</div>`;
const choices = (key, values, selected) => `<div class="toggle">${values.map(([value,label]) =>
  `<button data-${key}="${value}" aria-pressed="${value===selected}">${label}</button>`).join('')}</div>`;
const stats = state => `<div class="stats">
  <span>${icon('calendar',17)} 이번 주 ${weekCount(state)}/7일</span></div>`;
const rack = ids => `<div class="badges">${ids.map(id => `<span>${star('shine',27)} ${badgeNames[id] || '공부 배지'}</span>`).join('')}</div>`;
const done = (u,s) => u.lessons.filter(l=>s.lessons[l.id]?.done).length;
function progress(u,s) {
  return `<div class="progress"><progress value="${done(u,s)}" max="${u.lessons.length}" aria-label="${u.title} 진도"></progress>
    <small>${u.completionLessonIds ? '공개 레슨' : '진행'} ${done(u,s)}/${u.lessons.length}</small></div>`;
}

function catalogWarning(data) {
  return data.unavailable.size ? `<section role="status" class="card load-notice">
    <p>도전 문제를 불러오지 못했어요. 풀던 내용은 그대로 뒀어요.</p>
    <button class="btn" data-action="reload">다시 열기</button></section>` : '';
}

function addedLesson(unit, s) {
  return s.badges.includes(unit.id + '-done') && done(unit,s) < unit.lessons.length ?
    '<p class="new-content">새로 열린 공부가 있어요. 전에 마친 공부는 그대로예요.</p>' : '';
}

function termTitle(data,unit) {
  const term=data.units.terms.find(t=>t.units.some(u=>u.id===unit.id));
  return term?.title || '';
}
function openTerms(data) {
  const names=data.units.terms.filter(t=>t.units.some(u=>u.lessons.length)).map(t=>t.title);
  const grade=names[0]?.split(' ')[0];
  return grade && names.every(s=>s.startsWith(grade+' ')) ?
    grade+' '+names.map(s=>s.slice(grade.length+1).replace(/학기$/,'')).join('·')+'학기' : names.join(' · ');
}

export function home(data, s) {
  const {subjects} = data;
  const lesson = recommended(data, s);
  const unit = data.unitOf.get(lesson.id);
  const addition = !s.lessons[lesson.id]?.done && (done(unit,s) > 0 ||
    data.units.terms[0].units.every(u=>u.lessons.length && unitFinished(s,u.lessons,u.completionLessonIds)));
  const suggestion = s.badges.includes(unit.id + '-done') ? '새로 열린 공부' : '다음 공부';
  const progress = s.lessons[lesson.id];
  const paused = progress?.resumeAt;
  const ready = availableReviews(data,s);
  const resumeReview = pausedReview(s);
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
        <div class="meta"><span>수학</span> ${termTitle(data,unit)} · ${unit.no}단원</div>
        <h2>${unit.title}</h2>
        <p>${addition && !paused ? `<strong>${suggestion}</strong>` : ''}${lesson.title}</p>
        ${paused ? dots(paused.stage==='practice'?paused.index + Number(['correct','solution'].includes(paused.feedback)):0, lesson.problems.length):''}
        <a class="btn primary" href="#/lesson/${lesson.id}">${paused?'이어서 풀기':progress?.done?'한 번 더 공부하기':addition?'공부 시작하기':'첫 공부 시작하기'} ${icon('arrow',23)}</a>
      </section>
      ${catalogWarning(data)}
      ${starsCard(s)}
      ${dailyCard(s,dailyLesson(data))}
      ${!paused && progress?.stars && progress.stars < 4 && retryAvailable(lesson) ?
        `<a class="btn new-try" href="#/lesson/${lesson.id}?mode=retry">한 번 더 도전하기 ${icon('arrow')}</a>` : ''}
      ${resumeReview || ready.length ? `<button class="review-link" data-action="review">${star('shine',26)}
        ${s.extra?.mode==='wrong'?'다시 풀기':'오늘의 복습'} · ${resumeReview?'이어서 하기':ready.length+'문제'} ${icon('more',19)}</button>` : ''}
      <h2 class="subjects-title">내 과목</h2>
      <div class="subjects">${subjects.map(x => {
        const open = x.status==='open';
        const inner = `${sticker(x.icon)}<strong>${x.title}</strong><small>${open?openTerms(data):'준비 중'}</small>`;
        return open ? `<a href="#/units">${inner}${icon('more',16)}</a>` : `<div>${inner}</div>`;
      }).join('')}</div>
    </div>
  </div>`;
}

export function units(data, s, term) {
  const {units,lessons} = data;
  return shell(heading('수학') + catalogWarning(data) + choices('term',units.terms.map((t,i)=>[i,t.title]),term) +
    units.terms[term].units.map(u => {
      const title = `<b class="unit-no">${u.no}</b><h2>${u.title}</h2>`;
      return !u.lessons.length ? `<div class="card unit soon">${title}<small>준비 중</small></div>` :
        `<details class="card unit" open><summary><div>${title}${unitFinished(s,u.lessons,u.completionLessonIds)?star('shine',22):''}${icon('down')}</div>${progress(u,s)}</summary>
        ${addedLesson(u,s)}
        ${u.lessons.map(l => {
          const p = s.lessons[l.id];
          const retry = !p?.resumeAt && p?.stars > 0 && p.stars < 4 && retryAvailable(lessons.get(l.id));
          return `<div class="unit-lesson">
            <a href="#/lesson/${l.id}">${p?.done ? star('full',18) : ''}<strong>${l.title}</strong>
              <span>${p?.resumeAt?'이어서':p?.done?'완료 · 다시 풀기':'시작'} ${icon('more',18)}</span></a>
            ${retry ? `<a class="unit-retry" href="#/lesson/${l.id}?mode=retry">한 번 더 도전하기 · 별 ${p.stars}/4 ${icon('arrow',16)}</a>` : ''}
          </div>`;
        }).join('')}</details>`;
    }).join(''));
}

function calendar(s) {
  const days = Array.from({length:14},(_,i)=>shift(today(),i-13));
  return `<div class="calendar">
    ${days.slice(0,7).map(d=>`<small>${'일월화수목금토'[new Date(d+'T12:00').getDay()]}</small>`).join('')}
    ${days.map(d=>`<span aria-label="${d} ${s.studyDays.includes(d)?'공부한 날':''}" class="${s.studyDays.includes(d)?'studied':''} ${d===today()?'today':''}">${Number(d.slice(-2))}</span>`).join('')}</div>`;
}

export function records(data,s) {
  const units = [...new Set(data.unitOf.values())];
  return shell(heading('내 기록') + `<div class="record-stars">${starsCard(s,true)}
    ${dailyCard(s,dailyLesson(data))}</div>
    ${s.legacyStars ? `<p class="intro">이전 버전에서 모은 별 ${s.legacyStars}개는 기록으로만 남겨 뒀어요.</p>` : ''}
    <section class="card"><div class="wish-between"><h2>최근 2주</h2>
      <span class="week-label">${icon('calendar',16)} 이번 주 ${weekCount(s)}/7일</span></div>${calendar(s)}</section>
  <a class="card note-link" href="#/wrong"><div><h2>복습 노트</h2><p>다시 만날 문제 ${s.wrongNote.length}개</p></div>
    <strong>${s.wrongNote.length?'지금 다시 풀기':'노트 보기'} ${icon('more',18)}</strong></a>

  <section class="card"><h2>단원별 진도</h2>${units.map(unit=>`<p>${termTitle(data,unit).split(' ').at(-1)} · ${unit.no}단원 ${unit.title}</p>${progress(unit,s)}${addedLesson(unit,s)}`).join('')}</section>
  <section class="card"><h2>모은 배지</h2>${s.badges.length ? rack(s.badges) : '<p>첫 공부를 마치면 배지를 받을 수 있어요.</p>'}</section>`);
}

export function wrong(data,s) {
  const paused = pausedReview(s);
  return shell(heading('복습 노트','records') + catalogWarning(data) +
    `<p class="intro">두 번 연속 맞히면 졸업해요. 지금까지 ${s.graduated}문제를 졸업했어요.</p>
    ${paused?'<button data-action="review" class="btn primary">이어서 풀기</button>':''}
    ${s.wrongNote.length ? s.wrongNote.map(n => {
      const lesson = data.ownerOf.get(n.problemId);
      return `<section class="card">
      <small>${data.unitOf.get(lesson.id).no}단원 · ${lesson.title}</small>
      <h2>${lesson.problems.find(p=>p.id===n.problemId).label}</h2>
      <p>다음 복습 · ${n.nextReview<=today()?'오늘':n.nextReview} &nbsp; 맞힌 횟수 ${n.streak}/2</p>
      ${paused || lesson.reviewUnavailable?'':`<button class="btn" data-note="${n.problemId}">다시 풀기 ${icon('arrow',18)}</button>`}
    </section>`; }).join('') : `<div class="card empty">${buddy('default',70)}<h2>다시 만날 문제가 없어요.</h2><a class="btn" href="#/home">홈으로</a></div>`}`);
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

function scoreText(r) {
  if (!r.score) return '다섯 문제를 끝까지 살펴봤어요.';
  if (!r.solo) return `끝까지 ${r.score}개 해결!`;
  if (r.solo === r.total) return '혼자 5개 모두 해결!';
  if (r.solo === r.score) return `혼자 ${r.solo}개 해결!`;
  return `혼자 ${r.solo}개, 끝까지 ${r.score}개 해결!`;
}

function lessonStars(r, level) {
  const gain = earned(r.reward);
  const tiers = [['lesson','레슨 완료',2],['eighty','혼자 4개 이상',3],['perfect','혼자 5개 모두',4]];
  return `<section class="card reward-card">
    <div class="wish-between"><h2>이번에 모은 별</h2>
      ${gain?`<span class="wish-badge warm">${star('full',17)} ${gain}개 · 예상</span>`:''}</div>
    ${gain?'':'<p class="no-gain">이번에도 끝까지 해냈어요.</p>'}
    <div class="reward-list">${tiers.map(([key,label,target]) =>
      `<div class="result-line">${label}<b class="${r.reward[key]?'':'reward-later'}">${
        r.reward[key] ? star('full',18)+' +'+r.reward[key]+'개' :
        level >= target ? icon('check',18)+' 이미 모았어요' :
        star('empty',18)+' '+(level?'도전해 봐요':'새 도전에서 만나요')}</b></div>`).join('')}</div>
    <div class="wish-between lesson-count">
      <strong>${level===4?'별 4개 모두!':'별 4개 중 '+level+'개'}</strong>
      <span aria-hidden="true">${[1,2,3,4].map(n=>star(n>level?'empty':n===4?'shine':'full',21)).join('')}</span>
    </div></section>`;
}
function tip(title, body, face = 'cheer') {
  return `<div class="result-tip">${buddy(face,42)}<div><strong>${title}</strong>
    ${body ? `<small>${body}</small>`:''}</div></div>`;
}
export function result(data,s) {
  const r = s.result;
  if (!r) return shell(heading('공부 결과') + '<div class="card empty"><p>공부를 마치면 결과를 볼 수 있어요.</p><a href="#/home" class="btn primary">홈으로</a></div>');
  const lesson = data.lessons.get(r.lessonId);
  const daily = dailyLesson(data);
  let title, info, detail='', again='', onward='';
  const level = s.lessons[lesson.id]?.stars || 0;
  if (r.mode==='practice' && r.activity!=='legacy') {
    title = scoreText(r);
    const unit = data.unitOf.get(lesson.id);
    const next = unit.lessons.find(l => l.id !== lesson.id && !s.lessons[l.id]?.done);
    onward = next ? `<a class="btn onward" href="#/lesson/${next.id}">${next.title} ${s.lessons[next.id]?.resumeAt?'이어서 풀기':'공부하기'}</a>` :
      '<a class="btn onward" href="#/units">단원 보기</a>';
    const extra = r.score - r.solo;
    info = !r.score ? '다음엔 한 문제씩 같이 풀어 봐요.' :
      extra > 0 && r.solo > 0 ? `끝까지 생각해서 ${extra === 1?'한 문제':extra+'문제'}를 더 해결했어요.` :
      r.activity==='retry' && r.solo===5 ? '숫자가 바뀌어도 척척 풀었어요.' : '차분하게 끝까지 해냈어요.';
    detail = lessonStars(r,level);
    if (level===4) {
      detail += tip('이 레슨의 별을 다 모았어요!',
        dailyStatus(s,daily)==='tomorrow'?'내일은 ‘오늘의 두 문제’가 열려요.':'','celebrate');
    } else if (retryAvailable(lesson)) {
      detail += level === 3 ? tip('이번엔 혼자 5개에 도전!', '한 번 더 도전하면 별 1개를 더 모을 수 있어요.') :
        tip('숫자를 바꿔서 풀어 볼까요?', '혼자 4개를 맞히면 별 1개, 5개를 모두 맞히면 또 1개예요.');
      again = `<a class="btn primary" href="#/lesson/${lesson.id}?mode=retry">한 번 더 도전하기 ${icon('arrow')}</a>`;
    } else {
      detail += tip('새로운 도전은 곧 열려요.', '같은 문제는 별을 더 모으지 않고 연습할 수 있어요.');
    }
  } else if (r.mode==='daily') {
    title = r.reward.daily ? '두 문제 모두 해결!' : '오늘의 두 문제';
    info = r.reward.daily ? '오늘 별을 모았어요.' :
      dailyStatus(s,daily)==='done' ? '오늘 별은 이미 모았어요. 더 풀어 볼까요?' :
      r.score<2 ? '풀이를 살펴봤어요. 두 문제를 다시 풀어 볼까요?' : '두 문제를 끝까지 풀었어요.';
    detail = r.reward.daily ? `<section class="card wish-between"><h2>이번에 모은 별</h2>
      <span class="wish-badge warm">${star()} 1개 · 예상</span></section>` : '';
    if (!r.reward.daily && ['done','ready','locked'].includes(dailyStatus(s,daily)))
      again = `<button class="btn primary" data-action="daily">${dailyStatus(s,daily)==='done'?'연습하기':'다시 풀기'}</button>`;
  } else {
    title = r.mode==='practice'?'레슨 완료!':r.mode==='review'?'오늘의 복습 완료!':'다시 풀기 완료!';
    info = r.activity==='legacy'?'이전 공부 기록을 잘 간직했어요.':'차분하게 끝까지 해냈어요. 다은, 수고 많았어요!';
    detail = `<section class="card wish-between"><h2>맞힌 문제</h2><b>${r.score}/${r.total}</b></section>`;
  }
  if (r.mode === 'review' && reviewLesson(data,s)) {
    onward = '<button class="btn onward" data-action="review">남은 복습 이어서 풀기</button>';
    title = '복습 한 걸음 완료!';
  }
  return `<div class="result"><header class="sky">
    ${syncLabel()}${buddy('celebrate',78)}
    <h1>${title}</h1><p>${info}</p>
    </header>
    <div class="home-content">
      <p class="lesson-caption">${lesson.title}</p>
      ${detail}
      ${r.badges.length?`<div class="card"><h2>새로 받은 배지</h2>${rack(r.badges)}</div>`:''}
      <div class="result-actions ${again?'has-next':''}">${again}${onward}
        <a class="btn ${again?'':'primary'}" href="#/home">홈으로</a>
        <a class="btn" href="#/wishes">소원권 보기</a>
      </div>
      <div class="share"><button data-action="share">${icon('letter',20)} 아빠에게 보내기</button>
        <small>오늘 공부한 내용을 보낼 수 있어요.</small></div>
    </div></div>`;
}

export function summary(data,s) {
  const r = s.result;
  const lesson = data.lessons.get(r.lessonId);
  const unit = data.unitOf.get(lesson.id);
  const name = {review:'오늘의 복습',wrong:'다시 풀기',daily:'오늘의 두 문제',
    practice:`${unit.no}단원 ${lesson.title}`}[r.mode];
  return `[다은별] 다은이가 오늘 ‘${name}${r.mode==='practice'?'':' · '+lesson.title}’ 공부를 마쳤어요! 이 기기에서 모은 별 ${s.stars}개 · 예상 · 이번 주 ${weekCount(s)}/7일 공부`;
}
