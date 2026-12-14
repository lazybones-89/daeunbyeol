// 분수와 대분수는 분모를 먼저 읽으므로 마지막으로 읽는 수는 분자예요.
export function josa(number, withBatchim, withoutBatchim) {
  const lastNumber = String(number).split('/', 1)[0].trimEnd();
  return /[013678]$/.test(lastNumber) ? withBatchim : withoutBatchim;
}
