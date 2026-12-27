// Game rules without graphics: shuttle flight, where players meet it, and what Pak RT decides.
// Player side is z > 0, Pak RT is z < 0, the net stands at z = 0. Units are metres, seconds.
export const COURT = { x: 2.49, z: 5.29, net: 1.44 };
const G = 9.8, VT = 6.8, K = G / (VT * VT), DT = 1 / 120;
export const WIND_PUSH = 0.34;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rad = d => d * Math.PI / 180;

// Flight in the vertical plane, slowed by air like a real shuttle: quick off the racket, then a steep fall.
function arc(y0, deg, v) {
  let d = 0, y = y0, vx = v * Math.cos(rad(deg)), vy = v * Math.sin(rad(deg));
  const D = [0], Y = [y0];
  for (let i = 0; i < 480 && y > 0.04; i++) {
    const s = Math.hypot(vx, vy);
    vx -= K * s * vx * DT; vy -= (G + K * s * vy) * DT;
    d += vx * DT; y += vy * DT; D.push(d); Y.push(y);
  }
  return { D, Y, range: d };
}
function byRange(y0, deg, dist) {
  let a = 1, b = 90, r;
  for (let i = 0; i < 22; i++) { const m = (a + b) / 2; r = arc(y0, deg, m); r.range < dist ? a = m : b = m; }
  return r;
}
const heightAt = (r, d) => { const i = r.D.findIndex(x => x >= d); return i < 0 ? 0 : r.Y[i]; };

// type: lob, clear, drop, smash, drive. Returns a flight that ends on the floor or in the net.
export function fly(from, to, type, wind = 0, opt = {}) {
  const dir = Math.sign(to.z - from.z) || 1;
  let tz = to.z, r, toNet, dist;
  const setup = () => { dist = Math.hypot(to.x - from.x, tz - from.z); toNet = Math.abs(from.z) / Math.abs(tz - from.z) * dist; };
  setup();
  const need = opt.intoNet ? -9 : COURT.net + (type === 'smash' ? 0.07 : 0.2);
  const args = { from: { ...from }, to: { ...to }, type, wind, opt: { ...opt } };
  if (type === 'smash') {
    let ok = false;
    for (let v = opt.v || 27; v > 9 && !ok; v -= 3) for (tz = to.z; Math.abs(tz) <= 5.05; tz += dir * 0.2) {
      setup();
      let a = -55, b = 25;
      for (let i = 0; i < 16; i++) { const m = (a + b) / 2; r = arc(from.y, m, v); r.range < dist ? a = m : b = m; }
      if (Math.abs(r.range - dist) < 0.3 && heightAt(r, toNet) >= need) { ok = true; break; }
    }
    if (!ok) return Object.assign(fly(from, to, 'drive', wind, opt), { args });
  } else {
    let deg = { lob: 46, clear: 34, drop: 12, drive: 10 }[type];
    do { r = byRange(from.y, deg, dist); deg += 4; } while (deg < 82 && heightAt(r, toNet) < need);
  }
  if (opt.intoNet) { // clip the tape on purpose
    r = byRange(from.y, 4, dist);
    let deg = 4; while (heightAt(r, toNet) > COURT.net - 0.12 && deg > -40) { deg -= 3; r = byRange(from.y, deg, dist); }
  }
  const ux = (to.x - from.x) / dist, uz = (tz - from.z) / dist;
  const f = { type, from: { ...from }, wind, by: dir < 0 ? 0 : 1, dur: (r.D.length - 1) * DT, net: null };
  f.at = t => {
    const q = clamp(t, 0, f.dur) / DT, i = Math.min(Math.floor(q), r.D.length - 2), k = q - i;
    const d = r.D[i] + (r.D[i + 1] - r.D[i]) * k, s = clamp(t, 0, f.dur);
    return { x: from.x + ux * d + wind * WIND_PUSH * s * s, y: Math.max(0.04, r.Y[i] + (r.Y[i + 1] - r.Y[i]) * k), z: from.z + uz * d };
  };
  for (let t = 0; t < f.dur; t += DT) {
    const a = f.at(t), b = f.at(t + DT);
    if (a.z * b.z <= 0 && a.z !== b.z) { if (b.y < COURT.net - 0.02 && Math.abs(b.x) < 2.75) f.net = t; break; }
  }
  f.args = args; f.land = f.at(f.dur);
  f.out = Math.abs(f.land.x) > COURT.x + 0.04 || Math.abs(f.land.z) > COURT.z + 0.04;
  return f;
}

