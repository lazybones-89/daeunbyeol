import { day } from './review.js';
import { emptyReward } from './rewards.js';

const KEY = 'daeunbyeol.v1';
let snapshot;
export function changed() {
  try { return localStorage.getItem(KEY) !== snapshot; }
  catch { return false; }
}
export const fresh = () => ({
  schema: 2, stars: 0, legacyStars: 0, firstLessonDay: '', dailyAwards: [], dailySession: null,
  badges: [], studyDays: [], lessons: {}, wrongNote: [],
  graduated: 0, reviewDay: '', reviewCount: 0, extra: null, result: null,
  settings: { fontSize: 'normal', sound: true }
});

export function save(state) {
  try {
    const text = JSON.stringify(state);
    localStorage.setItem(KEY, text);
    snapshot = text;
    return true;
  } catch { return false; }
}

export function load(lesson) {
  try { snapshot = localStorage.getItem(KEY); }
  catch { return fresh(); } // Keep the current session usable when storage is blocked.
  try {
    if (!snapshot) return fresh();
    return validate(JSON.parse(snapshot), lesson);
  } catch { return null; }
}

const number = n => Number.isSafeInteger(n) && n >= 0;
const date = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && day(new Date(d + 'T12:00')) === d;
const noteId = /^[a-z0-9_-]{1,96}$/;
const setId = value => typeof value === 'string' && noteId.test(value) && value !== 'original';

// v1에서 얻은 별은 기록으로만 남긴다. 진행 중이던 회차에 새 보상의
// 조건을 소급 적용할 수 없으므로 해당 회차는 끝까지 기존 기록으로 분류한다.
function migrateLegacy(s) {
  function resume(t) {
    if (!t) return;
    Object.assign(t, { activity: 'legacy', setId: null, items: [], otherDevice: false,
      solo: 0, hintBeforeSubmit: false });
    delete t.reward;
  }
  Object.assign(s, { schema: 2, legacyStars: s.stars, stars: 0, firstLessonDay: '',
    dailySession: null, dailyAwards: [] });
  for (const progress of Object.values(s.lessons)) {
    progress.stars = progress.retryCount = 0;
    resume(progress.resumeAt);
  }
  resume(s.extra);
  if (s.result) Object.assign(s.result, { activity: 'legacy', solo: 0, reward: emptyReward() });
}

