import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../config.js';

const base = SUPABASE_URL.trim().replace(/\/+$/, '');
const key = SUPABASE_ANON_KEY.trim();
// Keep v2 rows out of an older open tab's v1 serializer (it would drop reward fields).
const prefix = 'daeunbyeol.outbox.v1.';
const studyPrefix = 'daeunbyeol.outbox.v2.';
const pendingName = row => (row.reward_version === 2 ? studyPrefix : prefix) + row.id;
const isQueuedEvent = key => key?.startsWith(prefix) || key?.startsWith(studyPrefix);
const failedPrefix = 'daeunbyeol.failed.v1.';
const syncKey = 'daeunbyeol.lastSync.v1';
const listeners = new Set();
const volatile = new Map();
const volatileFailures = new Map();
let status = '저장됨';
let running;
let retryTimer;
let retryDelay = 2000;
let lastSuccess = 0;

export function isConfigured() {
  if (!base || !key || base.includes('YOUR_PROJECT_REF') || key.includes('YOUR_') || key.startsWith('sb_secret_')) return false;
  try {
    const url = new URL(base);
    const local = url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
    if (url.origin !== base || (url.protocol !== 'https:' && !local)) return false;
    if (key.startsWith('sb_publishable_')) return /^sb_publishable_\S+$/.test(key);
    if (!key.startsWith('eyJ') || key.split('.').length !== 3) return false;
    const payload = key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).role === 'anon';
  } catch {
    return false;
  }
}

export function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(bytes, (v, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + v.toString(16).padStart(2, '0')).join('');
}

// 학습 기록에는 공개 키만 씁니다. 아빠의 토큰은 별도로 지정한 요청에만 씁니다.
async function request(path, { body, token, prefer, method, abort = new AbortController() } = {}) {
  const timer = setTimeout(() => abort.abort(), 12000);
  try {
    const headers = { apikey: key };
    if (token) headers.Authorization = 'Bearer ' + token;
    else if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;
    if (prefer) headers.Prefer = prefer;
    if (body) headers['Content-Type'] = 'application/json';
    return await fetch(base + path, {
      method: method ?? (body ? 'POST' : 'GET'), headers,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store', credentials: 'omit', redirect: 'error',
      referrerPolicy: 'no-referrer', signal: abort.signal
    });
  } catch {
    throw authError('network');
  } finally {
    clearTimeout(timer);
  }
}

export function lastSync() {
  try { return Number(localStorage.getItem(syncKey)) || lastSuccess || null; }
  catch { return lastSuccess || null; }
}

function publish(next) {
  status = isConfigured() ? next : '기기에 저장됨';
  for (const listener of listeners) listener(status);
}

export function watchSync(listener) {
  listeners.add(listener);
  listener(status);
  return () => listeners.delete(listener);
}

// 한 이벤트를 한 키에 저장해 두 탭의 추가/전송이 서로의 대기열을 덮어쓰지 않게 합니다.
function pendingKeys() {
  const keys = new Set(volatile.keys());
  try {
    for (const name of Object.keys(localStorage)) if (isQueuedEvent(name)) keys.add(name);
  } catch { /* 저장소를 차단한 브라우저에서는 현재 탭 메모리만 사용합니다. */ }
  return [...keys];
}

export function pendingCount() { return pendingKeys().length; }

export function failedCount() {
  try {
    return volatileFailures.size + Object.keys(localStorage).filter(k => k.startsWith(failedPrefix)).length;
  } catch { return volatileFailures.size; }
}

function removePending(name) {
  if (!volatile.delete(name)) localStorage.removeItem(name);
}

// 응답 원문은 보관하지 않습니다. 다른 탭이나 다음 접속에서도 실패 건은 재전송하지 않습니다.
function markFailed(name, row, httpStatus, reason) {
  const id = name.slice(name.lastIndexOf('.') + 1);
  const failure = { event: row ? eventRow(row) : null, httpStatus, reason, failedAt: new Date().toISOString() };
  const storageKey = failedPrefix + id;
  try { localStorage.setItem(storageKey, JSON.stringify(failure)); }
  catch { volatileFailures.set(storageKey, failure); }
  removePending(name);
}

