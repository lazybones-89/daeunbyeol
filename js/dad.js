import { isConfigured, loginDad, getDadEvents, getDadRewards, logoutDad, dadSignedIn, updateDadPassword } from './sync.js';
import { escape as esc, toast } from './ui.js';
import { mountRewards, studyTitle } from './dad-rewards.js';
import { displayHint } from './explanations.js';

const dayKey = date => date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
const dayOffset = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
const shortDate = date => `${date.getMonth() + 1}월 ${date.getDate()}일`;
const clock = date => date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
const minutes = ms => ms > 0 && ms < 60000 ? '1분 미만' : `${Math.round(ms / 60000)}분`;
const sum = (events, field) => events.reduce((total, event) => total + (Number(event[field]) || 0), 0);
const score = event => `${Number(event.score)}/${Number(event.total)}`;
const empty = text => `<p class="dad-empty">${text}</p>`;

// 하루 이내의 오프라인 전송 지연은 실제 공부 시각을 유지합니다.
const MAX_CLOCK_DIFFERENCE_MS = 24 * 60 * 60 * 1000;
function reportTime(event) {
  const device = Date.parse(event.occurred_at);
  const server = Date.parse(event.created_at);
  if (!Number.isFinite(device)) return Number.isFinite(server) ? new Date(server) : null;
  if (Number.isFinite(server) && Math.abs(device - server) > MAX_CLOCK_DIFFERENCE_MS) {
    return new Date(server);
  }
  return new Date(device);
}

const asLessons = source => source instanceof Map ? source : new Map([[source.id, source]]);

// 레슨을 합친 뒤 한 번만 정렬한다. 공부한 날짜는 공통, 문제와 완료 기록은 소속 레슨별이다.
export function summarize(events, source, now) {
  const lessons = asLessons(source);
  const problems = new Map();
  for (const lesson of lessons.values()) {
    lesson.problems.forEach((p, i) => {
      problems.set(p.id, { ...p, lessonId: lesson.id, no: i + 1, misses: 0 });
    });
  }
  const ordered = events.filter(event => lessons.has(event.lesson_id) &&
      (event.type !== 'answer' || problems.get(event.problem_id)?.lessonId === event.lesson_id))
    .map(event => ({ ...event, time: reportTime(event) }))
    .filter(event => event.time)
    .sort((a, b) => a.time - b.time);
  const days = new Set();
  const sessions = new Map();
  const completed = new Map();
  const started = new Set();
  for (const event of ordered) {
    const { time } = event;
    days.add(dayKey(time));
    const key = event.lesson_id + ':' + event.session_id;
    const session = sessions.get(key) ?? {
      lessonId: event.lesson_id, start: time, phase: event.phase, activity: event.activity
    };
    sessions.set(key, session);
    session.last = time;
    if (event.type === 'answer') {
      const problem = problems.get(event.problem_id);
      if (!event.correct) problem.misses++;
      problem.correct = event.correct;
      if (event.note_state) problem.state = event.note_state;
    } else {
      session.phase = event.phase ?? 'practice';
      session.activity = event.activity;
      if (event.type === 'lesson_complete') session.end = event;
      if (session.phase === 'practice' && session.activity !== 'daily') {
        started.add(event.lesson_id);
        if (event.type === 'lesson_complete') completed.set(event.lesson_id, event);
      }
    }
  }

  const monday = dayOffset(now, -((now.getDay() + 6) % 7));
  const thisWeek = ordered.filter(({ time }) => time >= monday && dayKey(time) <= dayKey(now));
  const finished = thisWeek.filter(event => event.type === 'lesson_complete');
  const today = finished.filter(({ time }) => dayKey(time) === dayKey(now));
  const recent = [...sessions.values()].sort((a, b) => b.last - a.last);
  const notes = [...problems.values()];
  return {
    days, completed, started, monday, recent, now,
    weekDays: new Set(thisWeek.map(({ time }) => dayKey(time))).size,
    average: finished.length ? minutes(sum(finished, 'duration_ms') / finished.length) : '—',
    today: minutes(sum(today, 'duration_ms')),
    remaining: notes.filter(p => p.state === 'added' || p.state === 'learning').length,
    graduated: ordered.filter(event => event.note_state === 'graduated').length,
    missed: notes.filter(p => p.misses).sort((a, b) => b.misses - a.misses)
  };
}

