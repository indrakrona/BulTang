// Deflave's daily score table, used by every game. Kept in the deflave repository (website/games/shared/scores.js): change it there and copy it to the games.
const SITE = 'https://deflave.com', name = /^([a-z0-9-]+)\.deflave\.com$/.exec(location.hostname)?.[1];
export const keep = prefix => ({ get(k) { try { return localStorage.getItem(prefix + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(prefix + k, v); } catch { /* private mode */ } }, read(k) { try { return JSON.parse(this.get(k)); } catch { return null; } } });
// Everyone in Indonesia changes day together, at midnight in Jakarta
export const today = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), dayNumber = (first, d = today()) => Math.round((Date.parse(d) - Date.parse(first)) / 864e5) + 1;
export const prettyDay = (d = today()) => new Date(d + 'T12:00:00Z').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
export const dots = n => Math.round(n).toLocaleString('id-ID');

/* ---------- score table. The website gives a ticket when a game starts and checks it when the score comes in ---------- */
const me = keep('deflave-'); let ticket = null, member = null;
const ask = async (path, data) => { const r = await fetch(`${SITE}/score/${name}${path}`, { credentials: 'include', headers: { Accept: 'application/json' }, ...(data ? { method: 'POST', body: new URLSearchParams(data) } : {}) }); if (!r.ok) throw Object.assign(new Error(), { status: r.status, say: (await r.json().catch(() => ({}))).message }); return r.json(); };
const id = () => { let v = me.get('player'); if (!v) me.set('player', v = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('')); return v; };
export const board = {
  on: !!name,
  async start() { ticket = null; if (name) try { ticket = (await ask('/start', { player: id() })).ticket; } catch { /* offline: play without the table */ } },
  async top() { const d = await ask('?player=' + id()); member = d.member; return d; },
  async send(score) { const t = ticket; if (!t) throw new Error(); try { const d = await ask('', { ticket: t, player: id(), name: me.get('name') || '', score: Math.round(score) }); if (ticket === t) ticket = null; return d; } catch (e) { if (e.status !== 422 && ticket === t) ticket = null; throw e; } }, // after a refused name the ticket is still good
};
const row = (r, unit) => { const li = document.createElement('li'); if (r.me) li.className = 'me'; for (const [k, t] of [['i', r.rank], ['b', r.name], ['span', dots(r.score) + unit]]) { const e = document.createElement(k); e.textContent = t; li.append(e); } return li; };
export async function showTable(box, o = {}) { // the ten best of today, and your own line below them
  box.replaceChildren(); const say = t => { const p = document.createElement('p'); p.className = 'note'; p.textContent = t; box.append(p); }; if (!name) return say('Papan skor hanya ada di deflave.com');
  say('Sebentar…'); try { const d = o.data || await board.top(); box.replaceChildren(); if (!d.rows.length) return say('Belum ada skor hari ini. Jadilah yang pertama!'); const l = document.createElement('ol'); l.className = 'rank'; d.rows.forEach(r => l.append(row(r, o.unit || ''))); if (d.me && !d.rows.some(r => r.me)) l.append(row({ ...d.me, me: true }, o.unit || '')); box.append(l); say(d.total === 1 ? '1 pemain hari ini' : `${dots(d.total)} pemain hari ini`); }
  catch { box.replaceChildren(); say('Papan skor belum bisa dibuka. Cek internetmu, lalu coba lagi.'); }
}
/** The result screen: sends the score, asking a guest for a name the first time. */
export async function sendScore(score, box, o = {}) {
  box.replaceChildren(); if (!name || score <= 0) return;
  const p = document.createElement('p'); p.className = 'note'; const push = async () => {
    p.textContent = 'Mengirim skor…'; box.replaceChildren(p);
    try { const d = await board.send(score); showTable(box, { ...o, data: d }); o.done?.(d); } catch (e) { p.textContent = e.say || 'Skor tidak terkirim. Cek internetmu, lalu main lagi.'; if (e.status === 422) { me.set('name', ''); setTimeout(form, 1800); } o.failed?.(p.textContent); }
  };
  function form() {
    const f = document.createElement('form'); f.className = 'who'; f.innerHTML = '<label>Nama untuk papan skor<input maxlength="12" minlength="2" required autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="send"></label><button class="small">Kirim skor</button>'; box.replaceChildren(f);
    f.onsubmit = e => { e.preventDefault(); me.set('name', f.querySelector('input').value.trim()); push(); }; f.addEventListener('keydown', e => e.stopPropagation());
  }
  if (member === null) await board.top().catch(() => {}); member || me.get('name') ? push() : (form(), o.ask?.());
}

/* ---------- matches: the same points in badminton, padel and tennis ---------- */
/** share and lost: how far each side got, from 0 to 1. foe: how strong the opponent is, 0 to 1. level: 0 Santai, 1 Sedang, 2 Jago. */
export function matchPoints({ win, share, lost, rally, tricks, foe, level }) {
  const in01 = v => Math.min(1, Math.max(0, v || 0)), base = win ? 1000 + 500 * (1 - in01(lost)) : 500 * in01(share);
  return Math.round((base + Math.min(30, rally || 0) * 15 + Math.min(5, tricks || 0) * 60) * (1 + .8 * in01(foe)) * (1 + .35 * Math.min(2.4, Math.max(0, level || 0))));
}
/** A button on the result screen that says how you did, and a sheet with the table behind it. */
export function matchBoard(where) {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }, strip = el('button', 'sc-strip'), big = el('b'), sub = el('span'), sheet = el('div', 'sc-sheet'), box = el('div', 'sc-box'), day = el('p'), back = el('button', 'main', 'Kembali'); let last;
  strip.type = back.type = 'button'; strip.append(big, sub); strip.hidden = sheet.hidden = true; where.prepend(strip); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Papan skor');
  sheet.append(el('h2', '', 'Papan skor'), day, box, el('p', 'sc-how', 'Menang, selisih angka, reli panjang, dan jurus menambah skor. Lawan dan level yang lebih sulit melipatgandakannya. Yang dihitung skor terbaikmu hari ini.'), back); document.body.append(sheet);
  const open = () => { last = document.activeElement; day.textContent = prettyDay(); sheet.hidden = false; (box.querySelector('input') || back).focus(); }, close = () => { sheet.hidden = true; last?.focus?.(); };
  back.onclick = close; strip.onclick = open; for (const t of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'pointermove']) sheet.addEventListener(t, e => { e.stopPropagation(); if (t === 'keydown' && e.key === 'Escape') close(); });
  return {
    start() { strip.hidden = true; board.start(); },
    hide() { strip.hidden = true; },
    show() { showTable(box); open(); },
    finish(score) {
      strip.hidden = !name; if (!name) return; big.textContent = `Skormu ${dots(score)}`; sub.textContent = 'Mengirim skor…';
      sendScore(score, box, { ask: () => { sub.textContent = 'Masuk papan skor'; }, failed: t => { sub.textContent = t; }, done: d => { sub.textContent = d.me.score > score ? `Terbaikmu hari ini ${dots(d.me.score)}, peringkat ${d.me.rank}` : `Peringkat ${d.me.rank} dari ${dots(d.total)} hari ini`; if (!sheet.hidden) back.focus(); } });
    },
  };
}
