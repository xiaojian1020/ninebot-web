/** 统一日志 */
const listeners = new Set();

export function log(msg, level = 'info') {
  const line = `[${new Date().toISOString().slice(11, 19)}] ${msg}`;
  console[level === 'error' ? 'error' : 'log'](line);
  for (const fn of listeners) fn(line, level);
}

export function onLog(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
