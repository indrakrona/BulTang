// All sounds are made in the browser, so there are no audio files.
let ctx, out, band, muted = false, hush = false;
export function wake() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (!out) { out = ctx.createGain(); out.gain.value = muted ? 0 : .5; const lim = ctx.createDynamicsCompressor(); out.connect(lim).connect(ctx.destination); band = ctx.createGain(); band.gain.value = hush ? 0 : LOUD; band.connect(lim); crickets(); } if (ctx.state === 'suspended') ctx.resume().catch(() => {}); } catch { /* silent device */ } }
export function mute(v) { muted = v; if (out) out.gain.value = v ? 0 : .5; }
export function rest(v) { if (ctx) (v ? ctx.suspend() : ctx.resume()).catch(() => {}); }
function tone(f, len, o = {}) {
  if (!ctx) return; const t = ctx.currentTime + (o.at || 0), s = ctx.createOscillator(), g = ctx.createGain();
  s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.v || .3, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(g).connect(out); s.start(t); s.stop(t + len + .02);
}
let noiseBuf;
function noise(len, f, v, o = {}) {
  if (!ctx) return; if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + (o.at || 0), s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + len); b.Q.value = o.q || 1.2;
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.rise || .004)); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + len + .02);
}
function crickets() { const g = () => { if (ctx.state === 'running') for (let i = 0; i < 3; i++) tone(4300 + Math.random() * 200, .05, { v: .008, at: i * .075, type: 'triangle' }); setTimeout(g, 900 + Math.random() * 1600); }; g(); }
export const play = {
  hit() { noise(.07, 1900, .7); tone(520, .06, { v: .25, to: 260, type: 'triangle' }); },
  smash() { noise(.16, 1200, 1.1); tone(300, .16, { v: .6, to: 90, type: 'triangle' }); noise(.3, 2600, .18, { to: 500 }); },
  whiff() { noise(.18, 700, .22, { to: 1800, rise: .06 }); },
  floor() { tone(170, .09, { v: .3, to: 90 }); noise(.05, 500, .2); },
  tap() { tone(410, .05, { v: .22, type: 'triangle' }); tone(820, .025, { v: .1, type: 'square' }); },
  bell() { for (const a of [0, .16, .5, .66]) { tone(2350, .3, { v: .16, at: a }); tone(3170, .24, { v: .09, at: a }); } },
  giggle() { for (let i = 0; i < 6; i++) tone(760 + (i % 2) * 130 + i * 22, .085, { v: .17, at: i * .115, to: 1000 + i * 25, type: 'triangle' }); },
  sayur() { for (const a of [0, .13, .26]) tone(880, .06, { v: .22, at: a, to: 640, type: 'triangle' }); for (const [f, to, len, at] of [[290, 390, .24, .5], [390, 370, .42, .74], [290, 440, .24, 1.3], [440, 330, .75, 1.54]]) for (const [m, v] of [[1, .1], [2, .06], [3, .025]]) tone(f * m, len, { v, at, to: to * m, type: 'triangle' }); }, // knocks on the cart, then "yuuur, sayuuur"
  plop() { tone(420, .12, { v: .3, to: 150 }); noise(.16, 2600, .16, { at: .03, to: 900 }); },
  boing() { tone(260, .28, { v: .3, to: 620 }); },
  win() { [523, 659, 784].forEach((f, i) => tone(f, .16, { v: .2, at: i * .08, type: 'triangle' })); crowd(.5); },
  lose() { [392, 330].forEach((f, i) => tone(f, .2, { v: .17, at: i * .13, type: 'triangle' })); },
  charge() { tone(180, .85, { v: .2, to: 900, type: 'sawtooth' }); noise(.85, 500, .25, { to: 4000, rise: .5 }); },
  boom() { noise(.6, 260, 1.3, { to: 70, q: .7 }); tone(130, .5, { v: .8, to: 38 }); noise(.35, 3000, .3, { to: 600 }); play.smash(); },
  tick(i) { tone(900 + i * 160, .09, { v: .22, type: 'triangle' }); },
  ting() { [1568, 2093, 2637].forEach((f, i) => tone(f, .7, { v: .13, at: i * .07 })); },
  fall() { tone(1500, 1, { v: .13, to: 260 }); },
  ooh() { crowd(.9); for (let i = 0; i < 5; i++) tone(300 + i * 47, .7, { v: .035, to: 420 + i * 50, type: 'sawtooth' }); },
  clap() { for (let i = 0; i < 26; i++) noise(.03, 1100 + Math.random() * 1100, .13, { at: Math.random() * 1.5, q: 2 }); },
  champ() { [523, 523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, i === 6 ? .6 : .15, { v: .22, at: i * .14, type: 'triangle' })); crowd(1.8); },
};
function crowd(len) { noise(len, 1000, .16, { rise: .12, q: .6 }); noise(len * .8, 1700, .09, { rise: .16, q: .8 }); }