// First moment a player on `side` (+1 or -1) can meet the shuttle. offset: where the body stands from the racket.
export function meet(f, side, pos, speed, react, high, offset) {
  if (f.net !== null) return null;
  let last = null;
  for (let t = Math.max(react, 0.05); t < f.dur; t += 1 / 60) {
    const p = f.at(t), z = p.z * side;
    if (z < 0.5 || p.y > high || f.at(t + 0.03).y > p.y || p.y < 0.22) continue;
    const bx = clamp(p.x - offset.x * side, -2.6, 2.6), bz = clamp(z + offset.z, 0.8, 5.4) * side;
    const need = Math.hypot(bx - pos.x, bz - pos.z) / speed;
    const c = { t, p, body: { x: bx, z: bz }, spare: t - react - need };
    if (c.spare >= 0) return c;
    if (!last || c.spare > last.spare) last = c;
  }
  return last && { ...last, late: true };
}

// The player's shot. side: -1 left to 1 right. quality: 'perfect' | 'good' | 'weak'
export function playerShot(kind, side, quality, p, wind, rnd = Math.random) {
  const err = { perfect: 0.1, good: 0.3, weak: 0.75 }[quality], j = () => (rnd() + rnd() - 1) * err;
  let type = kind, z = { lob: -4.55, drop: -1.35, smash: -3.7 }[kind];
  if (kind === 'smash' && p.y < 1.55) { type = 'drive'; z = -4.2; }
  if (quality === 'weak' && kind !== 'drop') z *= 0.8;
  const to = { x: clamp(side * 2.05 - wind * 0.25, -2.4, 2.4) + j(), z: z + j() * 0.8 };
  const v = quality === 'perfect' ? 30 : quality === 'good' ? 25 : 19;
  return fly(p, to, type, wind, { v });
}

