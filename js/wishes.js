import { buddy, escape, heading, icon, star } from './ui.js';
import { isConfigured, queueWish, wishHistory } from './sync.js';
import { dailyStatus } from './rewards.js';

const ticketArt=(k,size=46)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 56 56"><g stroke-linejoin="round" stroke-linecap="round">${[
'<g transform="rotate(-12 28 28)"><path d="M5 14h46v10a5 5 0 0 0 0 10v10H5V34a5 5 0 0 0 0-10Z" fill="#D88915"/><path d="M5 11h46v10a5 5 0 0 0 0 10v10H5V31a5 5 0 0 0 0-10Z" fill="#FFD466"/><path d="M37 12v28" stroke="#FFF6DF" stroke-width="2.5" stroke-dasharray="3 5"/><path d="m22 16 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#fff9e9"/></g>',
'<path d="m31 27 10-22m-3 24L51 9" stroke="#a46944" stroke-width="3.1"/><path d="M9 26a11 10 0 0 1 8-12 10 10 0 0 1 19 2 11 11 0 0 1 10 10" fill="#ffdfae"/><circle cx="22" cy="20" r="8" fill="white"/><circle cx="22" cy="20" r="4" fill="#ffbe36"/><path fill="#e0765f" d="M5 24q2 20 16 21v4h14v-4q14-3 16-21Z"/><path fill="#ffa08a" d="M5 23q4 20 23 20t23-20Z"/><path d="M9 29h38" stroke="#ffe2c6" stroke-width="3"/><path d="m34 19 4-3m-23 6-3-3" stroke="#61b895" stroke-width="3"/>',
'<path d="m5 22 14-5 17 6 14-5 3 26-16 6-17-6-17 6Z" fill="#91d7bd"/><path d="m19 17 17 6 1 27-17-6Z" fill="#60b597"/><path d="m5 42 13-9 14 8 18-12" stroke="#fff5d5" stroke-width="4" fill="none"/><path d="M28 38S15 25 15 16a13 13 0 0 1 26 0q0 9-13 22Z" fill="#7484e6"/><circle cx="28" cy="16" r="5.2" fill="white"/>',
'<g transform="rotate(6 28 29)"><path d="M27 19C-3-1 32 1 27 19ZM28 19C33-4 57 12 28 19Z" stroke="#f5b731" stroke-width="5" fill="none"/><rect x="9" y="21" width="38" height="28" rx="5" fill="#888ff0"/><path d="M9 22h38v8H9z" fill="#676cc8"/><rect x="5" y="17" width="46" height="10" rx="3" fill="#a5acff"/><path d="M24 17h8v32h-8z" fill="#ffda73"/><path d="M24 27h8v3h-8z" fill="#eeb23f"/></g>'
][k]}</g></svg>`;

const dailyLines = {
  closed: '곧 열려요',
  locked: '첫 레슨을 마치면 다음 날부터 열려요.',
  tomorrow: '내일부터 하루에 별 1개를 더 모을 수 있어요.',
  ready: '두 문제를 해결하면 별 1개!',
  resume: '풀던 문제부터 이어 갈까요?',
  done: '오늘 별은 이미 모았어요. 더 풀어 볼까요?'
};
export function dailyCard(state, lesson) {
  const step = dailyStatus(state, lesson);
  const info = `${buddy(step === 'done' ? 'cheer' : 'default',42)}
    <span><strong>오늘의 두 문제</strong><small>${dailyLines[step]}</small></span>`;
  return step === 'closed' ? `<div class="daily-box soon">${info}</div>` :
    `<button class="daily-box" data-action="daily">${info}${icon('more',19)}</button>`;
}
export function openDaily(dialog, state, lesson, suggested = lesson) {
  const step = dailyStatus(state, lesson);
  if (step === 'closed') return;
  const label = {ready:'시작하기',done:'연습하기',resume:'이어서 풀기',
    locked:state.lessons[suggested.id]?.resumeAt?'이어서 풀기':'첫 공부 시작하기'}[step];
  const url = '#/lesson/' + lesson.id;
  const target = step === 'locked' ? '#/lesson/' + suggested.id : url + '?mode=daily';
  const firstLook = !state.lessons[lesson.id]?.done && step === 'ready';
  dialog.innerHTML = `<div class="daily-intro">${buddy('cheer',68)}
    <h2 id="dialog-title">오늘의 두 문제</h2>
    <p>${step === 'ready' ? '오늘은 다른 숫자로 두 문제만 풀어 볼까요?' : dailyLines[step]}</p>
    ${firstLook ? `<p>오늘은 ${escape(lesson.title)} 문제예요.</p><a class="wish-link" href="${url}">개념 먼저 보기</a>` : ''}
    ${step==='ready'?`<div class="wish-tip">${star()} <strong>오늘 모을 수 있는 별 1개</strong>
      <small>힌트를 보고 해결해도 괜찮아요.</small></div>`:''}
    <div class="actions"><button class="btn" type="button">${label?'다음에':'확인'}</button>
    ${label ? `<a class="btn primary" href="${target}">${label}</a>` : ''}</div>
    ${step==='locked'?`<a class="wish-link" href="${url}?mode=daily&other=1">다른 기기에서 마쳤어요</a>`:''}
    </div>`;
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.showModal();
}

function estimate(s, link) {
  return `<div class="wish-between">
    <div aria-label="이 기기에서 모은 별 ${s.stars}개 · 예상">
      <small>이 기기에서 모은 별</small>
      <div class="wish-count">${star('full',22)}<b>${s.stars}개</b><small>· 예상</small></div>
    </div>
    ${link ? `<span class="wish-link">${icon('ticket',19)} 소원권 보기 ${icon('more',16)}</span>` : buddy('default',49)}
    </div>`;
}
export function starsCard(s, details = false) {
  const daily = s.dailyAwards.length;
  return `<a href="#/wishes" class="card star-info">${estimate(s,true)}
    ${details ? `<small class="wish-rule">레슨에서 ${s.stars-daily}개 · 오늘의 두 문제로 ${daily}개</small>` : ''}
    </a>`;
}

export function wishesPage({wishes}, s, from) {
  return `<div class="page wish-page">${heading('소원권',from)}
    <section class="card star-info">${estimate(s,false)}
      <small class="wish-rule">다른 기기에서 모은 별도 있을 수 있어요.<br>쓸 수 있는 별은 아빠와 함께 확인해 봐요.</small>
    </section>
    <div class="wish-between wish-question"><h2>어떤 소원을 부탁할까요?</h2><small>필요한 별</small></div>
    ${wishes.items.map((item,j)=>`<button class="card wish-ticket" data-wish="${escape(item.sku)}">
      ${ticketArt(j,44)}
      <span><strong>${escape(item.name)}</strong><small>${escape(item.description)}</small></span>
      <span class="wish-badge warm">${star('full',17)} ${item.cost}개</span>
    </button>`).join('')}
    <a class="wish-link" href="#/wishes/history">${icon('letter',19)} 내 소원 내역 ${icon('more',16)}</a>
    </div>`;
}

const ref = row => row.id.slice(-6).toUpperCase();
export function chooseWish(dialog, catalog, sku) {
  const item = catalog.items.find(x => x.sku === sku);
  if (!item || dialog.open) return;
  const previous = wishHistory().find(x => x.sku === sku &&
    (x.status === 'unsaved' || x.status === 'pending' || (x.status === 'sent' && Date.now()-x.created < 86400000)));
  function confirm() {
    dialog.innerHTML = `<div class="wish-confirm">
      <div class="wish-between">${ticketArt(catalog.items.indexOf(item),51)}
        <span class="wish-badge warm">${star('full',17)} 별 ${item.cost}개</span></div>
      <h2 id="dialog-title">${escape(item.name)}</h2>
      <p>${escape(item.prompt)}</p>
      <p>지금은 부탁만 보내요.<br>아빠가 약속하면 별 ${item.cost}개를 따로 둬요.</p>
      <div class="wish-tip">다른 기기에서 모은 별도<br>아빠와 함께 확인해 봐요.</div>
      <div class="actions"><button type="button" class="btn">다음에</button>
      <button type="button" class="btn primary" data-request>소원권 쓰기</button></div></div>`;
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.querySelector('[data-request]').onclick = e => {
      if (!dialog.open || e.currentTarget.disabled) return;
      e.currentTarget.disabled = true;
      e.currentTarget.textContent = '보내는 중…';
      queueWish(sku,catalog.version);
      dialog.close();
      location.hash = '#/wishes/history';
    };
  }
  if (previous) {
    dialog.innerHTML = `<h2 id="dialog-title">먼저 확인해 볼까요?</h2>
      <p>같은 소원을 부탁한 적이 있어요. 확인 번호 ${ref(previous)}</p>
      <div class="actions"><button class="btn">다음에</button>
      <a class="btn primary" href="#/wishes/history">내역 보기</a></div>
      ${previous.status==='sent'?'<button class="wish-link" data-new>새로 부탁하기</button>':''}`;
    dialog.querySelector('button').onclick = () => dialog.close();
    const again = dialog.querySelector('[data-new]');
    if (again) again.onclick = () => { confirm(); dialog.querySelector('button').focus(); };
  } else confirm();
  dialog.showModal();
}

function receipt(item, name, first) {
  const sent = item.status === 'sent', pending = item.status === 'pending', failed = item.status === 'failed';
  const label = sent ? '아빠에게 보냈어요' : pending ? '기기에 담아 뒀어요' : '아직 못 보냈어요';
  const detail = sent ? '아빠가 확인하면 알려 줄 거예요.' :
    pending ? (isConfigured() ? '인터넷에 연결되면 보낼게요.' : '아빠가 저장소를 연결하면 보낼게요.') :
    failed ? '소원권을 확인하고 다시 골라 볼까요?' : '이 화면에서 다시 시도해 주세요.';
  return `<article class="card receipt ${first?'newest':''}">
    ${first && sent ? buddy('cheer',60) : ''}
    <div class="wish-badge ${sent?'sent':pending?'waiting':'warm'}">
      ${icon(sent?'checked':pending?'wait':'info',17)}${label}</div>
    <h2>${escape(name)}</h2><small>${detail}</small>
    <div class="wish-between wish-ref">확인 번호 <strong>${ref(item)}</strong></div>
    ${failed ? '<a class="btn" href="#/wishes">소원권 다시 보기</a>' :
      item.status === 'unsaved' ? `<button class="btn" data-resend="${item.id}">다시 보내기</button>` : ''}
    </article>`;
}
export function receiptsPage({wishes}) {
  const rows = wishHistory();
  return `<div class="page wish-page">
    <header class="heading"><a href="#/wishes" aria-label="소원권으로">${icon('back')}</a><h1>내 소원 내역</h1></header>
    <div aria-live="polite">${rows.length ? rows.map((row,j) =>
      (j===1?'<h2 class="older-wishes">다른 소원</h2>':'') +
      receipt(row, wishes.items.find(item=>item.sku===row.sku)?.name ?? '이전 소원권',!j)).join('') :
      '<section class="card"><h2>이 기기에서 부탁한 소원이 아직 없어요.</h2><a href="#/wishes" class="btn">소원권 보기</a></section>'}</div>
    </div>`;
}
