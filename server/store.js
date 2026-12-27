// Everything BulTang keeps: anonymous play counts, the CMS content and the admin login. One SQLite file.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
const DAY = 864e5, WIB = 7 * 36e5; // days are counted in Jakarta time
export const dayOf = ms => Math.floor((ms + WIB) / DAY);
const FIRST = `((first+${WIB})/${DAY})`; // the day of a first visit, in whole days (bound numbers would divide as decimals)
const HEX = /^[a-f0-9]{24}$/, one = (v, list) => list.includes(v) ? v : null, num = (v, a, b) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : 0, key = v => typeof v === 'string' && /^[a-z]{2,12}$/.test(v) ? v : null;

export function openStore(dir) {
  if (dir) mkdirSync(join(dir, 'files'), { recursive: true }); const db = new DatabaseSync(dir ? join(dir, 'bultang.db') : ':memory:');
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS visitors(id TEXT PRIMARY KEY, first INTEGER, last INTEGER) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, vid TEXT, at INTEGER, day INTEGER, secs INTEGER DEFAULT 0) WITHOUT ROWID;
    CREATE TABLE IF NOT EXISTS matches(id TEXT PRIMARY KEY, sid TEXT, vid TEXT, at INTEGER, day INTEGER, mode TEXT, guest INTEGER, place TEXT, foe TEXT, level TEXT, tier INTEGER, final INTEGER, who TEXT, secs INTEGER, me INTEGER, opp INTEGER, result TEXT, rally INTEGER, tricks INTEGER) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS s_day ON sessions(day); CREATE INDEX IF NOT EXISTS s_vid ON sessions(vid, day); CREATE INDEX IF NOT EXISTS m_day ON matches(day); CREATE INDEX IF NOT EXISTS m_vid ON matches(vid);
    CREATE TABLE IF NOT EXISTS content(id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, json TEXT);
    CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID; CREATE TABLE IF NOT EXISTS logins(token TEXT PRIMARY KEY, until INTEGER) WITHOUT ROWID;`);
  const q = s => db.prepare(s), S = {
    visit: q('INSERT INTO visitors VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET last=max(last,excluded.last)'), open: q('INSERT OR IGNORE INTO sessions(id,vid,at,day) VALUES(?,?,?,?)'), beat: q('UPDATE sessions SET secs=max(secs,?) WHERE id=? AND vid=?'), count: q('SELECT count(*) n FROM matches WHERE sid=?'),
    start: q('INSERT OR IGNORE INTO matches(id,sid,vid,at,day,mode,guest,place,foe,level,tier,final,who) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)'), end: q('UPDATE matches SET secs=?,me=?,opp=?,result=?,rally=?,tricks=? WHERE id=? AND vid=? AND result IS NULL'),
    get: q('SELECT v FROM kv WHERE k=?'), set: q('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v'), del: q('DELETE FROM kv WHERE k=?'),
  };
  const all = (s, ...a) => q(s).all(...a), row = (s, ...a) => q(s).get(...a);
  function record(m, now = Date.now()) { now = Math.round(now); // returns false for anything malformed
    if (!m || !HEX.test(m.v) || !HEX.test(m.s) || !Array.isArray(m.e) || m.e.length > 20) return false; const d = dayOf(now); db.exec('BEGIN');
    try {
      S.visit.run(m.v, now, now); S.open.run(m.s, m.v, now, d);
      for (const e of m.e) {
        if (e?.t === 'beat') S.beat.run(num(e.secs, 0, 43200), m.s, m.v);
        else if (e?.t === 'start' && HEX.test(e.id) && S.count.get(m.s).n < 400) { const mode = one(e.mode, ['quick', 'cup', 'net']); if (mode) S.start.run(e.id, m.s, m.v, now, d, mode, e.guest ? 1 : 0, key(e.place), key(e.foe), one(e.level, ['santai', 'sedang', 'jago']), mode === 'cup' ? num(e.tier, 0, 20) : null, e.final ? 1 : 0, one(e.who, ['raka', 'sari'])); }
        else if (e?.t === 'end' && HEX.test(e.id)) S.end.run(num(e.secs, 0, 7200), num(e.me, 0, 30), num(e.opp, 0, 30), one(e.result, ['win', 'lose']) || 'quit', num(e.rally, 0, 500), num(e.tricks, 0, 200), e.id, m.v);
      }
      db.exec('COMMIT'); return true;
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  }
  const G = 'guest=0'; // an online game is reported by both phones; it counts once
  function span(a, b) { // headline numbers for days a..b
    const v = row('SELECT count(DISTINCT vid) n, count(*) s, avg(CASE WHEN secs>0 THEN secs END) secs, sum(secs) total FROM sessions WHERE day BETWEEN ? AND ?', a, b), m = row(`SELECT sum(${G}) games, sum(${G} AND result IN('win','lose')) done, count(DISTINCT vid) players, avg(CASE WHEN result IN('win','lose') THEN secs END) secs FROM matches WHERE day BETWEEN ? AND ?`, a, b);
    const again = row('SELECT count(*) n FROM (SELECT vid FROM matches WHERE day BETWEEN ? AND ? GROUP BY vid HAVING count(*)>1)', a, b).n;
    return { visitors: v.n, sessions: v.s, sessionSecs: Math.round(v.secs || 0), totalSecs: v.total || 0, games: m.games || 0, finished: m.done || 0, players: m.players, matchSecs: Math.round(m.secs || 0), again };
  }
  // Of the people whose first visit was on days a..b, how many came back on another day within `n` days. Only counts people who have had that long.
  function back(a, b, n, today) { b = Math.min(b, today - n); if (b < a) return { of: 0, n: 0 }; const r = row(`SELECT count(*) o, sum(EXISTS(SELECT 1 FROM sessions s WHERE s.vid=v.id AND s.day>v.d AND s.day<=v.d+?)) n FROM (SELECT id, ${FIRST} d FROM visitors) v WHERE v.d BETWEEN ? AND ?`, n, a, b); return { of: r.o, n: r.n || 0 }; }
  function report(days, now = Date.now()) {
    const today = dayOf(now), a = today - days + 1, first = row('SELECT min(day) d FROM sessions').d ?? today, list = Array.from({ length: days }, (_, i) => a + i), at = rows => { const m = new Map(rows.map(r => [r.d, r])); return d => m.get(d); };
    const people = at(all(`SELECT s.day d, count(DISTINCT s.vid) n, count(DISTINCT CASE WHEN ${FIRST}=s.day THEN s.vid END) fresh FROM sessions s JOIN visitors v ON v.id=s.vid WHERE s.day>=? GROUP BY s.day`, a)), games = at(all(`SELECT day d, sum(${G}) n, sum(${G} AND result IN('win','lose')) done FROM matches WHERE day>=? GROUP BY day`, a));
    const group = c => all(`SELECT ${c} k, sum(${G}) n FROM matches WHERE day>=? AND ${c} IS NOT NULL GROUP BY k ORDER BY n DESC`, a), cohort = [];
    for (let w = 7; w >= 0; w--) { const e = today - w * 7, s = e - 6; if (e < first) continue; const size = row(`SELECT count(*) n FROM visitors WHERE ${FIRST} BETWEEN ? AND ?`, s, e).n; if (size) cohort.push({ from: s, to: e, size, day1: back(s, e, 1, today), day7: back(s, e, 7, today), day30: back(s, e, 30, today) }); }
    return {
      today, days, first, now: span(a, today), before: first <= a - days ? span(a - days, a - 1) : null, all: span(0, today), back1: back(a, today, 1, today), back7: back(today - Math.max(days, 14) + 1, today, 7, today), returning: row(`SELECT count(*) n FROM (SELECT DISTINCT s.vid FROM sessions s JOIN visitors v ON v.id=s.vid WHERE s.day>=? AND ${FIRST}<s.day)`, a).n,
      daily: list.map(d => ({ d, people: people(d)?.n || 0, fresh: people(d)?.fresh || 0, games: games(d)?.n || 0, done: games(d)?.done || 0 })), modes: group('mode'), places: group('place'), levels: all(`SELECT level k, count(*) n FROM matches WHERE day>=? AND mode='quick' AND level IS NOT NULL GROUP BY k`, a),
      foes: all(`SELECT foe k, count(*) n, sum(result='win') w, sum(result='lose') l FROM matches WHERE day>=? AND foe IS NOT NULL AND mode!='net' GROUP BY foe ORDER BY n DESC`, a), tiers: all(`SELECT tier k, count(DISTINCT vid) tried, count(DISTINCT CASE WHEN final=1 AND result='win' THEN vid END) won FROM matches WHERE mode='cup' AND tier IS NOT NULL GROUP BY tier ORDER BY tier`),
      hours: all(`SELECT ((at+${WIB})/3600000)%24 k, sum(${G}) n FROM matches WHERE day>=? GROUP BY k`, a), lengths: row('SELECT sum(secs<60) a, sum(secs>=60 AND secs<180) b, sum(secs>=180 AND secs<600) c, sum(secs>=600 AND secs<1800) d, sum(secs>=1800) e FROM sessions WHERE day>=? AND secs>0', a), cohort,
    };
  }
  const tidyUp = () => { const now = Date.now(); q('DELETE FROM logins WHERE until<?').run(now); const old = dayOf(now) - 400; q('DELETE FROM matches WHERE day<?').run(old); q('DELETE FROM sessions WHERE day<?').run(old);
    if (dir) { mkdirSync(join(dir, 'backup'), { recursive: true }); const name = new Date(now + WIB).toISOString().slice(0, 10) + '.db'; rmSync(join(dir, 'backup', name), { force: true }); db.exec(`VACUUM INTO '${join(dir, 'backup', name).replace(/'/g, "''")}'`); readdirSync(join(dir, 'backup')).sort().slice(0, -7).forEach(f => rmSync(join(dir, 'backup', f), { force: true })); } };
  return { db, dir, record, report, tidyUp, get: k => S.get.get(k)?.v ?? null, set: (k, v) => S.set.run(k, v), del: k => S.del.run(k),
    versions: () => all('SELECT id, at FROM content ORDER BY id DESC LIMIT 20'), content: id => { const r = id ? row('SELECT json FROM content WHERE id=?', id) : row('SELECT json FROM content ORDER BY id DESC LIMIT 1'); return r ? JSON.parse(r.json) : null; }, publish: c => { q('INSERT INTO content(at,json) VALUES(?,?)').run(Date.now(), JSON.stringify(c)); q('DELETE FROM content WHERE id NOT IN (SELECT id FROM content ORDER BY id DESC LIMIT 50)').run(); },
    login: (t, until) => q('INSERT INTO logins VALUES(?,?)').run(t, until), logged: t => (row('SELECT until FROM logins WHERE token=?', t)?.until || 0) > Date.now(), logout: t => t ? q('DELETE FROM logins WHERE token=?').run(t) : q('DELETE FROM logins').run() };
}
