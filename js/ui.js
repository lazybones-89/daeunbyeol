export const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replaceAll('"','&quot;').replaceAll("'",'&#39;');

const icons = {
  ticket: '<path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4ZM15 6v2m0 3v2m0 3v2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
  checked: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  home: '<path d="M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2Z"/>',
  records: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 16v-4m4 4V8m4 8v-6"/>',
  settings: '<path d="m9 4 1-2h4l1 2 2 1 2-.2 2 3.4-1.3 2V14l1.3 1.8-2 3.4-2-.2-2 1-1 2h-4l-1-2-2-1-2 .2-2-3.4 1.3-2V10L3 8.2l2-3.4L7 5Z"/><circle cx="12" cy="12" r="3.3"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  back: '<path d="m14.5 5-7 7 7 7"/>',
  more: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  saved: '<path d="M6 18a5 5 0 0 1-.8-9.9A7 7 0 0 1 18.4 10a4 4 0 0 1-.4 8ZM9 13l2 2 4-4"/>',
  wait: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4m-7 8 2 2 4-4"/>',
  delete: '<path d="m2 12 6-8h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8ZM12 9l6 6m-6 0 6-6"/>',
  letter: '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>'
};
export const icon = (name, size=22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
export const star = (type='full', size=21) => `<img width="${size}" height="${size}" alt="별" src="./assets/${type}.svg">`;
export const buddy = (mood, size=48) => `<img class="buddy" width="${size}" height="${size}" alt="별이" src="./assets/star_${mood}.svg">`;
export const syncLabel = () => '<span class="sync" role="status"></span>';
export const dots = (i, n) => `<span class="dots" aria-label="전체 ${n}개 중 ${i}개">${Array.from({length:n}, (_,j) => `<i class="${j<i?'filled':''}"></i>`).join('')}</span>`;
export const heading = (text, back='home') => `<header class="heading"><a href="#/${back}" aria-label="뒤로">${icon('back')}</a><h1>${text}</h1>${syncLabel()}</header>`;
export function math(text) {
  return escape(text).replace(/(?:(\d+) )?(\d+)\/(\d+)/g, (_, whole, n, d) =>
    `<span class="number">${whole || ''}<span class="fraction"><span>${n}</span><span>${d}</span></span></span>`);
}
let toastTimer;
export function toast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.hidden = true, 3200);
}
let audio;
export function chime() {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    [659, 988].forEach((hz, i) => {
      const o = audio.createOscillator(), g = audio.createGain();
      const at = audio.currentTime + i * .095;
      o.frequency.value = hz;
      g.gain.setValueAtTime(.055, at);
      g.gain.exponentialRampToValueAtTime(.0001, at + .35);
      o.connect(g).connect(audio.destination);
      o.start(at);
      o.stop(at + .36);
    });
  } catch { /* Sound is optional. */ }
}