/* ---------- music: three original tunes, 16 bars each, played live by the phone ---------- */
const LOUD = .34, CHORD = { Am: [45, 57, 60, 64], F: [41, 57, 60, 65], C: [48, 55, 60, 64], G: [43, 55, 59, 62], Dm: [50, 57, 62, 65], E: [40, 56, 59, 64], Em: [40, 55, 59, 64], D: [50, 57, 62, 66], A: [45, 57, 61, 64], C7: [48, 58, 60, 64] };
const NOTE = { g: 67, a: 69, b: 71, c: 72, d: 74, e: 76, f: 77, F: 78, G: 79, A: 81, B: 83, C: 84 }, hz = m => 440 * Math.pow(2, (m - 69) / 12);
// tune: one string per bar, 16 steps. Letters are notes, '.' rests, '-' holds. beat: D bass drum, t and T slaps, k rim, s snare
export const SONGS = {
  koplo: { name: 'Koplo Gang', line: 'Goyang, kendangnya ramai', bpm: 126, swing: .08, lead: 'suling', back: 'chop', bass: 'jump', beat: ['D..tk.t.D.tTk.tt', 'D..tk.tkD.tTk.TT'], light: 'D...t...D..tt...',
    chords: ['Am', 'Am', 'F', 'G', 'Am', 'Am', 'F', 'E', 'Dm', 'G', 'C', 'Am', 'Dm', 'G', 'E', 'Am'],
    tune: ['e.e.G.e.d.c.a---', 'c.d.e...e.d.c.d.', 'c.c.d.c.a...c.a.', 'b.b.d.b.d---g---', 'e.e.G.e.A...G.e.', 'e.d.c...d.c.a---', 'f.f.e.d.c...d.c.', 'b.c.b.a.b-------', 'd.f.A.f.d...f.A.', 'G.G.f.d.b---d.b.', 'e.G.e.c.G...e.c.', 'e.d.c.d.e---a---', 'f.f.A.f.d.e.f.A.', 'G.A.G.f.d---G---', 'e.f.e.d.b.c.d.e.', 'a---c.b.a-------'] },
  ronda: { name: 'Ronda Malam', line: 'Santai, rasa keroncong', bpm: 88, swing: .16, lead: 'biola', back: 'cuk', bass: 'walk', beat: ['D.....t...D...t.', 'D.....t...D.t.t.'], light: '........D.......',
    chords: ['C', 'Am', 'F', 'G', 'C', 'Am', 'Dm', 'G', 'F', 'G', 'Em', 'Am', 'Dm', 'G', 'C', 'G'],
    tune: ['e-------G---e---', 'c-----d-e-------', 'f---e---d---c---', 'd-----------b---', 'e---G---A---G---', 'e-----d-c---a---', 'd---e---f---A---', 'G---------------', 'A-----G-f---e---', 'd---f---G-------', 'G-----f-e---d---', 'c---e---a-------', 'd---f---e---d---', 'b---c---d---f---', 'e---d---c-------', '............G---'] },
  semangat: { name: 'Semangat 17', line: 'Ngebut, gitar dan drum', bpm: 158, swing: 0, lead: 'gitar', back: 'power', bass: 'drive', beat: ['D.D.s..DD.D.s...', 'D.D.s..DD.D.s.ss'], light: 'D...s...D...s...',
    chords: ['G', 'G', 'C', 'D', 'G', 'Em', 'C', 'D', 'Em', 'C', 'G', 'D', 'C', 'D', 'G', 'G'],
    tune: ['d.d.G-..G.B.A.G.', 'd---..d.e.F.G---', 'e.e.G...A.G.e.G.', 'F---A---d---....', 'd.d.G-..G.B.A.G.', 'B---A.G.e-------', 'C.B.A.G.A.G.e.G.', 'A-----------....', 'G.G.B.G.e---G---', 'e.G.A.G.C---B---', 'B.B.A.G.d---G---', 'F.G.A.F.d-------', 'e.F.G.A.G.F.e---', 'F.G.A.B.A---F---', 'G---B---d---G---', 'G-------........'] },
};
let song = SONGS.koplo, on = null, step = 0, due = 0, fast = 1, full = false;
const kill = (g, s, t, len) => { s.start(t); s.stop(t + len + .03); };
function note(m, t, len, v, type, o = {}) {
  const s = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter(), f = hz(m); s.type = type; l.type = 'lowpass'; l.frequency.setValueAtTime(o.cut || 2400, t); if (o.pluck) l.frequency.exponentialRampToValueAtTime(500, t + len);
  if (o.slide) { s.frequency.setValueAtTime(f * .944, t); s.frequency.exponentialRampToValueAtTime(f, t + .05); } else s.frequency.setValueAtTime(o.from || f, t);
  if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + len * .7); if (o.off) s.detune.value = o.off;
  if (o.wob && len > .22) { const w = ctx.createOscillator(), d = ctx.createGain(); w.frequency.value = 5.8; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(f * .012, t + .22); w.connect(d).connect(s.frequency); w.start(t); w.stop(t + len + .05); }
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.rise || .008)); if (o.pluck) g.gain.exponentialRampToValueAtTime(.0001, t + len); else { g.gain.setValueAtTime(v * .8, t + Math.max(len * .6, (o.rise || .008) + .001)); g.gain.exponentialRampToValueAtTime(.0001, t + len); }
  s.connect(l).connect(g).connect(band); kill(g, s, t, len);
}
function shaker(t, v, f = 7000, len = .04) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(band); s.start(t, Math.random() * .8, len + .02); }
const drum = {
  D: t => note(40, t, .26, .75, 'sine', { from: 165, to: 62 }), k: t => note(60, t, .11, .36, 'sine', { from: 230, to: 340 }),
  t: t => { note(67, t, .07, .3, 'triangle', { from: 520, to: 330 }); shaker(t, .16, 2300, .03); }, T: t => { note(67, t, .09, .42, 'triangle', { from: 640, to: 360 }); shaker(t, .3, 1900, .05); },
  s: t => { note(57, t, .1, .3, 'triangle', { from: 260, to: 150 }); shaker(t, .55, 1800, .13); },
};
const LEAD = {
  suling: (n, t, len) => { note(n, t, len, .26, 'square', { cut: 1900, slide: len > .3, wob: true, rise: .02 }); note(n + 12, t, len * .95, .07, 'sine', { slide: true, wob: true, rise: .03 }); },
  biola: (n, t, len) => { note(n, t, len, .21, 'sawtooth', { cut: 2300, wob: true, rise: .07 }); note(n, t, len, .15, 'triangle', { wob: true, rise: .09, off: 6 }); },
  gitar: (n, t, len) => { note(n - 12, t, len, .15, 'sawtooth', { cut: 2700, off: -7 }); note(n - 12, t, len, .15, 'sawtooth', { cut: 2700, off: 7 }); note(n, t, len, .09, 'square', { cut: 2200 }); },
};
function sixteenth(i, t, len) {
  const G = song, b = (i >> 4) % 16, s = i % 16, c = CHORD[G.chords[b]]; drum[(full ? G.beat[b % 4 === 3 ? 1 : 0] : G.light)[s]]?.(t);
  if (G.back !== 'cuk' && s % 2 === 0) shaker(t, s % 4 === 2 ? .15 : .06);
  if (G.bass === 'jump' && (s % 4 === 0 || (full && (s === 6 || s === 14)))) note(c[0] + (s === 6 || s === 14 ? 12 : s === 8 ? 7 : 0), t, len * 2.4, .5, 'triangle', { cut: 700 });
  if (G.bass === 'walk' && s % 4 === 0) note(c[0] + [0, 7, 12, 7][s / 4], t, len * 3.4, .5, 'triangle', { cut: 600, pluck: true });
  if (G.bass === 'drive' && s % 2 === 0) note(c[0], t, len * 1.7, .34, 'sawtooth', { cut: 520 });
  if (G.back === 'chop' && s % 4 === 2) for (const n of c.slice(1)) note(n, t, len * 1.3, .085, 'square', { cut: 1500 });
  if (G.back === 'cuk') { if (s % 2 === 0) note(c[1 + [0, 1, 2, 1, 2, 1, 0, 1][s / 2]] + 12, t, .3, .15, 'triangle', { cut: 3400, pluck: true }); if (full && s % 4 === 2) for (const n of c.slice(1)) note(n + 12, t, .14, .07, 'sawtooth', { cut: 2600, pluck: true }); if (s === 0 && b % 2 === 0) note(c[0] + 24, t, 1.6, .06, 'sine', { pluck: true }); }
  if (G.back === 'power' && (s === 0 || s === 6 || (full && s === 10))) for (const n of [c[0] + 12, c[0] + 19]) note(n, t, len * 3, .1, 'sawtooth', { cut: 1500 });
  const row = G.tune[b], n = NOTE[row[s]]; if (n) { let h = 1; while (row[s + h] === '-' || (h < 2 && row[s + h] === '.')) h++; LEAD[G.lead](n, t, len * h * .96); }
}
export const music = {
  // busy: the full band during a match, a lighter one on the menus. hurry: faster at match point
  play(busy, hurry = 1) { full = busy; fast = hurry; if (on || !ctx) return; if (!noiseBuf) noise(.01, 1000, .0002); due = ctx.currentTime + .1; on = setInterval(() => { if (ctx.state !== 'running') return; if (due < ctx.currentTime - .3) due = ctx.currentTime + .05; while (due < ctx.currentTime + .28) { const l = 15 / (song.bpm * fast); sixteenth(step, due + (step % 2 ? l * song.swing : 0), l); step++; due += l; } }, 70); },
  pick(k) { const s = SONGS[k]; hush = !s; if (s && s !== song) { song = s; step = 0; } if (band) { band.gain.cancelScheduledValues(ctx.currentTime); band.gain.setTargetAtTime(hush ? 0 : LOUD, ctx.currentTime, .03); } },
  duck(sec) { if (!band || hush) return; const t = ctx.currentTime; band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(LOUD * .25, t, .05); band.gain.setTargetAtTime(LOUD, t + sec, .15); },
};