// 이전 버전에서 권한·주소 설정 오류로 분리된 항목도 원래 UUID로 다시 보냅니다.
function restorePending() {
  let names;
  try { names = Object.keys(localStorage).filter(k => k.startsWith(failedPrefix)); }
  catch { return; }
  for (const name of names) {
    try {
      const failure = JSON.parse(localStorage.getItem(name));
      if (failure?.reason !== 'rejected' || ![401, 403, 404].includes(failure.httpStatus)) continue;
      const row = failure.event;
      if (!row?.id || name !== failedPrefix + row.id) continue;
      const pending = pendingName(row);
      if (localStorage.getItem(pending) === null) localStorage.setItem(pending, JSON.stringify(eventRow(row)));
      localStorage.removeItem(name);
    } catch { /* 읽기나 저장에 실패하면 원본을 남겨 둡니다. */ }
  }
}

// 번호, 채점 결과 등 필요한 필드만 보냅니다. 답안 원문이나 사용자 정보는 제외합니다.
function eventRow(event) {
  const {
    id = newId(), occurred_at = new Date().toISOString(), session_id, lesson_id,
    type, phase, problem_id, attempt, correct, duration_ms = 0, stars = 0, note_state, score, total
  } = event;
  const row = { id, occurred_at, session_id, lesson_id, type, phase, problem_id, attempt,
    correct, duration_ms, stars, note_state, score, total };
  // A pending v1 session keeps its original contract even after an upgrade.
  if (event.reward_version === 2) {
    Object.assign(row, { reward_version: 2, activity: event.activity,
      set_id: event.set_id ?? null, stars: 0 });
    if (type === 'answer') row.hint_before_submit = event.hint_before_submit;
  }
  return row;
}

export function enqueue(event) {
  const row = eventRow(event);
  const name = pendingName(row);
  try { localStorage.setItem(name, JSON.stringify(row)); }
  catch { volatile.set(name, row); }
  void flush();
}

async function sendPending() {
  // 전송 중 새로 들어온 항목도 보냅니다. 영구 오류는 분리하고 다음 항목을 처리합니다.
  while (navigator.onLine) {
    const batch = pendingKeys();
    if (!batch.length) return;
    for (const name of batch) {
      if (!navigator.onLine) return;
      let row = volatile.get(name);
      if (!row) {
        const raw = localStorage.getItem(name);
        if (raw === null) continue; // 다른 탭이 먼저 처리함
        try { row = JSON.parse(raw); }
        catch { markFailed(name, null, null, 'invalid_json'); continue; }
      }
      if (!row?.id || name !== pendingName(row)) {
        markFailed(name, null, null, 'invalid_id');
        continue;
      }
      const response = await request('/rest/v1/events', { body: eventRow(row), prefer: 'return=minimal' });
      // 응답만 유실된 경우 같은 UUID로 재시도합니다. 유일 제약은 events.id 하나입니다.
      const code = response.status;
      const duplicate = code === 409 && (await response.json().catch(() => null))?.code === '23505';
      if (!response.ok && !duplicate) {
        if (![400, 409, 422].includes(code)) return;
        markFailed(name, row, code, 'rejected');
        continue;
      }
      removePending(name);
      lastSuccess = Date.now();
      try { localStorage.setItem(syncKey, String(lastSuccess)); } catch { /* 메모리 값 유지 */ }
      retryDelay = 2000;
    }
  }
}

export function flush() {
  if (running) return running;
  clearTimeout(retryTimer);
  const waiting = pendingKeys().length > 0;
  if (!waiting || !isConfigured() || !navigator.onLine) {
    publish(waiting ? '저장 대기' : '저장됨');
    return Promise.resolve();
  }
  running = Promise.resolve().then(sendPending).catch(() => { /* 실패한 항목은 그대로 재시도합니다. */ }).finally(() => {
    running = null;
    const pending = pendingKeys().length;
    publish(pending ? '저장 대기' : '저장됨');
    if (pending && navigator.onLine) {
      retryTimer = setTimeout(flush, retryDelay);
      retryDelay = Math.min(retryDelay * 2, 60000);
    }
  });
  publish('저장 중…');
  return running;
}

window.addEventListener('online', () => { void flush(); void flushWishes(); });
window.addEventListener('offline', () => {
  if (pendingKeys().length) publish('저장 대기');
});
window.addEventListener('storage', event => {
  if (event.key?.startsWith(wishPrefix)) changedWishes();
  if (!running && (isQueuedEvent(event.key) || event.key?.startsWith(failedPrefix))) {
    publish(pendingKeys().length ? '저장 대기' : '저장됨');
  }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { void flush(); void flushWishes(); }
});
restorePending();
void flush();

