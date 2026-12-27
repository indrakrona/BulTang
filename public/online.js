// Two phones, one match. Each player keeps a small note that only their friend's page reads:
// who they are, and the last few things that happened. Nothing is stored anywhere.
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ', KEEP = 8;
let lobby;
// On claude.ai the page's live room carries the match. Anywhere else, our own match server does (server/index.js).
export const own = !window.claude;
export const reachable = async () => {
  try {
    if (own) return await probe();
    lobby ??= await Promise.race([Promise.resolve(window.claude?.use?.('room') ?? null), new Promise(r => setTimeout(() => r(null), 12000))]); return !!lobby;
  } catch { return false; }
};
async function probe() { const r = await fetch('health', { cache: 'no-store' }); if (!r.ok || !(await r.json()).ok) return false; lobby ??= { join: name => new Socket(name).open() }; return true; }

// The same calls as a claude.ai room, over a WebSocket. A dropped connection comes back to the same seat.
class Socket {
  constructor(name) { this.name = name; this.mineNow = {}; this.map = new Map(); this.subs = new Set(); this.tries = 0; }
  open() { return new Promise((ok, no) => { this.ok = ok; this.no = no; this.dial(); setTimeout(() => no(new Error('offline')), 9000); }); }
  dial() {
    const ws = this.ws = new WebSocket(new URL('ws', location.href).href.replace(/^http/, 'ws'));
    ws.onopen = () => ws.send(JSON.stringify({ t: 'join', room: this.name, key: this.key }));
    ws.onmessage = e => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'in') { this.me = m.me; this.key = m.key; this.tries = 0; this.map = new Map(m.peers); this.push(); this.ok(this); }
      else if (m.t === 'st') this.map.set(m.p, m.d); else if (m.t === 'bye') this.map.delete(m.p); else if (m.t === 'no') { this.shut = true; this.no(new Error(m.why === 'full' ? 'full' : 'busy')); this.fail?.(); }
      this.tell();
    };
    ws.onclose = () => { if (this.shut) return; if (++this.tries > 8 || !this.me) { this.shut = true; this.no(new Error('offline')); return this.fail?.(); } setTimeout(() => this.shut || this.dial(), Math.min(4000, 250 * 2 ** this.tries)); };
  }
  push() { if (this.due) return; this.due = setTimeout(() => { this.due = null; if (this.ws.readyState === 1) this.ws.send(JSON.stringify({ t: 'set', d: this.mineNow })); }, 25); }
  async presence(o) { for (const k in o) o[k] === null ? delete this.mineNow[k] : this.mineNow[k] = o[k]; this.push(); }
  peers() { return [{ peer: this.me, sameTab: true, kind: 'viewer', presence: this.mineNow }, ...[...this.map].map(([peer, presence]) => ({ peer, sameTab: false, kind: 'viewer', presence }))]; }
  tell() { for (const f of this.subs) f({ peers: this.peers() }); }
  onPeers(f, fail) { this.subs.add(f); this.fail = fail; setTimeout(() => this.subs.has(f) && this.tell()); return () => this.subs.delete(f); }
  async leave() { this.shut = true; if (this.ws.readyState === 1) this.ws.send('{"t":"leave"}'); this.ws.close(); }
}
const wait = ms => new Promise(r => setTimeout(r, ms));
export const clean = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

export class Link {
  constructor(hooks) { this.on = hooks; this.seq = 0; this.out = []; this.seen = 0; this.rtt = .25; this.last = 0; this.queue = []; }
  async create(me) {
    for (let i = 0; i < 4; i++) {
      this.code = Array.from({ length: 4 }, () => ABC[Math.random() * ABC.length | 0]).join(''); this.host = true;
      await this.enter(me); await wait(900); if (this.dead) throw new Error('left'); if (this.others().length === 0) { this.open = true; return this.code; } await this.leave();
    }
    throw new Error('busy');
  }
  async join(code, me) {
    this.code = code; this.host = false; await this.enter(me);
    for (let i = 0; i < 28; i++) { await wait(250); if (this.dead) throw new Error('left'); const h = this.others().find(p => p.presence.role === 'host'); if (!h) continue; const vs = h.presence.vs; if (vs === this.mine()) { this.pair(h); return; } if (vs) { await this.leave(); throw new Error('full'); } }
    await this.leave(); throw new Error('none');
  }
  async enter(me) {
    if (!await reachable()) throw new Error('offline'); this.dead = false;
    this.room = await lobby.join('bultang-' + this.code.toLowerCase());
    await this.room.presence({ role: this.host ? 'host' : 'guest', nick: me.name, av: me.av, vs: null, ev: [], sid: Math.random().toString(36).slice(2, 8) });
    this.off = this.room.onPeers(c => this.hear(c), () => this.lost()); this.beat = setInterval(() => this.ping(), 1500);
  }
  mine() { return this.room?.peers().find(p => p.sameTab)?.peer; }
  others() { return this.room ? this.room.peers().filter(p => !p.sameTab && p.kind !== 'agent' && (p.presence.role === 'host' || p.presence.role === 'guest')) : []; }
  pair(p) { this.friend = p.peer; this.here = true; clearTimeout(this.gone); const q = p.presence; this.on.pair({ name: String(q.nick || 'Teman').slice(0, 10), av: q.av === 'raka' ? 'raka' : 'sari' }); this.read(p); }
  hear(c) {
    if (this.dead) return;
    if (this.host && this.open && !this.friend) { const g = this.others().find(p => p.presence.role === 'guest'); if (g) { this.room.presence({ vs: g.peer }).catch(() => {}); this.pair(g); } }
    if (!this.friend) return; const p = c.peers.find(q => q.peer === this.friend);
    if (!p) { if (this.here) { this.here = false; this.on.away(true); this.gone = setTimeout(() => this.lost(), 12000); } return; }
    if (!this.here) { this.here = true; clearTimeout(this.gone); this.on.away(false); } this.read(p);
  }
  read(p) {
    const q = p.presence;
    if (typeof q.pg === 'number' && q.pg !== this.echoed) { this.echoed = q.pg; this.room.presence({ po: q.pg }).catch(() => {}); }
    if (typeof q.po === 'number' && q.po !== this.got) { this.got = q.po; const r = (performance.now() - q.po) / 1000; if (r > 0 && r < 5) this.rtt += (r - this.rtt) * .4; }
    if (Array.isArray(q.ev)) for (const e of q.ev) if (e && typeof e.n === 'number' && e.n > this.seen) { this.seen = e.n; this.last = performance.now(); this.queue.push(e); }
  }
  ping() { if (this.friend && !this.dead) this.room.presence({ pg: Math.round(performance.now()) }).catch(() => {}); }
  send(e) { if (this.dead || !this.room) return; this.out.push({ ...e, n: ++this.seq }); this.out = this.out.slice(-KEEP); this.room.presence({ ev: this.out }).catch(() => {}); }
  lost() { if (this.dead) return; const had = this.friend; this.leave(); this.on.lost(!!had); }
  async leave() { this.dead = true; clearInterval(this.beat); clearTimeout(this.gone); this.off?.(); const r = this.room; this.room = null; this.friend = null; try { await r?.leave(); } catch { /* already gone */ } }
}
