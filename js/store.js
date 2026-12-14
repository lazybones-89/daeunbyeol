import { day } from './review.js';

const KEY = 'daeunbyeol.v1';
let snapshot;
export function changed() {
  try { return localStorage.getItem(KEY) !== snapshot; }
  catch { return false; }
}
export const fresh = () => ({
  schema: 1, stars: 0, badges: [], studyDays: [], lessons: {}, wrongNote: [],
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
const noteId = /^[a-z0-9_-]+$/;
function validate(s, lesson) {
  const known = id => lesson.problems.some(p => p.id === id);
  const validItem = x => known(x.problemId) && number(x.seed) && x.seed < 1e12;
  const counters = a => [a.lesson, a.retry, a.review].every(number);
  const badges = a => Array.isArray(a) && a.every(b => typeof b === 'string' && noteId.test(b));
  function session(t, extra) {
    if (!t) return true;
    if (!(extra ? ['review','wrong'].includes(t.mode) : t.mode === 'practice' && t.stage !== 'wrong') ||
        !/^[0-9a-f-]{36}$/i.test(t.id) || !Array.isArray(t.review) || !t.review.every(validItem) ||
        t.review.length > 2 || ![t.index,t.steps,t.score,t.reviewScore,t.elapsed,t.questionMs].every(number) ||
        !counters(t.reward) || !badges(t.badges) || ![1,2].includes(t.attempt) ||
        ![0,1,2].includes(t.pad.active) || typeof t.pad.mixed !== 'boolean' ||
        t.pad.values.length !== 3 || !t.pad.values.every(v => typeof v === 'string' && /^\d{0,4}$/.test(v)) ||
        !['','hint','correct','solution'].includes(t.feedback) || typeof t.message !== 'string') return false;
    if (extra && t.stage !== t.mode) return false;
    return t.stage === 'practice' ? t.index < lesson.problems.length :
      t.stage === 'concept' ? t.index < lesson.concept.length :
      t.stage === 'example' ? t.index < lesson.examples.length && t.steps <= lesson.examples[t.index].steps.length :
      ['review','wrong'].includes(t.stage) && t.index < t.review.length;
  }
  if (s.schema !== 1 || !number(s.stars) || !number(s.graduated) || !badges(s.badges) ||
      !s.studyDays.every(date) || !number(s.reviewCount) || !(s.reviewDay === '' || date(s.reviewDay)) ||
      !s.wrongNote.every(n => validItem(n) && [1,2,3].includes(n.box) && [0,1].includes(n.streak) && date(n.nextReview)) ||
      !['normal','large'].includes(s.settings.fontSize) || typeof s.settings.sound !== 'boolean' ||
      !session(s.extra, true) || !s.lessons || typeof s.lessons !== 'object' || Array.isArray(s.lessons) ||
      Object.entries(s.lessons).some(([id,l]) =>
        id !== lesson.id || typeof l.done !== 'boolean' || !number(l.best) || !session(l.resumeAt, false)) ||
      (s.result && (!counters(s.result.reward) || !badges(s.result.badges) ||
        ![s.result.total,s.result.score,s.result.elapsed].every(number) ||
        !['practice','review','wrong'].includes(s.result.mode)))) throw new Error('진도 코드를 확인해 주세요.');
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
  return (zip ? 'DB1Z-' : 'DB1-') + btoa(output);
}
export async function restore(code, lesson) {
  const match = /^DB1(Z?)-([a-zA-Z0-9+/=]+)$/.exec(code.trim());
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