// 아빠 계정의 인증 정보와 보고서는 localStorage나 대기열에 넣지 않습니다.
let session = null;
let loginVersion = 0;
function authError(code) {
  const message = {
    config: '아빠 리포트 연결 설정이 필요합니다.',
    offline: '인터넷에 연결한 뒤 다시 시도해 주세요.',
    credentials: '이메일과 비밀번호를 확인해 주세요.',
    forbidden: '이 계정에는 기록을 볼 권한이 없습니다.',
    expired: '로그인이 만료됐습니다. 다시 로그인해 주세요.',
    recovery: '재설정 링크가 만료됐거나 유효하지 않아요. 새 메일의 링크를 열어 주세요.',
    password: '새 비밀번호를 사용할 수 없어요. 이전과 다른 비밀번호로 다시 시도해 주세요.',
    limited: '잠시 후 다시 시도해 주세요.',
    network: '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.',
    conflict: '별이나 요청 상태가 달라졌습니다. 새로고침 후 확인해 주세요.',
    cancelled: '로그인을 취소했습니다.'
  }[code];
  return Object.assign(new Error(message), { code });
}

async function readJSON(response) {
  if (!response.ok) throw authError('network');
  try { return await response.json(); }
  catch { throw authError('network'); }
}

export function dadSignedIn() {
  return Boolean(session && session.expires > Date.now());
}

// 재설정 토큰은 이 요청에서만 사용합니다. 리포트 로그인 세션에 넣지 않습니다.
export async function updateDadPassword(token, password, abort) {
  if (!token) throw authError('recovery');
  if (!isConfigured()) throw authError('config');
  if (!navigator.onLine) throw authError('offline');
  const response = await request('/auth/v1/user', {
    method: 'PUT', token, body: { password }, abort
  });
  if ([401, 403].includes(response.status)) throw authError('recovery');
  if ([400, 422].includes(response.status)) throw authError('password');
  if (response.status === 429) throw authError('limited');
  if (!response.ok) throw authError('network');
}

export async function loginDad(email, password) {
  const version = ++loginVersion;
  session = null;
  if (!isConfigured()) throw authError('config');
  if (!navigator.onLine) throw authError('offline');
  const response = await request('/auth/v1/token?grant_type=password', {
    body: { email: email.trim(), password }
  });
  if ([400, 401, 403].includes(response.status)) throw authError('credentials');
  const { access_token: token, expires_in: seconds = 3600 } = await readJSON(response);
  if (version !== loginVersion) throw authError('cancelled');
  if (!token) throw authError('credentials');
  const permission = await readJSON(await request('/rest/v1/rpc/is_dad', { token, body: {} }));
  if (version !== loginVersion) throw authError('cancelled');
  if (permission !== true) throw authError('forbidden');
  session = { token, expires: Date.now() + seconds * 1000 };
}

export async function getDadEvents() {
  if (!dadSignedIn()) throw authError('expired');
  if (!navigator.onLine) throw authError('offline');
  const current = session;
  const events = new Map();
  const limit = 500;
  for (let offset = 0; ; ) {
    const response = await request('/rest/v1/events?select=*&order=occurred_at.desc,id.desc&limit=' +
      limit + '&offset=' + offset, { token: current.token, prefer: 'count=exact' });
    if (current !== session) throw authError('cancelled');
    if ([401, 403].includes(response.status)) {
      session = null;
      throw authError('expired');
    }
    const page = await readJSON(response);
    if (current !== session) throw authError('cancelled');
    if (!Array.isArray(page)) throw authError('network');
    const before = events.size;
    for (const row of page) events.set(row.id, row);
    offset += page.length;
    const count = Number(response.headers.get('content-range')?.split('/')[1]);
    if (before === events.size || (Number.isFinite(count) ? offset >= count : page.length < limit)) break;
  }
  return [...events.values()];
}

export async function logoutDad() {
  ++loginVersion;
  const previous = session;
  session = null;
  if (previous && navigator.onLine) {
    try { await request('/auth/v1/logout?scope=local', { token: previous.token, body: {} }); }
    catch { /* 연결 실패 시에도 탭의 인증 정보는 이미 제거됐습니다. */ }
  }
}