// Three levels. win: how early or late a hit may be. save: chance Pak RT returns a trick shot.
export const LEVEL = {
  santai: { speed: 3.6, react: 0.3, high: 2.1, miss: 0.07, late: 0.12, smash: 0.06, slip: 1.5, v: 17, save: 0.04, trick: 0, win: { perfect: 0.17, good: 0.4 } },
  sedang: { speed: 4.3, react: 0.2, high: 2.1, miss: 0.005, late: 0.28, smash: 0.15, slip: 1, v: 20, save: 0.14, trick: 0.16, win: { perfect: 0.13, good: 0.31 } },
  jago: { speed: 5.1, react: 0.13, high: 2.2, miss: 0, late: 0.5, smash: 0.3, slip: 0.4, v: 24, save: 0.3, trick: 0.3, win: { perfect: 0.1, good: 0.24 } },
};
// The neighbours. Each bends the chosen level their own way. moves: the special shots they know.
export const FOES = {
  satpam: { name: 'Bang Satpam', short: 'Satpam', line: 'Smash keras, lari pelan', stars: 1, bg: '#22597F', moves: { smash: 'Smash pentungan!' }, mod: { speed: .87, miss: .02, smash: .2, drop: -.12, v: 3, trick: 0 } },
  komar: { name: 'Pak Komar', short: 'Pak Komar', line: 'Tukang parkir. Terus, terus, op!', stars: 1, bg: '#8A4A1C', moves: { moon: 'Lob mundur dikit!' }, mod: { speed: .9, miss: .015, smash: -.03, drop: 0, v: 0, trick: .02 } },
  jamu: { name: 'Mbak Jamu', short: 'Mbak Jamu', line: 'Drop shot licik', stars: 2, bg: '#1B6A72', moves: { net: 'Drop jamu pahit!' }, mod: { speed: .95, miss: .01, smash: -.05, drop: .26, v: -1, trick: .05 } },
  susi: { name: 'Mba Susi', short: 'Mba Susi', line: 'Kasir. Balikannya cepat dan rapi', stars: 2, bg: '#0F5F66', moves: { net: 'Drop kembalian!' }, mod: { speed: 1.03, miss: 0, smash: -.05, drop: .08, v: -1, trick: .02 } },
  taufik: { name: 'Om Taufik', short: 'Om Taufik', line: 'Tukang bakso, smash urat', stars: 2, bg: '#1F6B3F', moves: { smash: 'Smash bakso urat!' }, mod: { speed: .93, miss: .005, smash: .16, drop: -.06, v: 2, trick: .04 } },
  asep: { name: 'Kang Asep', short: 'Kang Asep', line: 'Juragan sayur, jago menipu', stars: 3, bg: '#6B5A1E', moves: { net: 'Drop kol gepeng!', moon: 'Lob terong!' }, mod: { speed: .99, miss: 0, smash: -.02, drop: .18, v: 0, trick: .05 } },
  rt: { name: 'Pak RT', short: 'Pak RT', line: 'Lob tinggi, sabar', stars: 3, bg: '#A83B22', moves: { smash: 'Smash sarung!' }, mod: { speed: 1, miss: 0, smash: 0, drop: 0, v: 0, trick: 0 } },
  siti: { name: 'Neng Siti', short: 'Neng Siti', line: 'Kecil, lincah, susah capek', stars: 3, bg: '#56409A', moves: { moon: 'Lob bintang jatuh!' }, mod: { speed: 1.1, miss: 0, smash: -.04, drop: .05, v: -1, trick: .03 } },
  jago: { name: 'Bang Jago', short: 'Bang Jago', line: 'Smash terus, nggak mau kalah', stars: 3, bg: '#8F2230', moves: { smash: 'Smash jagoan!' }, mod: { speed: .98, miss: .005, smash: .26, drop: -.14, v: 4, trick: .08 } },
  made: { name: 'Bli Made', short: 'Bli Made', line: 'Tenang, koknya selalu di garis', stars: 4, bg: '#7A1F33', moves: { net: 'Drop ombak!', smash: 'Smash matahari!' }, mod: { speed: 1.04, miss: -.01, smash: .05, drop: .08, v: 1, trick: .05 } },
  ningsih: { name: 'Bu Ningsih', short: 'Bu Ningsih', line: 'Belum pernah kalah', stars: 4, bg: '#1F6B50', boss: 1, moves: { smash: 'Smash daster!', moon: 'Lob arisan!', net: 'Drop kerupuk!' }, mod: { speed: 1.09, miss: -.02, smash: .06, drop: .04, v: 1, trick: .1 } },
  rina: { name: 'Uni Rina', short: 'Uni Rina', line: 'Juara provinsi, pukulan pedas', stars: 4, bg: '#8A5A12', moves: { smash: 'Smash rendang!', moon: 'Lob gonjong!' }, mod: { speed: 1.06, miss: -.01, smash: .13, drop: 0, v: 2, trick: .06 } },
  bram: { name: 'Mas Bram', short: 'Mas Bram', line: 'Pulang merantau, main taktik', stars: 4, bg: '#1E4488', moves: { net: 'Drop koper!', smash: 'Smash jetlag!' }, mod: { speed: 1.05, miss: -.015, smash: .04, drop: .14, v: 1, trick: .06 } },
  laras: { name: 'Coach Laras', short: 'Coach Laras', line: 'Pelatih. Hafal semua kelemahanmu', stars: 5, bg: '#8E1D28', boss: 1, moves: { smash: 'Smash peluit!', net: 'Drop push-up!' }, mod: { speed: 1.09, miss: -.02, smash: .1, drop: .07, v: 2, trick: .08 } },
  darmo: { name: 'Eyang Darmo', short: 'Eyang Darmo', line: 'Guru dari semua juara', stars: 5, bg: '#4A3524', boss: 1, moves: { smash: 'Smash wejangan!', moon: 'Lob tirakat!', net: 'Drop semedi!' }, mod: { speed: 1.07, miss: -.03, smash: .07, drop: .12, v: 1, trick: .14 } },
};
// Strength is a number: 0 is Santai, 1 Sedang, 2 Jago. The competition climbs through the values in between and a little beyond.
const STEP = ['santai', 'sedang', 'jago'], mix = (a, b, k) => a + (b - a) * k;
function strength(s) {
  s = clamp(s, 0, 2.4); const i = Math.min(1, Math.floor(s)), a = LEVEL[STEP[i]], b = LEVEL[STEP[i + 1]], k = s - i, r = {}, q = Math.min(k, 1); // aim and timing windows stop at Jago
  for (const n in a) r[n] = n === 'win' ? { perfect: mix(a.win.perfect, b.win.perfect, q), good: mix(a.win.good, b.win.good, q) } : mix(a[n], b[n], n === 'speed' || n === 'save' || n === 'trick' ? k : q);
  return r;
}
export function tune(level, foe) {
  const s = typeof level === 'number' ? level : STEP.indexOf(level), L = strength(s), { mod: m, boss } = FOES[foe];
  return { ...L, speed: L.speed * m.speed, miss: L.miss + m.miss, smash: Math.max(.03, L.smash + m.smash), drop: .24 + m.drop, v: L.v + m.v, trick: s < .5 ? (boss ? .1 : 0) : L.trick + m.trick, save: L.save + (boss ? .08 : 0), tough: s >= 1.7 };
}
/* The road from the alley to the world. Each match: opponent, round, prize, points to win, place, strength. */
export const TOUR = [
  { name: 'RT', title: 'Piala 17-an RT', win: 'RT!', trophy: 'Piala bergilir RT', rounds: [['satpam', 'Babak pertama', 'Sekaleng kerupuk', 5, 'gang', 0], ['jamu', 'Perempat final', 'Panci serbaguna', 5, 'gang', .12], ['rt', 'Semifinal', 'Kipas angin', 7, 'gang', .24], ['ningsih', 'Final', 'Sepeda dan piala RT', 7, 'gang', .32]] },
  { name: 'RW', title: 'Piala Antar-RT', win: 'RW!', trophy: 'Piala RW', rounds: [['komar', 'Perempat final', 'Payung parkir', 5, 'minimarket', .5], ['siti', 'Semifinal', 'Termos', 5, 'gang', .58], ['jago', 'Final', 'Piala RW', 7, 'gang', .66]] },
  { name: 'Kelurahan', title: 'Piala Lurah', win: 'Kelurahan!', trophy: 'Piala Lurah', rounds: [['susi', 'Perempat final', 'Voucher belanja', 5, 'minimarket', .74], ['taufik', 'Semifinal', 'Bakso sebulan', 5, 'minimarket', .82], ['rt', 'Final', 'Piala Lurah', 7, 'gang', .9]] },
  { name: 'Kecamatan', title: 'Piala Camat', win: 'Kecamatan!', trophy: 'Piala Camat', rounds: [['jamu', 'Perempat final', 'Sekarung beras', 5, 'pasar', .98], ['asep', 'Semifinal', 'Sayur setahun', 7, 'pasar', 1.06], ['ningsih', 'Final', 'Piala Camat', 7, 'pasar', 1.12]] },
  { name: 'Kabupaten/Kota', title: 'Piala Wali Kota', win: 'Kota!', trophy: 'Piala Wali Kota', rounds: [['taufik', 'Perempat final', 'Raket baru', 7, 'pasar', 1.2], ['siti', 'Semifinal', 'Sepatu baru', 7, 'minimarket', 1.27], ['jago', 'Final', 'Piala Wali Kota', 7, 'senayan', 1.34]] },
  { name: 'Provinsi', title: 'Piala Gubernur', win: 'Provinsi!', trophy: 'Piala Gubernur', rounds: [['asep', 'Perempat final', 'Tiket kereta', 7, 'pasar', 1.42], ['made', 'Semifinal', 'Jersey provinsi', 7, 'senayan', 1.48], ['rina', 'Final', 'Piala Gubernur', 7, 'senayan', 1.55]] },
  { name: 'Nasional', title: 'Kejuaraan Nasional', win: 'Nasional!', trophy: 'Piala Nasional', rounds: [['rina', 'Perempat final', 'Kursi pelatnas', 7, 'senayan', 1.62], ['bram', 'Semifinal', 'Jersey merah putih', 7, 'senayan', 1.7], ['laras', 'Final', 'Piala Nasional', 7, 'senayan', 1.78]] },
  { name: 'Internasional', title: 'Piala Dunia Kampung', win: 'Dunia!', trophy: 'Piala Dunia', rounds: [['bram', 'Perempat final', 'Paspor penuh cap', 7, 'senayan', 1.86], ['laras', 'Semifinal', 'Medali perak', 7, 'senayan', 1.94], ['darmo', 'Final', 'Piala Dunia', 7, 'senayan', 2.02]] },
];
// Does the opponent get this one back?
export function rtMisses(L, f, m, quality, rally, lead, rnd = Math.random) {
  if (f.trick) return rnd() >= L.save;
  if (!m) return true;
  if (m.late) return m.spare < -0.18 || rnd() < 1 - L.late * 2.57;
  let c = Math.max(0, L.miss) + Math.min(0, L.miss) + Math.min(rally, 20) * 0.003 + clamp(0.15 - m.spare, 0, 0.15) * 0.5;
  if (f.type === 'smash') c += (quality === 'perfect' ? 0.17 : 0.05) * (L.tough ? 0.6 : 1);
  if (f.type === 'drop' && quality === 'perfect') c += 0.06;
  c += clamp(lead, -4, 4) * 0.02; // eases off a little when he is ahead
  return rnd() < c;
}
export function rtShot(L, p, player, wind, rally, calm, rnd = Math.random) {
  const r = rnd(), away = player.x > 0 ? -1 : 1, side = rnd() < 0.65 ? away : -away;
  let type = r < L.smash ? 'smash' : r < L.smash + L.drop ? 'drop' : r < L.smash + L.drop + 0.14 ? 'clear' : 'lob';
  if (type === 'smash' && (p.y < 1.8 || rally < 2)) type = 'lob';
  if (calm) type = 'lob';
  const z = { lob: 3.7 + rnd() * 1.1, clear: 3.4 + rnd(), drop: 1.3 + rnd() * 0.5, smash: 3.4 }[type];
  const x = side * (0.5 + rnd() * 1.5) - wind * 0.3, slip = rnd() / L.slip; let intoNet = false; const to = { x, z };
  if (!calm && slip < 0.012) to.z = type === 'drop' ? z : 5.75; else if (!calm && slip < 0.024) to.x = side * 3; else if (!calm && slip < 0.034) intoNet = true;
  return fly(p, to, type, wind, { v: L.v, intoNet });
}

