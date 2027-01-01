// BulTang: serves the game and passes notes between two players who share a match code.
// Matches live in memory only while their players are connected. Play counts and CMS content are kept by store.js.
import http from 'node:http';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { openStore } from './store.js';
import { createAdmin, readBody } from './admin.js';

const LIMIT = { bytes: 6000, seats: 4, rooms: 2000, perIp: 24, rate: 60, burst: 150, hold: 20000 };
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.json': 'application/json', '.woff2': 'font/woff2' };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function load(dir, url) {
  const files = new Map();
  for (const name of readdirSync(dir)) {
    const path = join(dir, name); if (!statSync(path).isFile() || !TYPE[extname(name)]) continue;
    let body = readFileSync(path);
    if (name === 'index.html' && url) { // what WhatsApp and friends show when the link is shared
      const u = esc(url), tags = `<meta property="og:title" content="BulTang"><meta property="og:description" content="Badminton 3D di gang sendiri. Ajak temanmu tanding!"><meta property="og:image" content="${u}/share.jpg"><meta property="og:url" content="${u}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">`;
      body = Buffer.from(body.toString().replace('</head>', tags + '\n</head>'));
    }
    const text = /\.(html|js|css|svg|json)$/.test(name);
    files.set('/' + name, { body, type: TYPE[extname(name)], tag: '"' + createHash('sha256').update(body).digest('base64url').slice(0, 20) + '"', br: text && brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }), gz: text && gzipSync(body, { level: 9 }) });
  }
  files.set('/', files.get('/index.html')); return files;
}