// One durable entry per wish. Only pending entries form the outbox. Terminal
// entries share its UUID key, so a crash cannot split a receipt from its status.
const wishPrefix = 'daeunbyeol.wish.v2.';
const idPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const wishListeners = new Set();
const inMemory = new Map();
let wishRunning, wishTimer, wishDelay = 2000;

function readWish(id) {
  let item = inMemory.get(id);
  try { item ??= JSON.parse(localStorage.getItem(wishPrefix + id)); } catch { return null; }
  if (!item || item.id !== id || !idPattern.test(id) || !/^[a-z_]{1,32}$/.test(item.sku) ||
      !Number.isSafeInteger(item.catalog_version) || !Number.isFinite(item.created) ||
      !['pending', 'sent', 'failed', 'unsaved'].includes(item.status)) return null;
  return item;
}
export function wishHistory() {
  const ids = new Set(inMemory.keys());
  try {
    for (const key of Object.keys(localStorage))
      if (key.startsWith(wishPrefix)) ids.add(key.slice(wishPrefix.length));
  } catch { /* No storage available. Show only this tab's receipts. */ }
  return [...ids].map(readWish).filter(Boolean).sort((a,b) => b.created - a.created);
}
export function watchWishes(listener) {
  wishListeners.add(listener);
  return () => wishListeners.delete(listener);
}
function changedWishes() {
  for (const listener of wishListeners) listener();
}
function storeWish(item, initial = false) {
  try {
    localStorage.setItem(wishPrefix + item.id, JSON.stringify(item));
    inMemory.delete(item.id);
  } catch {
    inMemory.set(item.id, initial ? {...item, status:'unsaved'} : item);
  }
  changedWishes();
}
export function queueWish(sku, version) {
  const item = {id:newId(), sku, catalog_version:version, created:Date.now(), status:'pending'};
  storeWish(item, true);
  void flushWishes();
  return item.id;
}
export function retryWish(id) {
  const item = readWish(id);
  if (item?.status === 'unsaved') storeWish({...item, status:'pending'}, true);
  void flushWishes();
}
const waitingWishes = () => wishHistory().filter(item => item.status === 'pending');

async function sendWishes() {
  while (navigator.onLine) {
    const pending = waitingWishes();
    if (!pending.length) break;
    for (const item of pending) {
      const {id, sku, catalog_version} = item;
      if (!navigator.onLine) return;
      if (readWish(id)?.status !== 'pending') continue;
      const response = await request('/rest/v1/wish_requests', {
        body: {id, sku, catalog_version}, prefer:'return=minimal'
      });
      const status = response.status;
      // The only unique key on wish_requests is its random request id.
      const duplicate = status === 409 && (await response.json().catch(() => null))?.code === '23505';
      if (!response.ok && !duplicate && ![400,409,422].includes(status)) return;
      if (readWish(id)?.status === 'pending') {
        storeWish({id,sku,catalog_version,created:item.created,
          status:response.ok || duplicate ? 'sent' : 'failed'});
      }
      wishDelay = 2000;
    }
  }
}
export function flushWishes() {
  if (wishRunning) return wishRunning;
  clearTimeout(wishTimer);
  if (!isConfigured() || !navigator.onLine || !waitingWishes().length) return Promise.resolve();
  wishRunning = Promise.resolve().then(sendWishes).catch(() => {
    // Network errors and uncertain responses leave the original id pending.
  }).finally(() => {
    wishRunning = null;
    if (navigator.onLine && waitingWishes().length) {
      wishTimer = setTimeout(flushWishes, wishDelay);
      wishDelay = Math.min(wishDelay * 2, 60000);
    }
  });
  return wishRunning;
}
void flushWishes();

// Keep these authenticated RPCs out of both anonymous offline queues.
async function dadRPC(name, body) {
  if (!dadSignedIn()) throw authError('expired');
  if (!navigator.onLine) throw authError('offline');
  const current = session;
  const response = await request('/rest/v1/rpc/' + name, {token:current.token, body});
  if (session !== current) throw authError('cancelled');
  if ([401,403].includes(response.status)) {
    session = null;
    throw authError('expired');
  }
  if (response.status === 404) throw authError('config');
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    if ([400,409,422].includes(response.status) || error?.code === 'P0001') throw authError('conflict');
    throw authError('network');
  }
  const result = await readJSON(response);
  if (current !== session) throw authError('cancelled');
  return result;
}
export const getDadRewards = () => dadRPC('dad_rewards', {});
export const dadRewardAction = payload => dadRPC('dad_reward_action', {payload});
