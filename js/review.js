// All calendar arithmetic uses the learner's local date, including across DST changes.
export function day(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');
}

// 날짜를 바꾸는 검수용 쿼리는 로컬 서버에서만 허용한다.
export function testDay() {
  if (typeof location === 'undefined') return '';
  const { hostname, search } = location;
  const override = new URLSearchParams(search).get('date');
  if (['localhost', '127.0.0.1'].includes(hostname) && /^\d{4}-\d\d-\d\d$/.test(override) &&
      day(new Date(override + 'T12:00')) === override) return override;
  return '';
}

export function today() {
  return testDay() || day();
}

export function shift(date, days) {
  const d = new Date(date + 'T12:00');
  d.setDate(d.getDate() + days);
  return day(d);
}

export function weekCount(state, date = today()) {
  const monday = shift(date, -((new Date(date + 'T12:00').getDay() + 6) % 7));
  return state.studyDays.filter(d => d >= monday && d <= date).length;
}

// 독립 복습과 레슨 앞 복습은 같은 대기열을 쓴다. 이미 편성한 문제를
// 다른 레슨에서 다시 꺼내면 한도가 넘거나 같은 노트가 두 번 졸업할 수 있다.
export function pausedReview(state) {
  return state.extra || Object.values(state.lessons).find(p => p.resumeAt?.stage === 'review')?.resumeAt || null;
}

export function due(state, date = today(), lesson = null) {
  if (pausedReview(state)) return [];
  const done = state.reviewDay === date ? state.reviewCount : 0;
  return state.wrongNote.filter(n => n.nextReview <= date &&
      (!lesson || lesson.problems.some(p => p.id === n.problemId)))
    .sort((a, b) => a.nextReview.localeCompare(b.nextReview)).slice(0, Math.max(0, 2 - done));
}

export function updateNote(state, id, isReview, correct, attempt, date = today()) {
  let note = state.wrongNote.find(n => n.problemId === id);
  if (!isReview && correct) return null;
  if (!note) {
    if (correct) return null;
    note = { problemId: id, box: 0, seed: Math.floor(Math.random() * 100000), streak: 0 };
    state.wrongNote.push(note);
  }
  if (isReview) {
    note.seed++;
    note.streak = correct ? (attempt === 1 ? note.streak + 1 : 1) : 0;
    if (note.streak >= 2) {
      state.wrongNote.splice(state.wrongNote.indexOf(note), 1);
      state.graduated++;
      return 'graduated';
    }
    note.box = Math.min(note.box + 1, 3);
  } else {
    note.box = 1;
    note.streak = 0;
  }
  note.nextReview = shift(date, [0, 1, 3, 7][note.box]);
  return isReview ? 'learning' : 'added';
}
