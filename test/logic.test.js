import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { FOES, LEVEL, TOUR, fly, mirror, newWind, playerShot, rebuild, trickShot, tune } from '../public/logic.js';

test('a shot sent to a friend lands in the same place on both phones', () => {
  for (let i = 0; i < 400; i++) {
    const p = { x: Math.random() * 4 - 2, y: .5 + Math.random() * 1.7, z: 1 + Math.random() * 4 }, f = i % 4 ? playerShot(['lob', 'drop', 'smash'][i % 3], Math.random() * 2 - 1, 'good', p, newWind()) : trickShot(['smash', 'net', 'moon'][i / 4 % 3], p, Math.random() * 2 - 1, Math.random(), 34);
    const r = mirror(rebuild(JSON.parse(JSON.stringify(f.args)))); assert.ok(Math.abs(r.land.x + f.land.x) + Math.abs(r.land.z + f.land.z) < 1e-6); assert.equal(r.out, f.out);
  }
});
test('nonsense from another phone cannot break the game', () => { for (const a of [null, {}, { type: 'x', from: { x: 'a' }, to: null }, { trick: 'moon', p: { x: 1e9 } }, { type: 'smash', from: { x: 0, y: 99, z: -5 }, to: { x: NaN, z: 9 }, opt: { v: 1e9 } }]) { const f = rebuild(a); assert.ok(Number.isFinite(f.dur) && f.dur > 0 && Number.isFinite(f.land.x)); } });
test('lobs clear the net and every opponent has a level', () => { for (const y of [.4, 1, 2]) assert.equal(fly({ x: 0, y, z: 4 }, { x: 1, z: -4.5 }, 'lob').net, null); for (const l in LEVEL) for (const k in FOES) assert.ok(tune(l, k).speed > 2); });
test('the competition climbs: known opponents and places, rising strength, a trophy at the end of each level', async () => {
  const src = readFileSync(new URL('../public/places.js', import.meta.url), 'utf8'), names = TOUR.map(t => t.name); assert.deepEqual(names, ['RT', 'RW', 'Kelurahan', 'Kecamatan', 'Kabupaten/Kota', 'Provinsi', 'Nasional', 'Internasional']);
  let last = -1; for (const t of TOUR) { assert.equal(t.rounds.at(-1)[1], 'Final'); for (const [k, , prize, to, place, s] of t.rounds) { assert.ok(FOES[k] && prize && to >= 5 && s > last, `${t.name} ${k}`); assert.match(src, new RegExp(`\\b${place}: \\{ name`)); last = s; } }
  for (const k in FOES) { assert.ok(existsSync(new URL(`../public/foe-${k}.webp`, import.meta.url)), k); assert.ok(FOES[k].short.length <= 12); }
});
test('no comment in the middle of a line switches off the code after it', () => { // it once left matches on the home page camera
  for (const f of ['game', 'kit', 'rig', 'crowd', 'places', 'foes', 'online', 'sound', 'stats', 'content']) for (const l of readFileSync(new URL(`../public/${f}.js`, import.meta.url), 'utf8').split('\n')) { const m = /(?<![:'"`\\])\/\/ (.*)$/.exec(l); if (m) assert.doesNotMatch(m[1], /;\s*$|\bsize\(\);|\) \{/, `${f}.js: ${l.trim().slice(-120)}`); }
});
