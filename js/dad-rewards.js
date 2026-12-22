import { dadRewardAction, newId } from './sync.js';
import { escape as esc, icon } from './ui.js';

const labels = { confirm: '공부만 확인하기', approve: '승인', decline: '보류하고 닫기', complete: '완료', release: '예약 풀기' };
const warnings = {
  invalid: '공부 기록이 모두 도착하면 다시 확인해 주세요.',
  duplicate: '이미 확인한 기록과 겹쳐요.',
  needs_lesson: '첫 레슨을 먼저 확인해 주세요.',
  future: '아직 배정일이 되지 않았어요.',
  conflict: '겹치거나 맞지 않는 기록이 있어요.'
};
const formatter = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit'
});
function when(time) {
  const date = Date.parse(time);
  return Number.isFinite(date) ? formatter.format(date) : '시각 확인 필요';
}
function dateLabel(day) {
  const found = /^\d{4}-(\d{2})-(\d{2})$/.exec(day);
  return found ? `${Number(found[1])}월 ${Number(found[2])}일` : '날짜 확인 필요';
}

const ref = row => row.id.slice(-6).toUpperCase();
const money = n => `${Number(n)}개`;
const canCredit = row => !row.warning && row.gain > 0 && row.grants?.length;
const badge = (text, done = false, glyph = done ? 'check' : 'wait') =>
  `<span class="dad-tag${done ? ' is-done' : ''}">${icon(glyph, 16)} ${text}</span>`;

// Sum the keys returned by the server, never client-reported event.stars or the sum of session scores.
// The server revalidates the same selection and the balance under its account lock.
export function previewCredits(rows) {
  const grants = new Map();
  const originals = new Set();
  const dates = new Set();
  const sets = new Set();
  let error = '';
  for (const row of rows) {
    if (!canCredit(row)) return { gain: 0, error: '공부 기록을 다시 확인해 주세요.' };
    if (row.activity === 'lesson') {
      if (originals.has(row.lesson_id)) error = '같은 레슨의 첫 공부는 한 건만 골라 주세요.';
      originals.add(row.lesson_id);
    }
    if (row.activity === 'daily') {
      if (dates.has(row.day) || sets.has(row.set_id)) error = '같은 날짜나 같은 두 문제는 한 건만 골라 주세요.';
      dates.add(row.day);
      sets.add(row.set_id);
    }
    for (const grant of row.grants) grants.set(grant.key, grant.amount);
  }
  const gain = error ? 0 : Array.from(grants.values()).reduce((sum, n) => sum + n, 0);
  return { gain, error };
}

const greetings = {
  small: ['같이 할 놀이는 네가 골라 줘!', '다은이가 고른 놀이, 아빠도 정말 재밌었어!', '다음에 같이 할 놀이를 골라 보자.'],
  menu: ['이번 메뉴는 네가 골라 줘!', '다은이가 고른 메뉴, 아빠도 맛있게 먹었어!', '다음에 먹고 싶은 걸 같이 골라 보자.'],
  place: ['이번엔 어디로 갈까?', '다은이랑 같이 가서 정말 좋았어!', '다음에 갈 곳을 같이 골라 보자.'],
  big: ['우리 특별한 하루를 같이 계획해 보자!', '함께한 오늘을 오래 기억할게!', '우리 다음에 특별한 하루를 같이 계획해 보자.']
};

export function wishMessage(row) {
  const [yes, done, next] = greetings[row.sku] || ['약속할게!', '아빠도 즐거웠어!', '다음에 같이 이야기해 보자.'];
  const cost = money(row.cost);
  const left = money(row.available_after);
  const message = {
    approved: `다은아, ${yes} 별 ${cost}를 따로 뒀어. 지금 쓸 수 있는 별은 ${left}야.`,
    completed: `${done} 약속한 별 ${cost}를 썼어. 남은 별은 ${left}야.`,
    declined: `다은아, ${row.sku === 'menu' ? '이번엔 메뉴를 바꾸기 어려워.' : '이번엔 조금 어려워.'} 별은 그대로야. ${next}`,
    released: `다은아, 이번 약속은 다음으로 미루자. 따로 둔 별 ${cost}를 돌려놨어. 다시 ${left}를 쓸 수 있어.`
  }[row.status];
  return message ? `${message}\n${when(row.updated_at)} · 확인 번호 ${ref(row)}` : '';
}