export function createServer({ dir = fileURLToPath(new URL('../public', import.meta.url)), url = '', hold = LIMIT.hold, data = '', reset = false, log } = {}) {
  const files = load(dir, url.replace(/\/$/, '')), rooms = new Map(), ips = new Map();
  const count = () => { let players = 0; for (const r of rooms.values()) for (const s of r.values()) if (s.ws) players++; return { ok: true, rooms: rooms.size, players }; };
  const store = openStore(data), admin = createAdmin(store, { rooms: count, ip: req => ipOf(req), reset, ...(log && { log }) }), sent = new Map(); setInterval(() => sent.clear(), 60000).unref();
  try { store.tidyUp(); } catch (e) { console.log('tidy: ' + e.message); } const daily = setInterval(() => { try { store.tidyUp(); } catch (e) { console.log('tidy: ' + e.message); } }, 864e5); daily.unref();
  const server = http.createServer((req, res) => {
    const [path, qs] = (req.url || '/').split('?');
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (path === '/health') { res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); return res.end(JSON.stringify(count())); }
    if (path === '/admin' || path.startsWith('/admin/')) return void admin.handle(req, res, path, new URLSearchParams(qs));
    if (path === '/content.json' && req.method === 'GET') return admin.content(req, res);
    if (path === '/e' && req.method === 'POST') { // anonymous play counts
      const a = ipOf(req), n = (sent.get(a) || 0) + 1; sent.set(a, n); let from = ''; try { from = new URL(req.headers.origin).host; } catch { /* none */ }
      if (from !== req.headers.host || n > 240 || /bot|crawl|spider|headless|preview/i.test(req.headers['user-agent'] || 'bot')) { res.statusCode = 204; return res.end(); }
      return void readBody(req, 6000).then(b => { let good = false; try { good = store.record(JSON.parse(b)); } catch { /* malformed */ } res.statusCode = good ? 204 : 400; res.end(); }).catch(() => { if (!res.destroyed) { res.statusCode = 413; res.end(); } });
    }
    const up = data && /^\/files\/([a-f0-9]{16}\.(png|webp|jpg))$/.exec(path); if (up && req.method === 'GET') { let b; try { b = readFileSync(join(data, 'files', up[1])); } catch { res.statusCode = 404; return res.end(); } res.setHeader('Content-Type', TYPE['.' + up[2]]); res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); return res.end(b); }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; return res.end(); }
    const f = files.get(path); if (!f) { res.statusCode = 404; return res.end('Tidak ketemu'); }
    res.setHeader('ETag', f.tag); res.setHeader('Cache-Control', 'no-cache'); res.setHeader('Content-Type', f.type); res.setHeader('Vary', 'Accept-Encoding');
    if (path === '/' || path === '/index.html') res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' https://deflave.com; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob: https://deflave.com; connect-src 'self' ws: wss: https://deflave.com; frame-ancestors 'self' https://deflave.com https://www.deflave.com; base-uri 'none'; form-action 'none'");
    if (req.headers['if-none-match'] === f.tag) { res.statusCode = 304; return res.end(); }
    const want = String(req.headers['accept-encoding'] || ''), enc = f.br && /\bbr\b/.test(want) ? 'br' : f.gz && /\bgzip\b/.test(want) ? 'gzip' : '', body = enc === 'br' ? f.br : enc ? f.gz : f.body;
    if (enc) res.setHeader('Content-Encoding', enc); res.setHeader('Content-Length', body.length); res.end(req.method === 'HEAD' ? undefined : body);
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: LIMIT.bytes });
  const ipOf = req => String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() || req.socket.remoteAddress; // the last hop is our own proxy's word
  server.on('upgrade', (req, socket, head) => {
    const ip = ipOf(req); let from = ''; try { from = new URL(req.headers.origin).host; } catch { /* no origin */ }
    if ((req.url || '').split('?')[0] !== '/ws' || from !== req.headers.host || (ips.get(ip) || 0) >= LIMIT.perIp) { socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return; }
    wss.handleUpgrade(req, socket, head, ws => { ips.set(ip, (ips.get(ip) || 0) + 1); ws.on('close', () => { const n = ips.get(ip) - 1; n > 0 ? ips.set(ip, n) : ips.delete(ip); }); seat(ws); });
  });

  const send = (ws, m) => { if (ws && ws.readyState === 1 && ws.bufferedAmount < 200000) ws.send(m); };
  const others = (room, id, m) => { m = JSON.stringify(m); for (const [k, s] of room) if (k !== id) send(s.ws, m); };
  function seat(ws) {
    let room, name, id, me, tokens = LIMIT.burst, last = Date.now(); ws.alive = true; ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => {});
    const hello = setTimeout(() => ws.close(), 8000);
    const go = () => { if (!room || room.get(id) !== me) return; room.delete(id); others(room, id, { t: 'bye', p: id }); if (!room.size) rooms.delete(name); };
    ws.on('message', raw => {
      const now = Date.now(); tokens = Math.min(LIMIT.burst, tokens + (now - last) / 1000 * LIMIT.rate); last = now; if (--tokens < 0) return ws.close(1008);
      let m; try { m = JSON.parse(raw); } catch { return ws.close(1007); } if (!m || typeof m !== 'object') return;
      if (m.t === 'join' && !room) {
        clearTimeout(hello); if (!/^bultang-[a-z]{4}$/.test(m.room)) return ws.close(1008);
        name = m.room; room = rooms.get(name); if (!room) { if (rooms.size >= LIMIT.rooms) { send(ws, '{"t":"no","why":"busy"}'); return ws.close(); } rooms.set(name, room = new Map()); }
        const back = typeof m.key === 'string' && [...room].find(([, s]) => s.key === m.key);
        if (back) { [id, me] = back; clearTimeout(me.gone); const old = me.ws; me.ws = ws; old?.close(); }
        else { if (room.size >= LIMIT.seats) { room = null; send(ws, '{"t":"no","why":"full"}'); return ws.close(); } id = randomBytes(8).toString('hex'); me = { key: randomBytes(18).toString('base64url'), ws, d: {} }; room.set(id, me); }
        send(ws, JSON.stringify({ t: 'in', me: id, key: me.key, peers: [...room].filter(([k, s]) => k !== id && s.ws).map(([k, s]) => [k, s.d]) })); if (back) others(room, id, { t: 'st', p: id, d: me.d });
      } else if (m.t === 'set' && room && m.d && typeof m.d === 'object' && !Array.isArray(m.d)) { me.d = m.d; others(room, id, { t: 'st', p: id, d: m.d }); }
      else if (m.t === 'leave') { go(); ws.close(); }
    });
    ws.on('close', () => { clearTimeout(hello); if (!room || room.get(id) !== me || me.ws !== ws) return; me.ws = null; others(room, id, { t: 'bye', p: id }); me.gone = setTimeout(go, hold); });
  }
  const beat = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 20000); beat.unref();
  server.store = store; server.on('close', () => { clearInterval(beat); clearInterval(daily); }); server.stop = () => { for (const ws of wss.clients) ws.close(1001); server.close(); setTimeout(() => process.exit(0), 3000).unref(); };
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 8080, server = createServer({ url: process.env.PUBLIC_URL || '', data: process.env.DATA_DIR || '', reset: process.env.ADMIN_RESET === '1' });
  server.listen(port, () => console.log(`BulTang siap di port ${port}`)); for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => server.stop());
}