function summaryCards(data, rewards) {
  const { monday, now, recent, weekDays, average, today, remaining, graduated } = data;
  const last = recent[0]?.last;
  const latest = !last ? '아직 기록이 없어요' : '최근 공부 ' + (dayKey(last) === dayKey(now) ? '오늘' : shortDate(last));
  return `<div class="dad-flex"><h2>이번 주 요약</h2>
      <span>${shortDate(monday)} ~ ${shortDate(dayOffset(monday, 6))}</span></div>
    <dl class="dad-summary">${[
      ['공부한 날', `${weekDays}/7일`, latest],
      ['이번 주 확정 적립', rewards ? `+${Number(rewards.week_earned)}개` : '—', '한국 시간 기준'],
      ['평균 학습 시간', average, `오늘 ${today}`],
      ['복습 노트', `남은 ${remaining}개`, `졸업 ${graduated}개`]
    ].map(([name, value, detail]) => `<div class="card"><dt>${name}</dt><dd>${value}</dd><dd>${detail}</dd></div>`).join('')}</dl>`;
}

function unitProgress(term, data) {
  return term.units.map(unit => {
    const lessons = unit.lessons;
    const done = lessons.filter(lesson => data.completed.has(lesson.id)).length;
    const percent = lessons.length ? Math.round(done / lessons.length * 100) : 0;
    return `<div class="dad-row">
      <div class="dad-flex"><strong>${Number(unit.no)}. ${esc(unit.title)}</strong>
        <span>${lessons.length ? `${done}/${lessons.length} · ${percent}%` : '준비 중'}</span></div>
      ${lessons.length ? `<progress aria-label="${Number(unit.no)}단원 진도" value="${percent}" max="100"></progress>` : ''}
      ${lessons.map(lesson => {
        const result = data.completed.get(lesson.id);
        const status = result ? `완료 · ${score(result)} · ${minutes(result.duration_ms)}` :
          data.started.has(lesson.id) ? '진행 중' : '시작 전';
        return `<div class="dad-flex"><span>${esc(lesson.title)}</span><span>${status}</span></div>`;
      }).join('')}
    </div>`;
  }).join('');
}

function recentRecords(lessons, { recent }) {
  return recent.slice(0, 8).map(({ start, last, end, phase, activity, lessonId }) => {
    const name = esc(studyTitle(lessons.get(lessonId).title, activity, phase));
    const to = dayKey(start) === dayKey(last) ? clock(last) : shortDate(last) + ' ' + clock(last);
    return `<div class="dad-row">
      <span>${shortDate(start)} ${clock(start)}${end ? ` ~ ${to} · ${minutes(end.duration_ms)}` : ''}</span>
      <div class="dad-flex"><strong>${name}</strong><span>${end ? `완료 · ${score(end)}` : '진행 중'}</span></div>
    </div>`;
  }).join('') || empty('첫 공부를 시작하면 이곳에 표시돼요.');
}

function frequentTypes({ missed }, lessons) {
  return missed.map(problem => {
    const solved = problem.state === 'graduated' || (!problem.state && problem.correct);
    const status = solved ? '해결됨' : problem.state ? '복습 중' : '재도전 중';
    return `<div class="dad-row">
      <div class="dad-flex"><strong>${esc(problem.label)}</strong>
        <span class="dad-tag ${solved ? 'is-done' : ''}">${status}</span></div>
      <span>${esc(lessons.get(problem.lessonId).title)} · 연습 ${problem.no}번 · ${problem.misses}회</span>
      ${!solved && problem.hints?.length ? `<p class="dad-tip">대표 문제 힌트 · ${esc(displayHint(problem))}</p>` : ''}
    </div>`;
  }).join('') || empty('아직 다시 살펴볼 문제가 없어요.');
}