export function studyTitle(title, activity, phase) {
  const label = activity === 'daily' ? '오늘의 두 문제' : activity === 'retry' ? '만점 다시 도전' :
    phase === 'review' ? '오늘의 복습' : phase === 'wrong' ? '다시 풀기' :
    activity === 'free' ? '다시 공부' : '';
  return label ? `${title} · ${label}` : title;
}

function studyCard(candidates, lessons) {
  const eligible = candidates.filter(canCredit);
  const blocked = candidates.filter(row => !canCredit(row));
  const describe = row => {
    const title = lessons.get(row.lesson_id)?.title ?? row.lesson_id;
    return `${dateLabel(row.day)} · ${esc(studyTitle(title, row.activity))}`;
  };
  const perDay = new Map();
  for (const row of eligible) perDay.set(row.day, (perDay.get(row.day) ?? 0) + 1);
  return `<section class="card dr-study">
    <div class="dad-flex"><h2>확인할 공부</h2><span class="dr-count" data-count aria-live="polite"></span></div>
    <p class="dr-note">다은이가 공부한 날짜와 문제를 확인해 주세요.</p>
    <div class="dr-list">${eligible.map((row, i) => `
      <label class="dr-session"><input type="checkbox" data-session="${i}">
        <span><b>${describe(row)}</b>
          <small>혼자 ${money(row.solo)} · 끝까지 ${money(row.score)} 해결</small>
          ${row.late || perDay.get(row.day) > 1 ? `<small>${when(row.created_at)} 도착</small>` : ''}
          ${row.late ? '<strong>늦게 도착한 기록이에요. 실제 공부일을 대조한 뒤 선택해 주세요.</strong>' : ''}
        </span><b>+${money(row.gain)}</b>
      </label>`).join('') || '<p class="dad-empty">새로 확인할 공부가 없어요.</p>'}
      ${blocked.length ? `<details><summary>확인 필요 · ${blocked.length}건</summary>
        ${blocked.map(row => `<div class="dad-row"><strong>${describe(row)}</strong>
          <span>${row.warning === 'needs_lesson' && row.activity === 'retry' ?
            '이 레슨의 첫 공부를 먼저 확인해 주세요.' :
            warnings[row.warning] || '새로 적립할 별이 없어요.'}</span></div>`).join('')}</details>` : ''}
    </div>
    <p data-selection-note class="dr-note" role="status"></p>
    <button type="button" class="btn" data-act="confirm" disabled>공부만 확인하기</button>
  </section>`;
}

function pendingCard(pending, name) {
  if (!pending.length) return `<section class="card dr-request"><h2>새 소원 요청</h2><p class="dad-empty">새로 온 소원이 없어요.</p></section>`;
  // Show a single preview/approval at a time. Only the full UUID is used when submitting a choice.
  const bySku = new Map();
  pending.forEach((row, i) => {
    if (!bySku.has(row.sku)) bySku.set(row.sku, []);
    bySku.get(row.sku).push(`<option value="${i}"${i ? '' : ' selected'}>${name(row)} · ${esc(ref(row))} · ${when(row.created_at)}</option>`);
  });
  return `<section class="card dr-request">
    <div class="dad-flex"><h2>새 소원 요청</h2>${badge('확인 전')}</div>
    ${pending.length > 1 ? `<select aria-label="확인할 소원" data-request>
      ${[...bySku.values()].flat().join('')}</select>` : ''}
    <div data-wish></div>
  </section>`;
}

