// The private side: login, statistics and the CMS. Mounted at /admin.
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BASE, tidy } from '../public/content.js';
const HERE = fileURLToPath(new URL('../admin', import.meta.url)), TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8' };
const sha = s => createHash('sha256').update(s).digest('hex'), same = (a, b) => { a = Buffer.from(sha(a)); b = Buffer.from(sha(b)); return timingSafeEqual(a, b); };
const hash = (pw, salt = randomBytes(16).toString('hex')) => salt + ':' + scryptSync(pw, salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }).toString('hex');
export const readBody = (req, max) => new Promise((ok, no) => { let n = 0; const parts = []; req.on('data', c => { n += c.length; if (n > max) { no(Object.assign(new Error('Too large'), { code: 413 })); req.destroy(); } else parts.push(c); }); req.on('end', () => ok(Buffer.concat(parts))); req.on('error', no); });

export function createAdmin(store, { rooms, ip, reset = false, log = console.log }) {
  const pages = new Map(readdirSync(HERE).map(f => [f, readFileSync(join(HERE, f))])); if (reset) { store.del('pw'); store.logout(); }
  let code = null; const newCode = () => { code = Array.from(randomBytes(10), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('').replace(/(.{5})/, '$1-'); log(`BulTang admin: buat password di /admin dengan kode ${code}`); }; if (!store.get('pw')) newCode();
  const tries = new Map(); setInterval(() => tries.clear(), 9e5).unref(); const spent = a => { const n = (tries.get(a) || 0) + 1; tries.set(a, n); const t = (tries.get('*') || 0) + 1; tries.set('*', t); return n > 8 || t > 60; };
  let live = tidy(store.content()), liveText = JSON.stringify(live), liveTag = '"' + sha(liveText).slice(0, 20) + '"'; const refresh = () => { live = tidy(store.content()); liveText = JSON.stringify(live); liveTag = '"' + sha(liveText).slice(0, 20) + '"'; };
  const draft = () => { const d = store.get('draft'); return d ? tidy(JSON.parse(d)) : live; }, cookie = req => /(?:^|;\s*)bt=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1], ok = req => { const c = cookie(req); return !!c && store.logged(sha(c)); };
  const json = (res, o, status = 200) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(o)); };
  const enter = (req, res) => { const t = randomBytes(32).toString('hex'); store.login(sha(t), Date.now() + 12096e5); const secure = (req.headers['x-forwarded-proto'] || '').includes('https') ? '; Secure' : ''; res.setHeader('Set-Cookie', `bt=${t}; Path=/; HttpOnly; SameSite=Strict; Max-Age=1209600${secure}`); json(res, { ok: true }); };

  async function api(req, res, path, query) {
    const post = req.method === 'POST';
    if (post) { let from = ''; try { from = new URL(req.headers.origin).host; } catch { /* none */ } if (from !== req.headers.host || req.headers['x-bultang'] !== '1') return json(res, { error: 'Not allowed' }, 403); }
    const body = async (max = 2e5) => { try { const o = JSON.parse(await readBody(req, max)); return o && typeof o === 'object' ? o : {}; } catch (e) { if (e.code) throw e; return {}; } };
    if (path === 'state') return json(res, { setup: !store.get('pw'), in: ok(req) });
    if (post && (path === 'setup' || path === 'login')) {
      if (spent(ip(req))) return json(res, { error: 'Too many tries. Wait 15 minutes.' }, 429); const b = await body(4000), pw = typeof b.password === 'string' ? b.password : '';
      if (path === 'setup') { if (store.get('pw') || !code) return json(res, { error: 'A password is already set.' }, 409); if (!same(String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), code.replace('-', ''))) return json(res, { error: 'That setup code is not right.' }, 401); if (pw.length < 10 || pw.length > 200) return json(res, { error: 'Use at least 10 characters.' }, 400); store.set('pw', hash(pw)); code = null; tries.clear(); return enter(req, res); }
      const saved = store.get('pw'); if (!saved || pw.length > 200 || !same(hash(pw, saved.split(':')[0]), saved)) return json(res, { error: 'Wrong password.' }, 401); tries.delete(ip(req)); return enter(req, res);
    }
    if (!ok(req)) return json(res, { error: 'Please log in.' }, 401);
    if (!post) {
      if (path === 'stats') { const d = Number(query.get('days')); return json(res, { ...store.report([1, 7, 30, 90].includes(d) ? d : 30), live: rooms() }); }
      if (path === 'content') return json(res, { live, draft: draft(), changed: JSON.stringify(draft()) !== liveText, base: BASE, versions: store.versions() });
      if (path === 'draft') return json(res, draft());
      if (path === 'daily.csv') { const r = store.report(90); res.setHeader('Content-Type', 'text/csv; charset=utf-8'); res.setHeader('Content-Disposition', 'attachment; filename="bultang-daily.csv"'); return res.end('date,visitors,new_visitors,games_started,games_finished\n' + r.daily.filter(x => x.d >= r.first).map(x => [new Date(x.d * 864e5).toISOString().slice(0, 10), x.people, x.fresh, x.games, x.done].join()).join('\n')); }
    } else {
      if (path === 'draft') { const c = tidy(await body()); store.set('draft', JSON.stringify(c)); return json(res, { draft: c, changed: JSON.stringify(c) !== liveText }); }
      if (path === 'publish') { store.publish(draft()); store.del('draft'); refresh(); return json(res, { ok: true, live, versions: store.versions() }); }
      if (path === 'discard') { store.del('draft'); return json(res, { draft: live }); }
      if (path === 'restore') { const b = await body(), c = b.id === 0 ? BASE : store.content(Number(b.id)); if (!c) return json(res, { error: 'That version is gone.' }, 404); const d = tidy(c); store.set('draft', JSON.stringify(d)); return json(res, { draft: d, changed: JSON.stringify(d) !== liveText }); }
      if (path === 'upload') { if (!store.dir) return json(res, { error: 'Uploads need a data folder.' }, 400); const b = await readBody(req, 2e6), h = b.subarray(0, 12).toString('latin1'), ext = h.startsWith('\x89PNG\r\n\x1a\n') ? 'png' : h.startsWith('RIFF') && h.slice(8) === 'WEBP' ? 'webp' : h.startsWith('\xff\xd8\xff') ? 'jpg' : null; if (!ext) return json(res, { error: 'Use a PNG, JPG or WebP picture.' }, 400); if (readdirSync(join(store.dir, 'files')).length > 200) return json(res, { error: 'Too many files stored.' }, 400); const name = sha(b).slice(0, 16) + '.' + ext, at = join(store.dir, 'files', name); if (!existsSync(at)) writeFileSync(at, b); return json(res, { file: 'files/' + name }); }
      if (path === 'password') { if (spent(ip(req))) return json(res, { error: 'Too many tries. Wait 15 minutes.' }, 429); const b = await body(4000), saved = store.get('pw'), n = typeof b.next === 'string' ? b.next : ''; if (typeof b.password !== 'string' || b.password.length > 200 || !same(hash(b.password, saved.split(':')[0]), saved)) return json(res, { error: 'Your current password is not right.' }, 401); if (n.length < 10 || n.length > 200) return json(res, { error: 'Use at least 10 characters.' }, 400); store.set('pw', hash(n)); store.logout(); return enter(req, res); }
      if (path === 'logout') { store.logout(sha(cookie(req))); res.setHeader('Set-Cookie', 'bt=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict'); return json(res, { ok: true }); }
    }
    json(res, { error: 'Not found' }, 404);
  }
  return {
    content(req, res) { res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-cache'); res.setHeader('ETag', liveTag); if (req.headers['if-none-match'] === liveTag) { res.statusCode = 304; return res.end(); } res.end(liveText); },
    async handle(req, res, path, query) {
      res.setHeader('X-Robots-Tag', 'noindex'); res.setHeader('X-Frame-Options', 'DENY'); res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
      if (path === '/admin') { res.statusCode = 302; res.setHeader('Location', '/admin/'); return res.end(); }
      if (path.startsWith('/admin/api/')) { try { return await api(req, res, path.slice(11), query); } catch (e) { if (!res.headersSent && !res.destroyed) { if (!e.code || e.code !== 413) log('admin error: ' + e.message); json(res, { error: e.code === 413 ? 'That file is too large (2 MB at most).' : 'Something went wrong.' }, e.code === 413 ? 413 : 500); } return; } }
      const f = path.slice(7) || 'index.html', b = pages.get(f); if (!b || req.method !== 'GET') { res.statusCode = 404; return res.end('Not found'); } res.setHeader('Content-Type', TYPE[f.split('.').pop()] || 'text/plain'); res.setHeader('Cache-Control', 'no-cache'); res.end(b);
    },
  };
}