function validate(s, lesson) {
  if (s.schema === 1) migrateLegacy(s);
  const known = id => lesson.problems.some(p => p.id === id);
  const validItem = x => known(x.problemId) && number(x.seed) && x.seed < 1e12;
  const counters = a => [0,2].includes(a.lesson) && [a.eighty,a.perfect,a.daily].every(n => [0,1].includes(n));
  const badges = a => Array.isArray(a) && a.every(b => typeof b === 'string' && noteId.test(b));
  const activity = t => t.mode === 'daily' ? t.activity === 'daily' :
    ['free','legacy'].includes(t.activity) || (t.mode === 'practice' && ['lesson','retry'].includes(t.activity));
  function session(t, slot) {
    if (!t) return true;
    const count = t.activity === 'daily' ? 2 : t.activity === 'retry' ? lesson.problems.length : 0;
    if (!(slot === 'extra' ? ['review','wrong'].includes(t.mode) && t.mode === t.stage : t.mode === slot && t.stage !== 'wrong') ||
        !activity(t) || t.completed || typeof t.hintBeforeSubmit !== 'boolean' || typeof t.otherDevice !== 'boolean' ||
        !Array.isArray(t.items) || t.items.length !== count || !t.items.every(validItem) ||
        new Set(t.items.map(q => q.problemId)).size !== count ||
        (count ? !setId(t.setId) || t.stage !== 'practice' : t.setId !== (t.activity === 'lesson' ? 'original' : null)) ||
        !/^[0-9a-f-]{36}$/i.test(t.id) || !Array.isArray(t.review) || !t.review.every(validItem) ||
        t.review.length > 2 || ![t.index,t.steps,t.score,t.reviewScore,t.elapsed,t.questionMs].every(number) ||
        !number(t.solo) || t.solo > (slot === 'extra' ? t.reviewScore : t.score) ||
        t.score > (count || lesson.problems.length) || t.reviewScore > t.review.length ||
        !badges(t.badges) || ![1,2].includes(t.attempt) ||
        ![0,1,2].includes(t.pad.active) || typeof t.pad.mixed !== 'boolean' ||
        t.pad.values.length !== 3 || !t.pad.values.every(v => typeof v === 'string' && /^\d{0,4}$/.test(v)) ||
        !['','hint','correct','solution'].includes(t.feedback) || typeof t.message !== 'string') return false;
    return t.stage === 'practice' ? t.index < (count || lesson.problems.length) :
      t.stage === 'concept' ? t.index < lesson.concept.length :
      t.stage === 'example' ? t.index < lesson.examples.length && t.steps <= lesson.examples[t.index].steps.length :
      ['review','wrong'].includes(t.stage) && t.index < t.review.length;
  }
  if (s.schema !== 2 || !number(s.legacyStars) || !number(s.graduated) || !badges(s.badges) ||
      !(s.firstLessonDay === '' || date(s.firstLessonDay)) || !session(s.dailySession, 'daily') ||
      !Array.isArray(s.dailyAwards) || !s.dailyAwards.every(a => date(a.day) && setId(a.setId)) ||
      new Set(s.dailyAwards.map(a => a.day)).size !== s.dailyAwards.length ||
      new Set(s.dailyAwards.map(a => a.setId)).size !== s.dailyAwards.length ||
      !s.studyDays.every(date) || !number(s.reviewCount) || !(s.reviewDay === '' || date(s.reviewDay)) ||
      !s.wrongNote.every(n => validItem(n) && [1,2,3].includes(n.box) && [0,1].includes(n.streak) && date(n.nextReview)) ||
      !['normal','large'].includes(s.settings.fontSize) || typeof s.settings.sound !== 'boolean' ||
      !session(s.extra, 'extra') || !s.lessons || typeof s.lessons !== 'object' || Array.isArray(s.lessons) ||
      Object.entries(s.lessons).some(([id,l]) =>
        id !== lesson.id || typeof l.done !== 'boolean' || !number(l.best) || !session(l.resumeAt, 'practice') ||
        ![0,2,3,4].includes(l.stars) || !number(l.retryCount)) ||
      (s.result && (!activity(s.result) || !counters(s.result.reward) || !badges(s.result.badges) ||
        !number(s.result.solo) || s.result.solo > s.result.score || s.result.score > s.result.total ||
        ![s.result.total,s.result.score,s.result.elapsed].every(number) ||
        !['practice','review','wrong','daily'].includes(s.result.mode)))) throw new Error('진도 코드를 확인해 주세요.');
  // 누계 자체를 바꾸거나 백업을 반복해서 읽어도 새로 적립하지 않는다.
  s.stars = Object.values(s.lessons).reduce((sum, l) => sum + l.stars, s.dailyAwards.length);
  return s;
}

// Backups contain only progress. No auth session, API credentials, or outbox entries.
async function transform(data, stream) {
  return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
}
export async function backup(state) {
  let bytes = new TextEncoder().encode(JSON.stringify(state));
  const zip = 'CompressionStream' in window && 'DecompressionStream' in window;
  if (zip) bytes = await transform(bytes, new CompressionStream('gzip'));
  let output = '';
  for (const byte of bytes) output += String.fromCharCode(byte);
  return (zip ? 'DB2Z-' : 'DB2-') + btoa(output);
}
export async function restore(code, lesson) {
  const match = /^DB[12](Z?)-([a-zA-Z0-9+/=]+)$/.exec(code.trim());
  if (!match || code.length > 100000) throw new Error();
  let bytes = Uint8Array.from(atob(match[2]), x => x.charCodeAt(0));
  if (match[1]) {
    const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const parts = [];
    let size = 0;
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      if ((size += value.length) > 1000000) { await reader.cancel(); throw new Error(); }
      parts.push(value);
    }
    bytes = await new Blob(parts).arrayBuffer();
  }
  return validate(JSON.parse(new TextDecoder().decode(bytes)), lesson);
}
