// What the CMS may change. The game, the admin page and the server all use this file, so they agree on what is valid.
import { FOES, TOUR } from './logic.js';
export const PLACE_KEYS = ['gang', 'minimarket', 'pasar', 'senayan'], SONG_KEYS = ['koplo', 'ronda', 'semangat'];
const PLACE_NAMES = { gang: 'Gang', minimarket: 'Minimarket', pasar: 'Pasar', senayan: 'Senayan' };
const text = (v, max, or) => typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) || or : or, bool = (v, or) => typeof v === 'boolean' ? v : or;
const file = (v, or) => typeof v === 'string' && /^(sponsor-(sign|band)\.webp|files\/[a-f0-9]{16}\.(png|webp|jpg))$/.test(v) ? v : v === null ? null : or;
const int = (v, a, b, or) => Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.max(a, Math.min(b, Math.round(Number(v)))) : or;

export const BASE = {
  notice: { on: false, text: '' }, tagline: 'Badminton di gang sendiri', points: 7, kids: true, online: true,
  places: Object.fromEntries(PLACE_KEYS.map(k => [k, { on: true, name: PLACE_NAMES[k] }])), songs: Object.fromEntries(SONG_KEYS.map(k => [k, true])),
  sponsor: { on: true, name: 'Indomaret', sign: 'sponsor-sign.webp', band: 'sponsor-band.webp' },
  foes: Object.fromEntries(Object.entries(FOES).map(([k, f]) => [k, { on: true, name: f.name, line: f.line, power: 0 }])),
  tour: TOUR.map(t => ({ title: t.title, trophy: t.trophy, rounds: t.rounds.map(([foe, , prize, to, place]) => ({ foe, prize, to, place })) })),
};
// Turns anything into complete, safe content. Missing or broken parts fall back to the built-in version.
export function tidy(c) {
  c = c && typeof c === 'object' ? c : {}; const B = BASE, own = (o, k) => o && Object.hasOwn(o, k) ? o[k] : undefined;
  return {
    notice: { on: bool(c.notice?.on, false), text: text(c.notice?.text, 90, '') }, tagline: text(c.tagline, 40, B.tagline), points: int(c.points, 3, 21, B.points), kids: bool(c.kids, true), online: bool(c.online, true),
    places: Object.fromEntries(PLACE_KEYS.map(k => { const p = own(c.places, k); return [k, { on: k === 'gang' || bool(p?.on, true), name: text(p?.name, 12, B.places[k].name) }]; })),
    songs: Object.fromEntries(SONG_KEYS.map(k => [k, bool(own(c.songs, k), true)])),
    sponsor: { on: bool(c.sponsor?.on, B.sponsor.on), name: text(c.sponsor?.name, 12, B.sponsor.name), sign: file(c.sponsor?.sign, B.sponsor.sign), band: file(c.sponsor?.band, B.sponsor.band) },
    foes: Object.fromEntries(Object.keys(FOES).map(k => { const f = own(c.foes, k), b = B.foes[k]; return [k, { on: k === 'rt' || bool(f?.on, true), name: text(f?.name, 14, b.name), line: text(f?.line, 48, b.line), power: int(f?.power, -2, 2, 0) }]; })),
    tour: B.tour.map((t, i) => { const q = Array.isArray(c.tour) ? c.tour[i] : null; return { title: text(q?.title, 26, t.title), trophy: text(q?.trophy, 26, t.trophy), rounds: t.rounds.map((r, j) => { const x = Array.isArray(q?.rounds) ? q.rounds[j] : null; return { foe: typeof x?.foe === 'string' && Object.hasOwn(FOES, x.foe) ? x.foe : r.foe, prize: text(x?.prize, 26, r.prize), to: int(x?.to, 3, 21, r.to), place: PLACE_KEYS.includes(x?.place) ? x.place : r.place }; }) }; }),
  };
}
// Writes the content into the game's own tables, before any screen is built.
export function apply(c, PLACES, SPONSOR) {
  for (const k in FOES) { const f = c.foes[k]; if (f.name !== FOES[k].name) FOES[k].short = f.name; FOES[k].name = f.name; FOES[k].line = f.line; FOES[k].hide = !f.on; FOES[k].mod.speed *= 1 + f.power * .04; FOES[k].mod.miss -= f.power * .012; }
  for (const k in PLACES) { PLACES[k].name = c.places[k].name; PLACES[k].hide = !c.places[k].on; }
  Object.assign(SPONSOR, c.sponsor.on ? { name: c.sponsor.name, sign: c.sponsor.sign, band: c.sponsor.band } : { name: PLACES.minimarket.name, sign: null, band: null });
  if (c.sponsor.on) PLACES.minimarket.name = c.sponsor.name; PLACES.minimarket.where = 'di depan ' + PLACES.minimarket.name; if (PLACES.gang) PLACES.gang.tag = c.tagline;
  c.tour.forEach((t, i) => { TOUR[i].title = t.title; TOUR[i].trophy = t.trophy; t.rounds.forEach((r, j) => { const o = TOUR[i].rounds[j]; o[0] = r.foe; o[2] = r.prize; o[3] = r.to; o[4] = c.places[r.place].on ? r.place : 'gang'; }); });
}
