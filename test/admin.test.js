import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from '../server/index.js';
import { openStore, dayOf } from '../server/store.js';
import { BASE, tidy } from '../public/content.js';
import { FOES, TOUR } from '../public/logic.js';

const logs = [], server = createServer({ data: mkdtempSync(join(tmpdir(), 'bt-')), log: t => logs.push(t) }); await new Promise(r => server.listen(0, r)); const host = `127.0.0.1:${server.address().port}`, U = `http://${host}`;
test.after(() => { server.closeAllConnections(); server.close(); setTimeout(() => process.exit(), 100); });
let cookie = ''; const api = (path, body, h = {}) => fetch(`${U}/admin/api/${path}`, body === undefined ? { headers: { cookie } } : { method: 'POST', headers: { cookie, origin: U, 'x-bultang': '1', ...h }, body: body instanceof Uint8Array ? body : JSON.stringify(body) }), hex = c => c.repeat(24);
const play = (v, s, e, h = {}) => fetch(U + '/e', { method: 'POST', headers: { origin: U, 'user-agent': 'Mozilla/5.0 (Android)', ...h }, body: JSON.stringify({ v, s, e }) }).then(r => r.status);

test('nobody gets in without the setup code, then only with the password', async () => {
  for (const p of ['stats', 'content', 'draft', 'daily.csv']) assert.equal((await api(p)).status, 401, p); for (const p of ['draft', 'publish', 'discard', 'restore', 'upload', 'password', 'logout']) assert.equal((await api(p, {})).status, 401, p);
  assert.equal((await api('setup', { code: 'AAAAA-BBBBB', password: 'long enough pw' })).status, 401); const code = /kode (\S+)/.exec(logs[0])[1];
  assert.equal((await api('setup', { code, password: 'short' })).status, 400); assert.equal((await api('setup', { code, password: 'test-only-pass' }, { origin: 'https://lain.com' })).status, 403); assert.equal((await api('setup', { code, password: 'test-only-pass' }, { 'x-bultang': '' })).status, 403);
  const r = await api('setup', { code, password: 'test-only-pass' }); assert.equal(r.status, 200); assert.match(r.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/); cookie = r.headers.get('set-cookie').split(';')[0]; assert.equal((await api('stats')).status, 200);
  assert.equal((await api('setup', { code, password: 'another-password' })).status, 409); assert.equal((await api('login', { password: 'wrong-password' })).status, 401); assert.equal((await api('login', { password: 'test-only-pass' })).status, 200);
});
test('counts plays once, and ignores robots, other sites and nonsense', async () => {
  const a = hex('a'), b = hex('b'), g = hex('1'), g2 = hex('2'), g3 = hex('3');
  assert.equal(await play(a, a, [{ t: 'open' }, { t: 'start', id: g, mode: 'quick', place: 'pasar', foe: 'jago', level: 'sedang', who: 'sari' }, { t: 'end', id: g, secs: 90, me: 7, opp: 3, result: 'win', rally: 9 }, { t: 'beat', secs: 120 }]), 204);
  await play(a, a, [{ t: 'start', id: g2, mode: 'net', place: 'gang' }]); await play(b, b, [{ t: 'start', id: g3, mode: 'net', place: 'gang', guest: true }]);
  await play(hex('c'), hex('c'), [{ t: 'open' }], { 'user-agent': 'Googlebot' }); await play(hex('d'), hex('d'), [{ t: 'open' }], { origin: 'https://lain.com' }); assert.equal(await play('x', a, []), 400); assert.equal(await play(a, a, 'x'), 400);
  await play(b, b, [{ t: 'end', id: g2, secs: 5, result: 'win' }]); // somebody else's match
  const r = await (await api('stats?days=1')).json(); assert.equal(r.now.visitors, 2); assert.equal(r.now.games, 2); assert.equal(r.now.finished, 1); assert.equal(r.now.matchSecs, 90); assert.equal(r.now.sessionSecs, 120); assert.equal(r.now.again, 1); assert.deepEqual(r.foes.map(f => [f.k, f.n, f.w]), [['jago', 1, 1]]);
});
test('works out who came back, by Jakarta days', () => {
  const s = openStore(''), D = 864e5, now = Date.UTC(2027, 0, 20, 5), id = i => i.toString(16).padStart(24, '0'); let n = 100; const visit = (v, daysAgo) => assert.ok(s.record({ v: id(v), s: id(n++), e: [{ t: 'open' }] }, now - daysAgo * D));
  visit(1, 10); visit(1, 9); visit(2, 10); visit(2, 5); visit(3, 10); visit(4, 0); visit(5, 1); visit(5, 0);
  const r = s.report(30, now); assert.equal(r.now.visitors, 5); assert.deepEqual(r.back1, { of: 4, n: 2 }); assert.deepEqual(r.back7, { of: 3, n: 2 }); assert.equal(r.returning, 3); assert.equal(r.daily.at(-1).people, 2); assert.equal(r.daily.at(-1).fresh, 1);
  assert.notEqual(dayOf(Date.UTC(2027, 0, 20, 16, 59)), dayOf(Date.UTC(2027, 0, 20, 17, 0))); // midnight in Jakarta
});
test('drafts stay private until published, and broken content cannot reach players', async () => {
  const live = async () => (await fetch(U + '/content.json')).json(); assert.deepEqual(await live(), JSON.parse(JSON.stringify(tidy(BASE))));
  await api('draft', { ...BASE, tagline: 'Ayo main!', points: 999, foes: { jago: { name: '<b>Bang Jagoan Sekali Banget</b>', power: 9, on: false }, __proto__: { on: 1 } }, sponsor: { on: true, name: 'Toko', sign: '../../etc/passwd', band: null }, tour: [{ rounds: [{ foe: 'constructor', to: -4, place: 'bulan' }] }] }); assert.equal((await live()).tagline, BASE.tagline);
  await api('publish', {}); const c = await live(); assert.equal(c.tagline, 'Ayo main!'); assert.equal(c.points, 21); assert.equal(c.foes.jago.on, false); assert.ok(c.foes.jago.name.length <= 14); assert.equal(c.foes.jago.power, 2); assert.equal(c.sponsor.sign, BASE.sponsor.sign); assert.equal(c.sponsor.band, null); assert.equal(c.tour[0].rounds[0].foe, TOUR[0].rounds[0][0]); assert.equal(c.tour[0].rounds[0].to, 3);
  const d = await (await api('restore', { id: 0 })).json(); assert.equal(d.changed, true); await api('publish', {}); assert.equal((await live()).tagline, BASE.tagline); assert.equal(Object.keys((await live()).foes).length, Object.keys(FOES).length);
});
test('uploads take real pictures only', async () => {
  assert.equal((await api('upload', new TextEncoder().encode('<svg onload=alert(1)>'))).status, 400); const png = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0, 1, 2, 3]), r = await (await api('upload', png)).json(); assert.match(r.file, /^files\/[a-f0-9]{16}\.png$/); const f = await fetch(`${U}/${r.file}`); assert.equal(f.headers.get('content-type'), 'image/png'); assert.equal((await fetch(U + '/files/..%2fbultang.db')).status, 404); assert.equal((await fetch(U + '/bultang.db')).status, 404);
});
test('changing the password logs other devices out, and guessing is slowed down', async () => {
  const old = cookie, r = await api('password', { password: 'test-only-pass', next: 'second-test-pass' }); cookie = r.headers.get('set-cookie').split(';')[0]; assert.equal((await fetch(U + '/admin/api/stats', { headers: { cookie: old } })).status, 401); assert.equal((await api('stats')).status, 200);
  let last; for (let i = 0; i < 10; i++) last = (await api('login', { password: 'guess-number-' + i })).status; assert.equal(last, 429);
});
