// 이 모듈은 앱과 데이터 로딩보다 먼저 실행됩니다. 주소나 방문 기록에 토큰을 남기지 않습니다.
let pendingToken = null;

function captureRecovery() {
  pendingToken = null;
  const hash = location.hash.slice(1);
  if (!hash || hash.startsWith('/')) return;
  const params = new URLSearchParams(hash);
  const recovery = params.get('type') === 'recovery';
  const failed = params.has('error') || params.has('error_code');
  if (!recovery && !failed && !params.has('access_token') && !params.has('refresh_token')) return;
  if (recovery && !failed) pendingToken = params.get('access_token')?.trim() || null;
  history.replaceState(null, '', recovery || failed ? '#/dad/recovery' : '#/dad');
}

// 한 번만 화면에 넘기고, 다른 화면으로 이동하거나 탭을 닫으면 즉시 잊습니다.
export function takeRecoveryToken() {
  const token = pendingToken;
  pendingToken = null;
  return token;
}

captureRecovery();
window.addEventListener('hashchange', captureRecovery);
window.addEventListener('pagehide', () => { pendingToken = null; });
