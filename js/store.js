import { isSpaceLesson, spaceSession } from './space.js';
import { isCircleLesson, circleSession } from './circle.js';
import { isCylinderLesson, cylinderSession } from './cylinder.js';
import { isPropLesson, propSession } from './prop.js';
import { isDecdiv2Lesson, decdiv2Session } from './decdiv2.js';
import { isFracdivLesson, fracdivSession } from './fracdiv.js';
import { isVolumeLesson, volumeSession } from './volume.js';
import { isGraphLesson } from './graph.js';
import { isRatioLesson, ratioSession } from './ratio.js';
import { prismSession } from './prism.js';
import { isDecimalLesson, decimalSession } from './decimal.js';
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
  badges: [], studyDays: [], lessons: {}, lastLessonId: '', wrongNote: [],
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

export function load(lessons) {
  try { snapshot = localStorage.getItem(KEY); }
  catch { return fresh(); } // Keep the current session usable when storage is blocked.
  try {
    if (!snapshot) return fresh();
    return validate(JSON.parse(snapshot), lessons);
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

function validate(s, lessons) {
  if (s.schema === 1) migrateLegacy(s);
  const catalog = lessons instanceof Map ? lessons : new Map([[lessons.id, lessons]]);
  const owner = new Map();
  for (const lesson of catalog.values()) {
    for (const problem of lesson.problems) owner.set(problem.id, lesson.id);
  }
  const validItem = x => owner.has(x.problemId) && number(x.seed) && x.seed < 1e12;
  // DB1과 이전 DB2는 b 한 레슨만 있었다. 목록 순서와 상관없이 당시의
  // 회차만 보완하고, 새 진도에서 서로 맞지 않는 ID는 그대로 거부한다.
  const oldId = 'm6-1-01-b';
  // An older tab can preserve lastLessonId but write a new b session without
  // lessonId. Only infer ownership if the entire profile still belongs to b.
  const prior = Object.keys(s.lessons).every(id => id === oldId);
  if (prior) {
    const b = s.lessons[oldId];
    if (!Object.hasOwn(s, 'lastLessonId')) s.lastLessonId = b?.resumeAt || b?.done ? oldId : '';
    if (s.result && !Object.hasOwn(s.result, 'lessonId')) s.result.lessonId = oldId;
  }
  const counters = a => [0,2].includes(a.lesson) && [a.eighty,a.perfect,a.daily].every(n => [0,1].includes(n));
  const badges = a => Array.isArray(a) && a.every(b => typeof b === 'string' && noteId.test(b));
  const activity = t => t.mode === 'daily' ? t.activity === 'daily' :
    ['free','legacy'].includes(t.activity) || (t.mode === 'practice' && ['lesson','retry'].includes(t.activity));
  function session(t, slot, parentId) {
    if (!t) return true;
    const id = parentId ?? owner.get((slot === 'daily' ? t.items : t.review)?.[0]?.problemId);
    const lesson = catalog.get(id);
    if (prior && !Object.hasOwn(t, 'lessonId')) t.lessonId = oldId;
    if (!lesson || t.lessonId !== id || !Object.hasOwn(s.lessons, id)) return false;
    const belongs = item => validItem(item) && owner.get(item.problemId) === id;
    const count = t.activity === 'daily' ? 2 : t.activity === 'retry' ? lesson.problems.length : 0;
    if (!(slot === 'extra' ? ['review','wrong'].includes(t.mode) && t.mode === t.stage : t.mode === slot && t.stage !== 'wrong') ||
        !activity(t) || t.completed || typeof t.hintBeforeSubmit !== 'boolean' || typeof t.otherDevice !== 'boolean' ||
        !Array.isArray(t.items) || t.items.length !== count || !t.items.every(belongs) ||
        new Set(t.items.map(q => q.problemId)).size !== count ||
        (count ? !setId(t.setId) || t.stage !== 'practice' : t.setId !== (t.activity === 'lesson' ? 'original' : null)) ||
        !/^[0-9a-f-]{36}$/i.test(t.id) || !Array.isArray(t.review) || !t.review.every(belongs) ||
        t.review.length > 2 || ![t.index,t.steps,t.score,t.reviewScore,t.elapsed,t.questionMs].every(number) ||
        !number(t.solo) || t.solo > (slot === 'extra' ? t.reviewScore : t.score) ||
        t.score > (count || lesson.problems.length) || t.reviewScore > t.review.length ||
        !badges(t.badges) || ![1,2].includes(t.attempt) ||
        ![0,1,2].includes(t.pad.active) || typeof t.pad.mixed !== 'boolean' ||
        (isSpaceLesson(lesson) ? !spaceSession(lesson,t) :
          isPropLesson(lesson) ? !propSession(lesson,t) :
          isCircleLesson(lesson) ? !circleSession(lesson,t) :
          isCylinderLesson(lesson) ? !cylinderSession(lesson,t) :
          isDecdiv2Lesson(lesson) ? !decdiv2Session(lesson,t) :
          isFracdivLesson(lesson) ? !fracdivSession(lesson,t) :
          isVolumeLesson(lesson) ? !volumeSession(lesson,t) :
          isGraphLesson(lesson) || isRatioLesson(lesson) ? !ratioSession(lesson,t) :
          isDecimalLesson(lesson) ? !decimalSession(lesson,t) :
          t.pad.values.length !== 3 || !t.pad.values.every(v => typeof v === 'string' && /^\d{0,4}$/.test(v))) ||
        !['','hint','correct','solution'].includes(t.feedback) || typeof t.message !== 'string') return false;
    // v0.4까지는 첫 오답에 힌트가 자동으로 열렸다. 이미 본 사실만 남기고
    // 입력 중인 숫자와 시도는 보존한다. 새 버전의 무힌트 재시도는 feedback이 비어 있다.
    if (t.feedback === 'hint' && !t.hintBeforeSubmit) {
      if (t.attempt !== 2) return false;
      t.hintBeforeSubmit = true;
      t.feedback = '';
      t.message = '';
    }
    if (count) {
      // 자료가 없는 동안에는 원래 회차를 보관한다. 등록 자료를 읽었다면
      // 문제 순서와 실제 seed까지 일치하는 세트만 복원한다.
      const sets = lesson.challenges?.[t.activity];
      if (sets?.length) {
        const set = sets.find(x => x.id === t.setId);
        if (!set || !t.items.every((item, i) => item.problemId === set.items[i].problemId &&
            item.seed === set.items[i].seed)) return false;
      }
    }
    if (lesson.problems[0]?.generator === 'prism' && !prismSession(lesson, t)) return false;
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
      !(s.lastLessonId === '' || (catalog.has(s.lastLessonId) && Object.hasOwn(s.lessons, s.lastLessonId))) ||
      Object.entries(s.lessons).some(([id,l]) =>
        !catalog.has(id) || typeof l.done !== 'boolean' || !number(l.best) || !session(l.resumeAt, 'practice', id) ||
        ![0,2,3,4].includes(l.stars) || !number(l.retryCount)) ||
      (s.result && (!Object.hasOwn(s.lessons, s.result.lessonId) || !activity(s.result) ||
        !counters(s.result.reward) || !badges(s.result.badges) ||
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
export async function restore(code, lessons) {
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
  return validate(JSON.parse(new TextDecoder().decode(bytes)), lessons);
}
