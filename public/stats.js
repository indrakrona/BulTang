// Anonymous play counts for our own server: a random number per browser, never a name. Off when the browser asks not to be tracked.
const on = !window.claude && !navigator.webdriver && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1';
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const id = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
let vid, sid, active = 0, seen = performance.now(), hiddenAt = 0, queue = [], timer = 0, match = null;
const live = () => on && store.get('bultang-nocount') !== '1' && !new URLSearchParams(location.search).has('draft');
function flush() { clearTimeout(timer); timer = 0; if (!queue.length || !live()) { queue = []; return; } const body = JSON.stringify({ v: vid, s: sid, e: queue.splice(0, 20) }); if (!navigator.sendBeacon?.('e', body)) fetch('e', { method: 'POST', body, keepalive: true }).catch(() => {}); }
function put(e, soon) { if (!live()) return; queue.push(e); if (soon) flush(); else timer ||= setTimeout(flush, 1500); }
const tick = () => { const n = performance.now(); if (!document.hidden) active += Math.min(40, (n - seen) / 1000); seen = n; };
const beat = () => { tick(); put({ t: 'beat', secs: Math.round(active) }, true); };
export const stats = {
  open() { if (!live()) return; vid = store.get('bultang-vid'); if (!/^[a-f0-9]{24}$/.test(vid || '')) store.set('bultang-vid', vid = id()); sid = id(); put({ t: 'open' }, true); setInterval(() => { if (!document.hidden) beat(); }, 30000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { const n = performance.now(); active += Math.min(40, (n - seen) / 1000); seen = n; hiddenAt = Date.now(); put({ t: 'beat', secs: Math.round(active) }, true); } else { seen = performance.now(); if (hiddenAt && Date.now() - hiddenAt > 18e5) { sid = id(); active = 0; put({ t: 'open' }, true); } } }); },
  start(o) { if (match) this.end({ result: 'quit' }); match = { id: id(), at: performance.now(), ...o }; put({ t: 'start', id: match.id, ...o }); },
  end(o) { if (!match) return; put({ t: 'end', id: match.id, secs: Math.round((performance.now() - match.at) / 1000), ...o }, true); match = null; },
  get playing() { return !!match; },
};