function calendar({ days, now }) {
  const dates = Array.from({ length: 14 }, (_, i) => dayOffset(now, i - 13));
  const heading = dates.slice(0, 7).map(date => `<span aria-hidden="true">${'일월화수목금토'[date.getDay()]}</span>`).join('');
  return `<div class="dad-griddays">${heading}${dates.map(date => {
    const studied = days.has(dayKey(date));
    return `<span aria-label="${shortDate(date)} ${studied ? '공부한 날' : '기록 없음'}"
      class="${studied ? 'has-study' : ''}">${date.getDate()}</span>`;
  }).join('')}</div>`;
}

function reportHtml(units, lessons, data, termIndex, rewards) {
  return `<div data-dad-rewards></div>
    ${summaryCards(data, rewards)}
    <div class="dad-columns">
      <div>
        <section class="card"><h2>단원별 진도</h2>
          <div class="dad-terms" role="group" aria-label="학기 선택">
            ${units.terms.map((term, i) => `<button type="button" data-term="${i}" aria-pressed="${i === termIndex}">${esc(term.title)}</button>`).join('')}
          </div>
          <div data-units>${unitProgress(units.terms[termIndex], data)}</div>
        </section>
        <section class="card"><h2>최근 공부 기록</h2>${recentRecords(lessons, data)}</section>
      </div>
      <div>
        <section class="card"><h2>자주 틀린 유형</h2>${frequentTypes(data, lessons)}</section>
        <section class="card"><div class="dad-flex"><h2>최근 2주</h2><span class="dad-legend">공부한 날</span></div>
          ${calendar(data)}
        </section>
      </div>
    </div>`;
}

export function showRecovery(root, token) {
  root.innerHTML = `<div class="dad-page dad-login">
    <a href="#/dad">← 아빠 로그인으로</a>
    <section class="card">
      <h1>아빠 비밀번호 설정</h1>
      <p>새 비밀번호를 설정한 뒤 다시 로그인해 주세요.</p>
      <form>
        <label>새 비밀번호<input type="password" autocomplete="new-password" required></label>
        <label>새 비밀번호 확인<input type="password" autocomplete="new-password" required></label>
        <p role="status"></p>
        <button class="btn primary" type="submit">비밀번호 변경</button>
      </form>
    </section>
  </div>`;
  const form = root.querySelector('form');
  const [password, confirm, submit] = form.elements;
  const status = form.querySelector('[role=status]');
  const expired = '재설정 링크가 만료됐거나 유효하지 않아요. 새 메일의 링크를 열어 주세요.';
  let controller;
  function clear(message = expired) {
    token = null;
    controller?.abort();
    form.reset();
    password.disabled = confirm.disabled = submit.disabled = true;
    status.textContent = message;
  }
  if (!token) clear();
  else if (!isConfigured()) clear('인터넷 저장소 연결을 설정한 뒤 메일의 링크를 다시 열어 주세요.');

  form.onsubmit = async event => {
    event.preventDefault();
    if (!token || submit.disabled) return;
    if (password.value !== confirm.value) {
      status.textContent = '두 비밀번호가 달라요. 다시 확인해 주세요.';
      confirm.focus();
      return;
    }
    controller = new AbortController();
    password.disabled = confirm.disabled = submit.disabled = true;
    status.textContent = '비밀번호를 변경하고 있어요…';
    try {
      await updateDadPassword(token, password.value, controller);
      if (!token || location.hash !== '#/dad/recovery') return;
      clear('');
      location.replace('#/dad');
      toast('비밀번호를 변경했어요. 새 비밀번호로 로그인해 주세요.');
    } catch (error) {
      if (!token) return;
      if (error.code === 'recovery') return clear();
      status.textContent = error.message;
      password.disabled = confirm.disabled = submit.disabled = false;
      if (error.code === 'password') { form.reset(); password.focus(); }
    }
  };
  const onHide = () => clear();
  window.addEventListener('pagehide', onHide);
  return () => {
    window.removeEventListener('pagehide', onHide);
    clear('');
    root.replaceChildren();
  };
}