function decision(row, available, selected, gain, error) {
  const after = available + gain - row.cost;
  const enough = after >= 0 && !error;
  return `<div class="dr-spot">
    <div class="dad-flex"><span>${selected ? `공부 ${selected}건 확인 후` : '지금 쓸 수 있는 별'}</span>
      <b>${money(available)}${selected ? ` + ${money(gain)} = ${money(available + gain)}` : ''}</b></div>
    <div class="dad-flex"><span>승인하면 예약할 별</span><b>${money(row.cost)}</b></div>
    <div class="dad-flex"><strong>승인 후 쓸 수 있는 별</strong><strong>${enough ? money(after) : '—'}</strong></div>
  </div>
  <p class="dr-note">${error || (after < 0 ? `예약하려면 별 ${money(-after)}가 더 필요해요.` :
    selected ? '승인하면 선택한 공부도 함께 확인돼요.' : '승인할 때 별을 예약해요.')}</p>
  <div class="dr-buttons">
    <button type="button" class="btn" data-act="decline">보류하고 닫기</button>
    <button type="button" class="btn primary" data-act="approve" ${enough ? '' : 'disabled'}>승인</button>
  </div><small>나중에 결정하려면 그대로 두세요.</small>`;
}

function processedCard(row, i, name) {
  const done = row.status === 'completed';
  const approved = row.status === 'approved';
  const status = approved ? '승인' : done ? '완료' : row.status === 'released' ? '취소 · 예약 해제' : '이번 요청 닫음';
  const suffix = approved ? ` · 별 ${money(row.cost)} 예약` : done ? ` · 별 ${money(row.cost)} 사용` : '';
  return `<article class="dr-processed" data-record="${i}">
    <div class="card">
      <div class="dad-flex"><h3>${name(row)}</h3>${badge(status, approved || done, approved || done ? 'check' : 'letter')}</div>
      <small>확인 번호 ${esc(ref(row))}${suffix}</small>
      ${approved ? `<div class="dr-spot">약속을 지킨 뒤 완료해 주세요.<br>별 ${money(row.cost)}는 이미 따로 두었어요.</div>
        <div class="dr-buttons">
          <button type="button" class="btn" data-act="release">예약 풀기</button>
          <button type="button" class="btn primary" data-act="complete">완료</button>
        </div>` : ''}
    </div>
    <div class="card">
      <h3>다은이에게 알려 주기</h3>
      <p class="dr-message">${esc(wishMessage(row))}</p>
      <div class="dr-buttons">
        <button type="button" class="btn" data-copy>복사</button>
        <button type="button" class="btn" data-share>${icon('letter', 18)}공유</button>
      </div>
      <small data-copy-status role="status"></small>
    </div>
  </article>`;
}

function promptFor(action, row, balance, gain, count) {
  const cost = row?.cost ?? 0;
  const prefix = count ? `공부 ${count}건을 확인하고 ` : '';
  return {
    approve: `${prefix}별 ${cost}개를 예약할까요? 승인 후 쓸 수 있는 별은 ${balance + gain - cost}개예요.`,
    decline: '이번 요청을 닫을까요? 별은 그대로예요. 나중에 다시 부탁할 수 있어요.',
    complete: `약속을 지켰나요? 예약한 ${cost}개로 마무리해요. 더 빠지는 별은 없어요.`,
    release: `예약한 ${cost}개를 돌려놓을까요? 다시 ${balance + cost}개를 쓸 수 있어요.`,
    confirm: `${prefix}별 ${gain}개를 더할까요? 소원 요청은 그대로 둬요.`
  }[action];
}

async function shareMessage(card, share) {
  const text = card.querySelector('.dr-message').textContent;
  const status = card.querySelector('[data-copy-status]');
  if (share && navigator.share) {
    try { await navigator.share({ text }); return; }
    catch (error) { if (error.name === 'AbortError' || !card.isConnected) return; }
  }
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = '복사했어요.';
  } catch {
    status.textContent = '위 문구를 길게 눌러 복사해 주세요.';
  }
}

