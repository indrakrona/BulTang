import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { createServer } from '../server/index.js';

const server = createServer({ url: 'https://contoh.id/', hold: 400 });
await new Promise(r => server.listen(0, r));
const host = `127.0.0.1:${server.address().port}`, wait = ms => new Promise(r => setTimeout(r, ms));
test.after(() => { server.closeAllConnections(); server.close(); setTimeout(() => process.exit(), 100); });
function player(room, key, origin = `http://${host}`) {
  const ws = new WebSocket(`ws://${host}/ws`, { origin }), got = []; ws.on('message', m => got.push(JSON.parse(m))); ws.on('error', e => got.push({ t: 'error', e: e.message })); ws.on('close', c => got.push({ t: 'closed', c }));
  ws.on('open', () => ws.send(JSON.stringify({ t: 'join', room, key }))); return { ws, got, set: d => ws.send(JSON.stringify({ t: 'set', d })), last: t => got.filter(m => m.t === t).at(-1) };
}
test('asks Deflave for an ad after a match, but never while a friend is waiting', async () => {
  const [html, js, kit] = await Promise.all(['', 'game.js', 'deflave-ads.js'].map(f => fetch(`http://${host}/${f}`).then(r => r.text())));
  assert.match(html, /<script src="deflave-ads\.js" data-auto="over">/); assert.match(js, /dataset\.online = mode === 'net'/); assert.match(kit, /d\.online !== '1'/);
  assert.match((await fetch(`http://${host}/`)).headers.get('content-security-policy'), /connect-src [^;]*https:\/\/deflave\.com/); // where the ads come from
});
test('serves the game, compressed, with share tags', async () => {
  const r = await fetch(`http://${host}/`), html = await r.text(); assert.equal(r.status, 200); assert.match(html, /og:image" content="https:\/\/contoh\.id\/share\.jpg/);
  const js = await fetch(`http://${host}/three.module.min.js`, { headers: { 'accept-encoding': 'br' } }); assert.equal(js.headers.get('content-encoding'), 'br'); await js.arrayBuffer();
  assert.equal((await fetch(`http://${host}/../package.json`)).status, 404); assert.equal((await fetch(`http://${host}/`, { method: 'POST' })).status, 405);
  const again = await fetch(`http://${host}/game.js`, { headers: { 'if-none-match': (await fetch(`http://${host}/game.js`)).headers.get('etag') }, cache: 'no-store' }); assert.equal(again.status, 304);
});
test('only deflave.com may show the game inside its own page, and nobody the admin', async () => {
  const s = createServer({ dir: undefined }), port = await new Promise(r => s.listen(0, () => r(s.address().port)));
  try {
    const game = (await fetch(`http://localhost:${port}/`)).headers.get('content-security-policy'), admin = (await fetch(`http://localhost:${port}/admin`)).headers;
    assert.match(game, /frame-ancestors 'self' https:\/\/deflave\.com https:\/\/www\.deflave\.com;/); assert.equal(admin.get('x-frame-options'), 'DENY');
  } finally { s.closeAllConnections?.(); s.close(); }
});
test('two players see each other, and only their own room', async () => {
  const a = player('bultang-aaaa'), b = player('bultang-aaaa'), c = player('bultang-bbbb'); await wait(120); a.set({ role: 'host' }); await wait(60);
  assert.deepEqual(b.last('st').d, { role: 'host' }); assert.equal(c.last('st'), undefined); assert.equal((await (await fetch(`http://${host}/health`)).json()).rooms, 2);
  a.ws.send('{"t":"leave"}'); await wait(60); assert.ok(b.last('bye')); b.ws.close(); c.ws.close(); await wait(600); assert.equal((await (await fetch(`http://${host}/health`)).json()).rooms, 0);
});
test('a dropped player gets the same seat back', async () => {
  const a = player('bultang-cccc'), b = player('bultang-cccc'); await wait(120); a.set({ n: 7 }); await wait(40); const { me, key } = a.last('in'); a.ws.terminate(); await wait(80); assert.equal(b.last('bye').p, me);
  const a2 = player('bultang-cccc', key); await wait(120); assert.equal(a2.last('in').me, me); assert.equal(b.last('st').p, me); a2.ws.close(); b.ws.close(); await wait(500);
});
test('turns away strangers, floods, bad codes and a crowded room', async () => {
  const x = player('bultang-dddd', null, 'https://situs-lain.com'); await wait(100); assert.match(x.last('error').e, /403/);
  const y = player('lainnya'); await wait(100); assert.ok(y.last('closed'));
  const big = player('bultang-eeee'); await wait(100); big.set({ x: 'a'.repeat(9000) }); await wait(100); assert.ok(big.last('closed'));
  const f = player('bultang-ffff'); await wait(100); for (let i = 0; i < 400; i++) f.ws.send('{"t":"set","d":{}}'); await wait(200); assert.ok(f.last('closed'));
  const seats = Array.from({ length: 5 }, () => player('bultang-gggg')); await wait(200); assert.equal(seats.filter(s => s.last('no')?.why === 'full').length, 1); seats.forEach(s => s.ws.close());
});