export function showDad(root, units, source, wishes) {
  const lessons = asLessons(source);
  let active = true;
  let revision = 0;
  let termIndex = 0;
  function leaveReport() {
    ++revision;
    void logoutDad().catch(() => {});
    if (active) loginScreen();
  }

  function loginScreen(message = '') {
    const configured = isConfigured();
    root.innerHTML = `<div class="dad-page dad-login">
      <a href="#/home">← 홈으로</a>
      <section class="card">
        <h1>다은별 · 아빠 보기</h1>
        <p>등록된 아빠 계정으로 로그인하면 다은이의 공부 기록을 볼 수 있어요.</p>
        <form>
          <label>이메일<input type="email" autocomplete="username" required></label>
          <label>비밀번호<input type="password" autocomplete="current-password" required></label>
          <p role="status"></p>
          <button type="submit" class="btn primary">로그인</button>
        </form>
      </section>
    </div>`;
    const form = root.querySelector('form');
    const [email, password, submit] = form.elements;
    const status = form.querySelector('[role=status]');
    status.textContent = configured ? message : '아직 인터넷 저장소가 연결되지 않았어요. 연결을 마치면 로그인할 수 있어요.';
    if (!configured) email.disabled = password.disabled = submit.disabled = true;
    form.onsubmit = async event => {
      event.preventDefault();
      if (!configured || submit.disabled) return;
      const token = ++revision;
      submit.disabled = true;
      status.textContent = '로그인 중…';
      try {
        await loginDad(email.value.trim(), password.value);
        if (token === revision && active) loadReport();
      } catch (err) {
        if (token !== revision) return;
        status.textContent = err.message || '로그인할 수 없어요. 다시 시도해 주세요.';
        submit.disabled = false;
      } finally {
        password.value = '';
      }
    };
  }

  async function loadReport(notice = '', requestId = null) {
    if (!dadSignedIn()) return loginScreen('다시 로그인해 주세요.');
    const token = ++revision;
    root.innerHTML = `<div class="dad-page">
      <div class="dad-flex dad-heading"><h1>다은별 · 아빠 보기</h1>
        <div class="dad-flex dad-tools" hidden><span data-last-sync></span>
          <button type="button" class="btn" data-refresh>새로고침</button>
        </div>
        <button type="button" class="btn" data-logout>로그아웃</button>
      </div>
      <div data-report><p role="status">공부 기록을 불러오고 있어요…</p></div>
    </div>`;
    root.querySelector('[data-logout]').onclick = leaveReport;
    const content = root.querySelector('[data-report]');
    try {
      // Keep the existing report available if the new RPC has not yet been installed.
      const [events, rewards] = await Promise.all([getDadEvents(), getDadRewards().catch(error => {
        if (error.code === 'expired') throw error;
        return null;
      })]);
      if (!active || token !== revision) return;
      if (!dadSignedIn()) return loginScreen('다시 로그인해 주세요.');
      const data = summarize(events, lessons, new Date());
      content.innerHTML = reportHtml(units, lessons, data, termIndex, rewards);
      root.querySelector('[data-last-sync]').textContent = '마지막 동기화 · 오늘 ' +
        data.now.toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
      root.querySelector('.dad-tools').hidden = false;
      mountRewards(content.querySelector('[data-dad-rewards]'), rewards, wishes, lessons, loadReport, notice, requestId);
      const terms = content.querySelectorAll('[data-term]');
      terms.forEach((button, index) => {
        button.onclick = () => {
          termIndex = index;
          terms.forEach(other => other.setAttribute('aria-pressed', String(other === button)));
          content.querySelector('[data-units]').innerHTML = unitProgress(units.terms[termIndex], data);
        };
      });
    } catch (err) {
      if (!active || token !== revision) return;
      if (!dadSignedIn()) return loginScreen(err.message);
      root.querySelector('.dad-tools').hidden = true;
      content.innerHTML = `<section class="card"><p role="status">기록을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>
        <button type="button" class="btn" data-refresh>다시 시도</button></section>`;
    }
    root.querySelectorAll('[data-refresh]').forEach(button => { button.onclick = () => loadReport(); });
  }

  loginScreen();
  window.addEventListener('pagehide', leaveReport);
  return () => {
    active = false;
    window.removeEventListener('pagehide', leaveReport);
    leaveReport();
    root.replaceChildren();
  };
}