// Everything here, including the confirmation dialog, belongs to the signed-in report.
// No ledger, selected ID, operation or message goes in a child-device outbox.
export function mountRewards(root, rewards, catalog, lessons, reload, notice, focusId) {
  if (!rewards) {
    root.innerHTML = '<section class="card"><h2>소원과 별</h2><p class="dad-empty">별 장부를 불러오지 못했어요. 연결과 서버 설정을 확인하고 새로고침해 주세요.</p></section>';
    return;
  }
  const { available, reserved, earned, spent, candidates, wishes } = rewards;
  const name = row => esc(catalog.items.find(item => item.sku === row.sku)?.name ?? row.sku);
  const pending = wishes.filter(row => row.status === 'pending');
  const ready = candidates.filter(canCredit);
  const approved = wishes.filter(row => row.status === 'approved');
  const closed = wishes.filter(row => row.status !== 'approved' && row.status !== 'pending');
  const processed = [...approved, ...closed];
  const focused = processed.findIndex(row => row.id === focusId);
  const moneyCells = [['모은 별', earned], ['예약', reserved], ['사용', spent], ['쓸 수 있는 별', available]];
  const tags = pending.length ? badge(`새 소원 ${pending.length}건`) :
    approved.length ? badge(`약속한 소원 ${approved.length}건`, true) : '';
  const promises = approved.length ? `<h2>약속한 소원</h2>${approved.map((row, i) => processedCard(row, i, name)).join('')}` : '';
  root.innerHTML = `<section class="dr">
    <div class="dad-flex"><div class="dad-flex"><h2>소원과 별</h2>${tags}</div><span>공부를 확인하면 별이 더해져요.</span></div>
    ${notice ? `<p class="dr-notice" role="status">${esc(notice)}</p>` : ''}
    <dl class="dr-account">${moneyCells.map(([key, value]) => `<div><dt>${key}</dt><dd>${money(value)}</dd></div>`).join('')}</dl>
    ${!pending.length ? promises : ''}
    <div class="dr-grid${pending.length ? ' has-wish' : ''}">
      ${pendingCard(pending, name)}
      ${studyCard(candidates, lessons)}
      ${pending.length ? '<div class="card dr-decision" data-decision></div>' : ''}
    </div>
    ${pending.length ? promises : ''}
    ${closed.length ? `<details${focused >= approved.length ? ' open' : ''}>
      <summary>지난 소원 · ${closed.length}건</summary>
      ${closed.map((row, i) => processedCard(row, i + approved.length, name)).join('')}
    </details>` : ''}
    <dialog aria-labelledby="dr-dialog-title"></dialog>
  </section>`;
  const dialog = root.querySelector('dialog');
  const checkboxes = root.querySelectorAll('[data-session]');
  const chosen = () => [...checkboxes].filter(box => box.checked).map(box => ready[box.dataset.session]);
  const current = () => pending[root.querySelector('[data-request]')?.value ?? 0];

  function updatePreview() {
    const rows = chosen();
    const { gain, error } = previewCredits(rows);
    root.querySelector('[data-count]').textContent = `${rows.length}건 선택 · +${money(gain)}`;
    root.querySelector('[data-act="confirm"]').disabled = !gain;
    root.querySelector('[data-selection-note]').textContent = error ||
      (gain < rows.reduce((n, row) => n + row.gain, 0) ? '겹치는 단계의 별은 한 번만 더해요.' : '');
    const row = current();
    if (!row) return;
    const duplicate = pending.filter(other => other.sku === row.sku).length > 1;
    root.querySelector('[data-wish]').innerHTML = `
      <div class="dad-flex"><h3>${name(row)}</h3><b>별 ${money(row.cost)}</b></div>
      <div class="dad-flex"><span>${when(row.created_at)}</span><span>확인 번호 <b>${esc(ref(row))}</b></span></div>
      ${duplicate ? '<p class="dr-note">같은 소원이 여러 건이에요. 확인 번호를 맞춰 보세요.</p>' : ''}`;
    root.querySelector('[data-decision]').innerHTML = decision(row, available, rows.length, gain, error);
  }

  function ask(action, row) {
    const rows = ['approve', 'confirm'].includes(action) ? chosen() : [];
    const { gain, error } = previewCredits(rows);
    if (error || (action === 'confirm' && !gain) || (action === 'approve' && available + gain < row.cost)) return;
    const late = rows.filter(candidate => candidate.late);
    const payload = {
      action, request_id: row?.id ?? null, expected_cost: row?.cost ?? 0,
      session_ids: rows.map(candidate => candidate.session_id),
      late_session_ids: late.map(candidate => candidate.session_id),
      expected_available: available, expected_gain: gain, operation_id: newId()
    };
    dialog.innerHTML = `<form>
      <h2 id="dr-dialog-title">${row ? name(row) : labels[action]}</h2>
      ${row ? `<p>확인 번호 ${esc(ref(row))}</p>` : ''}
      <p class="dr-prompt">${promptFor(action, row, available, gain, rows.length)}</p>
      ${late.length ? `<label class="dr-late"><input type="checkbox" required>
        늦게 도착한 공부의 실제 날짜를 확인했어요. (${late.map(r => dateLabel(r.day)).join(', ')})</label>` : ''}
      <p role="status"></p>
      <div class="dr-buttons">
        <button type="button" class="btn" data-back autofocus>돌아가기</button>
        <button type="submit" class="btn primary">${labels[action]}</button>
      </div>
    </form>`;
    let busy = false;
    dialog.oncancel = event => { if (busy) event.preventDefault(); };
    dialog.querySelector('[data-back]').onclick = () => dialog.close();
    dialog.querySelector('form').onsubmit = async event => {
      event.preventDefault();
      if (busy) return;
      busy = true;
      dialog.querySelectorAll('button, input').forEach(control => { control.disabled = true; });
      dialog.querySelector('[role=status]').textContent = '처리하고 있어요…';
      try {
        const result = await dadRewardAction(payload);
        if (!root.isConnected) return;
        if (!result?.ok) throw new Error();
        dialog.close();
        const message = {
          confirm: `공부를 확인하고 별 ${money(gain)}를 더했어요.`,
          approve: '승인하고 별을 예약했어요.',
          complete: '약속을 지키고 예약한 별을 사용했어요.',
          release: '예약한 별을 돌려놓았어요.',
          decline: '이번 요청을 닫았어요. 별은 그대로예요.'
        }[action];
        reload(row ? `확인 번호 ${ref(row)} · ${message}` : message, row?.id);
      } catch (err) {
        if (!root.isConnected) return;
        if (err.code === 'expired') return reload();
        // Never submit a second approval when the server may already have processed the first one.
        dialog.close();
        root.querySelectorAll('input,button,select').forEach(control => { control.disabled = true; });
        const status = document.createElement('p');
        status.className = 'dr-notice';
        status.setAttribute('role', 'alert');
        status.textContent = err.code === 'conflict'
          ? '별이나 요청 상태가 달라졌어요. 새로고침한 뒤 다시 확인해 주세요.'
          : '처리 결과를 확인하지 못했어요. 연결을 확인하고 새로고침해 주세요.';
        root.prepend(status);
        status.scrollIntoView({ block: 'center' });
      }
    };
    dialog.showModal();
  }

  root.onchange = event => {
    if (event.target.matches('[data-session], [data-request]')) updatePreview();
  };
  root.onclick = event => {
    const button = event.target.closest('button');
    if (!button || button.disabled || dialog.open) return;
    const card = button.closest('[data-record]');
    const action = button.dataset.act;
    if (action) {
      const row = card ? processed[card.dataset.record] : action === 'confirm' ? null : current();
      ask(action, row);
    } else if (card) void shareMessage(card, button.hasAttribute('data-share'));
  };
  updatePreview();
  if (focused >= 0) root.querySelector(`[data-record="${focused}"]`).scrollIntoView({ block: 'nearest' });
  else if (notice) root.scrollIntoView({ block: 'start' });
}