// Trick shots. Each is a flight like the others, only sillier. p is where the shuttle is struck.
export function trickShot(kind, p, side, rv = Math.random(), v = 44) {
  const x = clamp(side * 1.9, -2.1, 2.1);
  const args = { trick: kind, p: { ...p }, side, rv };
  if (kind === 'smash') return Object.assign(fly(p, { x, z: -3.9 }, 'smash', 0, { v }), { trick: 'smash', args });
  const f = { args, type: kind, trick: kind, wind: 0, by: 0, net: null, out: false, from: { ...p } }, mix = (a, b, k) => a + (b - a) * k;
  if (kind === 'net') { // lands on the tape, dances along it, then tips over
    const x0 = clamp(p.x * 0.5, -1.4, 1.4), x1 = x0 > 0 ? x0 - 1.5 - rv * 0.8 : x0 + 1.5 + rv * 0.8, a = 0.5, b = 1.55, c = 0.42, top = COURT.net + 0.05;
    f.dur = a + b + c; f.dance = [a, a + b];
    f.at = t => {
      t = clamp(t, 0, f.dur);
      if (t < a) { const k = t / a; return { x: mix(p.x, x0, k), y: mix(p.y, top, k) + Math.sin(k * Math.PI) * 1.15, z: mix(p.z, 0, k) }; }
      if (t < a + b) { const k = (t - a) / b; return { x: mix(x0, x1, k), y: top + Math.abs(Math.sin(k * Math.PI * 4)) * 0.42 * (1 - k * 0.75), z: Math.sin(k * 25) * 0.05 }; }
      const k = (t - a - b) / c; return { x: x1, y: mix(top, 0.04, k * k), z: -0.42 * k };
    };
  } else { // up to the moon and straight back down
    const lx = x, lz = -3.9, a = 0.85, b = 0.75, c = 1.15; f.dur = a + b + c; f.away = [a, a + b];
    f.at = t => {
      t = clamp(t, 0, f.dur);
      if (t < a) { const k = Math.pow(t / a, 1.25); return { x: mix(p.x, 2.52, k), y: mix(p.y, 8.5, k), z: mix(p.z, -14, k) }; }
      if (t < a + b) return { x: 2.52, y: 30, z: -14 };
      const k = (t - a - b) / c; return { x: lx, y: mix(11, 0.04, k * (0.75 + 0.25 * k)), z: lz };
    };
  }
  f.land = f.at(f.dur); return f;
}
// The same flight seen from the other side of the net
export const turn = p => ({ x: -p.x, y: p.y, z: -p.z });
export const mirror = f => ({ ...f, by: 1 - f.by, wind: -f.wind, land: turn(f.land), at: t => turn(f.at(t)) });
// Rebuild a flight a friend sent. Numbers from another phone are checked before use.
const num = (v, a, b) => { v = Number(v); return Number.isFinite(v) ? clamp(v, a, b) : 0; }, spot = p => ({ x: num(p?.x, -4, 4), y: num(p?.y, 0.1, 4), z: num(p?.z, 0.05, 7) });
export function rebuild(a) {
  if (['smash', 'net', 'moon'].includes(a?.trick)) return trickShot(a.trick, spot(a.p), num(a.side, -1, 1), num(a.rv, 0, 1), 34);
  const type = ['lob', 'clear', 'drop', 'smash', 'drive'].includes(a?.type) ? a.type : 'lob';
  const f = fly(spot(a?.from), { x: num(a?.to?.x, -5, 5), z: num(a?.to?.z, -8, -0.3) }, type, num(a?.wind, -2, 2), { v: num(a?.opt?.v, 5, 45) || undefined });
  // anything a real phone could not have sent becomes an easy lob
  return f.dur > 0.05 && Number.isFinite(f.land.x + f.land.z) ? f : fly({ x: 0, y: 1.2, z: 4 }, { x: 0, z: -4 }, 'lob');
}
// Where the receiver (side -1 opponent, +1 player) has to meet a trick shot
export function trickMeet(f, side, offset) {
  for (let t = f.trick === 'net' ? f.dance[1] + 0.06 : f.trick === 'moon' ? f.away[1] : 0.05; t < f.dur; t += 1 / 60) {
    const p = f.at(t), high = f.trick === 'net' ? 1.15 : 2.1; if (p.z * side > 0.02 && p.y < high) return { t, p, body: { x: clamp(p.x - offset.x * side, -2.6, 2.6), z: Math.max(0.8, p.z * side + offset.z) * side }, spare: 1 };
  }
  return null;
}
export const newWind = (rnd = Math.random) => { const r = rnd(); const w = r < 0.25 ? 0 : (0.35 + rnd() * 0.75) * (rnd() < 0.5 ? -1 : 1); return Math.round(w * 100) / 100; };
