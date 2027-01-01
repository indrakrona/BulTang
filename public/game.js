// BulTang: scenes, controls and match flow. Rules live in logic.js, characters in rig.js, the kampung in kit.js.
import { T, C, M, mesh, world, shuttle, ball, trophy, detail } from './kit.js';
import { Rig, weld, cyclist, greengrocer } from './rig.js';
import { LOOK } from './foes.js';
import { COURT, WIND_PUSH, fly, meet, playerShot, LEVEL, FOES, TOUR, tune, rtMisses, rtShot, trickShot, trickMeet, mirror, turn, rebuild, newWind } from './logic.js';
import { audience } from './crowd.js';
import { PLACES, SPONSOR } from './places.js';
import { tidy, apply } from './content.js';
import { stats } from './stats.js';
import { matchBoard, matchPoints } from './scores.js';
import { play, wake, mute, rest, music, SONGS } from './sound.js';
import { Link, reachable, clean, own } from './online.js';

const $ = id => document.getElementById(id), J = (id, t) => { const e = $(id); e.textContent = e.dataset.t = t; }, // J: layered lettering needs its words twice
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)), vec = (...a) => new T.Vector3(...a);
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');
const BORN = { raka: 'Raka', sari: 'Sari' }, NAME = { ...BORN }, REACH = { x: .62, z: .42 };
const store = { get(k) { try { return localStorage.getItem('bultang-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('bultang-' + k, v); } catch { /* private mode */ } } };

// Content set in the CMS. Without a server (or if it is slow) the built-in version is used.
const CMS = await (async () => { if (!own) return tidy(); try { const r = await fetch(new URLSearchParams(location.search).has('draft') ? 'admin/api/draft' : 'content.json', { signal: AbortSignal.timeout(3500) }); return tidy(r.ok ? await r.json() : null); } catch { return tidy(); } })();
apply(CMS, PLACES, SPONSOR); const OPEN = Object.keys(PLACES).filter(k => !PLACES[k].hide), RIVALS = Object.keys(FOES).filter(k => !FOES[k].hide);
for (const k in SONGS) if (!CMS.songs[k]) delete SONGS[k];
for (const k in NAME) NAME[k] = store.get('name-' + k) || BORN[k];
let level = LEVEL[store.get('level')] ? store.get('level') : 'santai', LV = LEVEL[level], mode = 'quick', fk = 'rt', FN = 'Pak RT', link = null;

/* ---------- scene ---------- */
await Promise.race([document.fonts.load('150px "Lilita One"', '178'), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
const canvas = $('stage');
let R;
try { R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch { $('load').innerHTML = '<p>Browser ini belum bisa menampilkan 3D. Coba buka lewat Chrome atau Safari terbaru.</p>'; throw new Error('no webgl'); }
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.38;

detail(16);
const scene = world(), clock = { t: 0 }, sway = { value: 0 }, windU = { value: 0 }, pxU = { value: 1 };
const net = scene.getObjectByName('net'), key = scene.getObjectByName('key'), lamps = scene.children.filter(o => o.name === 'lamp'); weld(net);
// A place is built the first time it is needed: still parts joined, flags that move with the wind, all light glows drawn in one go
const built = {}; let here = null, crowd = null;
function dress(name) {
  if (here === name) return; const spec = PLACES[name], old = built[here]; if (old) old.g.visible = false;
  if (!built[name]) {
    detail(8); const g = new T.Group(), flags = new T.Group(), flagged = [], glows = [], P = [], K = [], Z = [], p = vec(), c = new T.Color(); scene.add(g); spec.build(g); detail(16); g.updateMatrixWorld(true);
    g.traverse(o => { if (o.userData.flag) flagged.push(o); if (o.isSprite) glows.push(o); });
    glows.forEach(o => { o.getWorldPosition(p); P.push(p.x, p.y, p.z); const q = o.userData.glow; c.set(q.c).multiplyScalar(q.op); K.push(c.r, c.g, c.b); Z.push(q.s); o.removeFromParent(); });
    flagged.forEach(o => flags.attach(o)); weld(flags, { sway: true }).forEach(o => {
      o.material.onBeforeCompile = s => { s.uniforms.uT = sway; s.uniforms.uW = windU; s.vertexShader = 'attribute float sway;uniform float uT;uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat q=sway*(.05+abs(uW)*.05)*sin(uT*(2.4+abs(uW)*3.)+position.x*2.3+position.z);transformed.x+=q+sway*uW*.14;transformed.z+=q*1.6;'); };
      o.frustumCulled = false; });
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('color', new T.Float32BufferAttribute(K, 3)); G.setAttribute('size', new T.Float32BufferAttribute(Z, 1));
    const pts = new T.Points(G, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { px: pxU }, vertexShader: 'attribute float size;attribute vec3 color;varying vec3 k;uniform float px;void main(){k=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(size*px/-m.z,500.);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec3 k;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(k*a,1.);}' }));
    pts.frustumCulled = false; weld(g, { skip: o => o.userData.late !== undefined }); const cr = audience(spec.spots, spec.fans); g.add(flags, pts, cr.g); built[name] = { g, crowd: cr };
  }
  here = name; built[name].g.visible = true; crowd = built[name].crowd; lamps.forEach(l => l.color.set(spec.lamp)); $('tag').textContent = spec.tag || 'Badminton ' + spec.where;
}
const moon = [scene.getObjectByName('moon'), scene.getObjectByName('moonglow')], MOON = { title: [6.4, 8.6, -30], play: [4.2, 11.5, -30], over: [-6, 9, -30] };
const rigs = { raka: new Rig('raka'), sari: new Rig('sari') }; for (const k in FOES) rigs[k] = new Rig(k);
for (const k of ['raka', 'sari']) rigs[k + '2'] = new Rig(k, { tint: C.blue }); // a friend wears blue
let rt = rigs.rt;
for (const k in rigs) scene.add(rigs[k].g);
for (const k in FOES) rigs[k].g.scale.setScalar(k === 'ningsih' || k === 'jamu' || LOOK[k]?.fem ? 1.03 : 1.08);
function setFoe(k, friend, s = level) { fk = friend ? 'friend' : k; rt = rigs[friend ? friend.av + '2' : k]; FN = friend ? friend.name : FOES[k].short; LV = friend ? { ...LEVEL.sedang, speed: 4.4 } : tune(s, k); }
let spot = OPEN.includes(store.get('place')) ? store.get('place') : 'gang'; dress('gang'); // spot: the player's own choice; the competition picks its own

const stands = new T.Group(); for (const [x, c] of [[-.7, C.blue], [.7, C.yellow]]) { mesh(new T.CylinderGeometry(.55, .6, .14, 40), C.white, [x, .07, 2.6], stands); mesh(new T.CylinderGeometry(.56, .56, .03, 40), c, [x, .13, 2.6], stands); } weld(stands);
const podium = new T.Group(); mesh(new T.CylinderGeometry(.68, .76, .5, 48), C.white, [0, .25, 2.6], podium); mesh(new T.CylinderGeometry(.69, .69, .06, 48), C.yellow, [0, .49, 2.6], podium); weld(podium);
const cup = trophy(); weld(cup); cup.scale.setScalar(1.15);
const cock = shuttle(1.75); weld(cock);
const disc = (r0, r1, c, o) => { const m = new T.Mesh(r0 ? new T.RingGeometry(r0, r1, 44) : new T.CircleGeometry(r1, 32), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .022; return m; };
const mark = new T.Group(); mark.add(disc(.34, .42, 0xffffff, .95), disc(0, .15, 0xffffff, .95)); const blob = disc(0, .13, 0x05251a, .5);
const ring = new T.Mesh(new T.RingGeometry(.9, 1, 48), new T.MeshBasicMaterial({ color: C.yellow, transparent: true, depthTest: false })); ring.renderOrder = 9;
const TR = 16, trail = new T.InstancedMesh(new T.SphereGeometry(.05, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 }), TR), trailAt = []; trail.frustumCulled = false;
const CN = 110, conf = new T.InstancedMesh(new T.PlaneGeometry(.075, .12), new T.MeshBasicMaterial({ side: T.DoubleSide }), CN), confAt = []; conf.frustumCulled = false;
for (let i = 0; i < CN; i++) { conf.setColorAt(i, new T.Color([C.red, C.white, C.yellow, C.mint, C.blue][i % 5])); confAt.push({ x: Math.random() * 5 - 2.5, y: Math.random() * 4, z: .6 + Math.random() * 3.6, r: Math.random() * 6, s: .6 + Math.random() * .7 }); }
const bike = cyclist(); bike.g.scale.setScalar(1.12);
const cart = greengrocer(); const tot = new Rig('balita', { noRacket: 1, headScale: 1.22 }); tot.g.scale.setScalar(.76); const toy = ball(.2);
scene.add(stands, podium, cup, cock, mark, blob, ring, trail, conf, bike.g, cart.g, tot.g, toy);

// sparks, a shock ring and the stars around a dizzy head
const SN = 64, sparks = new T.InstancedMesh(new T.SphereGeometry(.05, 6, 5), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), SN), sparkAt = Array.from({ length: SN }, () => ({ life: 0 })); sparks.frustumCulled = false;
for (let i = 0; i < SN; i++) sparks.setColorAt(i, new T.Color([0xffd25e, 0xff8a2a, 0xffffff, 0xff5a2a][i % 4])); let sparkI = 0;
const shock = disc(.8, 1, 0xffe9a8, .9), stars = new T.Group(); for (let i = 0; i < 4; i++) { const m = new T.Mesh(new T.OctahedronGeometry(.085), new T.MeshBasicMaterial({ color: C.yellow })); m.position.set(Math.cos(i * 1.571) * .42, 0, Math.sin(i * 1.571) * .42); stars.add(m); }
shock.visible = stars.visible = false; scene.add(sparks, shock, stars); let shockT = 9;
function burst(p, n, v) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random(), s = sparkAt[sparkI++ % SN]; Object.assign(s, { x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * v * (.3 + u), vy: v * (.3 + Math.random() * .9), vz: Math.sin(a) * v * (.3 + u), life: .35 + Math.random() * .45 }); } }

/* ---------- camera ---------- */
const cam = new T.PerspectiveCamera(50, 1, .1, 90), VIEW = { title: [41, [0, 1.5, 10.4], [0, 1.62, 0]], pick: [45, [0, 1.85, 10.4], [0, .55, 2.6]], play: [57, [0, 4, 10], [0, 1.25, -.6]], over: [43, [0, 1.8, 10.4], [0, 1.42, 2]] };
let view = 'title', shake = 0, camX = 0, ratio = Math.min(devicePixelRatio || 1, 2);
function size() {
  const w = innerWidth, h = innerHeight, a = w / h, half = Math.tan(VIEW[view][0] * Math.PI / 360);
  R.setPixelRatio(ratio); R.setSize(w, h, false); cam.aspect = a;
  cam.fov = 2 * Math.atan(Math.max(half * .462 / a, half * .8)) * 180 / Math.PI; if (view === 'over' && h < 760) { cam.fov *= 1.12; cam.setViewOffset(w, h, 0, h * .045, w, h); } else cam.clearViewOffset(); cam.updateProjectionMatrix();
  pxU.value = h * ratio * .5 * cam.projectionMatrix.elements[5];
}
addEventListener('resize', () => { size(); if (screen === 'over') scene.background = poster(S.score[0] > S.score[1]); });

/* ---------- screens ---------- */
let who = store.get('who') === 'raka' ? 'raka' : 'sari', screen = 'title', quiet = store.get('quiet') === '1', paused = false;
mute(quiet);
const night = scene.background; let sheetT = null;
function poster(win) {
  const w = Math.min(1024, innerWidth), h = Math.round(w * innerHeight / innerWidth), c = document.createElement('canvas'), g = c.getContext('2d'), x = w / 2, y = h * (innerHeight < 760 ? .43 : .47), r = Math.min(w * .4, h * .24); c.width = w; c.height = h;
  g.fillStyle = win ? '#e2332b' : '#1e3f68'; g.fillRect(0, 0, w, h); g.fillStyle = win ? '#c6231f' : '#17335a'; for (let i = 0; i < 18; i++) { const a = .08 + i * Math.PI / 9, R0 = w + h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R0, y + Math.sin(a) * R0); g.lineTo(x + Math.cos(a + Math.PI / 18) * R0, y + Math.sin(a + Math.PI / 18) * R0); g.fill(); }
  for (const [k, col] of [[1, win ? '#ffc629' : '#2c5a92'], [.87, win ? '#ffd75e' : '#356aa8']]) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.fill(); }
  sheetT?.dispose(); sheetT = new T.CanvasTexture(c); sheetT.colorSpace = T.SRGBColorSpace; return sheetT;
}
function show(name) {
  screen = name; document.body.dataset.online = mode === 'net' ? '1' : ''; document.body.dataset.screen = name; if (name === 'title') dress('gang'); else if (name === 'pick') dress(mode === 'cup' ? 'gang' : spot); /* home is always the alley */ view = { pick: 'pick', play: 'play', over: 'over' }[name] || 'title'; size();
  const V = (o, on) => { o.visible = on; };
  built[here].g.visible = view !== 'over'; scene.background = view === 'over' ? poster(S.score[0] > S.score[1]) : night; // results are a poster: rays and a big moon
  moon.forEach(m => { m.visible = view !== 'over' && !!MOON[view]; if (MOON[view]) m.position.set(...MOON[view]); }); V(net, name === 'play'); V(stands, name === 'pick'); V(podium, name === 'over'); V(cup, name === 'over'); V(conf, name === 'over' && S.score[0] > S.score[1]);
  for (const o of [mark, ring, blob, trail, bike.g, cart.g, tot.g, toy]) V(o, false); V(cock, view === 'title');
  const put = (r, x, y, z, yaw, mode) => { r.g.visible = true; r.g.position.set(x, y, z); r.g.rotation.set(0, yaw, 0); r.run = 0; r.sw = null; r.look = { x: 0, y: 0 }; r.stand(mode); r.snap(); };
  for (const k in rigs) rigs[k].g.visible = false;
  if (view === 'title') { put(rigs.sari, .42, .62, 2.9, -.12, 'smashy'); rigs.sari.g.rotation.z = -.08; put(rigs.raka, -.78, 0, 2, .22, 'ready'); cock.position.set(-.62, 2.45, 3.2); cock.rotation.set(.5, 0, -1); }
  if (name === 'pick') { put(rigs.raka, -.7, .14, 2.6, .12, 'proud'); put(rigs.sari, .7, .14, 2.6, -.12, 'proud'); choose(who); }
  if (name === 'over') { const w = S.score[0] > S.score[1], a = rigs[who], b = rigs[who === 'sari' ? 'raka' : 'sari']; if (w) { put(a, 0, .52, 2.6, -.05, 'champ'); put(b, -1.12, 0, 1, .3, 'cheer'); put(rt, 1.14, 0, 1, -.3, 'proud'); } else { put(rt, 0, .52, 2.6, .05, 'champ'); put(a, -1.12, 0, 1, .3, 'sad'); put(b, 1.14, 0, 1, -.3, 'sad'); } }
  tr = null; close = 0; stars.visible = shock.visible = false; document.body.classList.remove('fx'); moon[0].scale.setScalar(1); if (name !== 'play') music.play(false);
  camX = 0; const f = { title: 'go', pick: 'use', how: 'howok', over: 'again', foes: 'f-' + (RIVALS.includes(fk) ? fk : 'rt'), cup: 'cupgo', tour: 't-' + tourAt() }[name]; if (f && canFocus) $(f).focus({ preventScroll: true });
}
let canFocus = false;
function choose(k) { who = k; store.set('who', k); for (const n of ['raka', 'sari']) { $('p-' + n).setAttribute('aria-pressed', n === k); rigs[n].stand(n === k ? 'cheer' : 'proud'); } if (document.activeElement !== $('name')) $('name').value = NAME[k]; names(); }
function names() { for (const n of ['raka', 'sari']) $('b-' + n).textContent = NAME[n]; $('n-me').textContent = NAME[who]; }
const HINT = { santai: 'Buat pemanasan. Lawan masih ngantuk.', sedang: 'Lawan mulai serius dan punya jurus.', jago: 'Lawan nggak kasih ampun.' };
function setLevel(k) { level = k; if (FOES[fk] && mode !== 'cup') LV = tune(k, fk); store.set('level', k); for (const n in LEVEL) $('l-' + n).setAttribute('aria-pressed', n === k); $('l-hint').textContent = HINT[k]; }

/* ---------- the competition: eight levels from the RT to the world, two chances in each ---------- */
let cupRun = null, top = clamp(parseInt(store.get('top')) || 0, 0, TOUR.length); // top: how many levels are won
try { const c = JSON.parse(store.get('cup')); if (c && c.lives > 0) { const t = Number.isInteger(c.t) ? c.t : 0; if (!Number.isInteger(c.t) && store.get('champ')) top = Math.max(top, 1); if (TOUR[t]?.rounds[c.r] && t <= top) cupRun = { t, r: c.r, lives: Math.min(2, c.lives), fails: c.fails || 0 }; } } catch { /* nothing saved yet */ }
if (store.get('champ') && !top) top = 1; // won the first version's cup
const saveCup = () => { store.set('cup', JSON.stringify(cupRun)); store.set('top', top); };
const tourAt = () => cupRun ? cupRun.t : Math.min(top, TOUR.length - 1);
const LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>', CUP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 3h10v2h4v2a5 5 0 0 1-5 5 5 5 0 0 1-3 2v3h4v4H7v-4h4v-3a5 5 0 0 1-3-2 5 5 0 0 1-5-5V5h4zM5 7a3 3 0 0 0 2 2.700V7zm12 2.700A3 3 0 0 0 19 7h-2z"/></svg>';
function tourScreen() {
  mode = 'cup'; const at = tourAt();
  $('levels').replaceChildren(...TOUR.map((t, i) => {
    const b = document.createElement('button'), m = document.createElement('i'), box = document.createElement('span'), n = document.createElement('b'), e = document.createElement('em'), open = i <= top; b.id = 't-' + i; b.disabled = !open; b.className = i < top ? 'done' : i === at ? 'now' : open ? '' : 'later'; if (i === at) b.classList.add('here');
    if (!open) m.innerHTML = LOCK; else if (i < top) m.innerHTML = CUP; else m.textContent = i + 1; n.textContent = t.name; box.append(n, t.title); e.textContent = !open ? `Juarai ${TOUR[i - 1].name} dulu` : cupRun?.t === i ? `Lanjut ${t.rounds[cupRun.r][1].toLowerCase()}` : i < top ? 'Juara! Main lagi?' : `${t.rounds.length} pertandingan`; box.append(e); b.append(m, box);
    b.addEventListener('click', () => { canFocus = true; wake(); play.tap(); if (cupRun?.t !== i) cupRun = { t: i, r: 0, lives: 2, fails: 0 }; cupScreen(); }); return b; }));
  show('tour'); const l = $('levels'), h = $('t-' + at); l.scrollTop = Math.max(0, h.offsetTop - l.offsetTop - l.clientHeight / 2 + h.offsetHeight / 2);
}
function cupScreen() {
  saveCup(); const T0 = TOUR[cupRun.t]; J('cupname', T0.title); $('rounds').replaceChildren(...T0.rounds.map(([k, title, prize, to, at], i) => {
    const li = document.createElement('li'), im = new Image(), box = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'), e = document.createElement('em');
    li.className = i < cupRun.r ? 'done' : i === cupRun.r ? 'now' : 'later'; im.src = `foe-${k}.webp`; im.alt = ''; b.textContent = FOES[k].name; s.textContent = `${title} ${PLACES[at].where}, sampai ${to}`; e.textContent = i < cupRun.r ? 'Menang' : prize; box.append(b, s, e); li.append(im, box); return li; }));
  $('lives').textContent = `Tingkat ${T0.name}. Kesempatan kalah: ${cupRun.lives - 1}`; $('cupgo').textContent = 'Lawan ' + FOES[T0.rounds[cupRun.r][0]].short; $('cupnew').hidden = !cupRun.r && cupRun.lives === 2; show('cup');
}

/* ---------- match ---------- */
const KIDS = ['bike', 'tot', 'sayur']; // who may cross the court, in turn
const S = { score: [0, 0], server: 0, wind: 0, phase: 'idle', t: 0, rally: 0, best: 0, points: 0, gaya: 0, tricks: 0, to: 7, sinceKid: 0, nextKid: KIDS[Math.random() * 3 | 0] };
const me = { x: 0, z: 3.2 }, foe = { x: 0, z: -3.2 };
let f = null, ft = 0, mine = null, his = null, shot = null, coach = 0, kid = null, slow = 1, slowTo = 1, slowFor = 0, msgT = 0, tipT = 0, after = null, dead = null, tr = null, close = 0, hops = 0, verdict = null, held0 = 0;
const learned = () => coach >= 3;

const table = matchBoard($('over').querySelector('.foot')); let hard = 0; // no points for matches with a friend
function start(keep) {
  mode === 'net' ? table.hide() : table.start(); hard = mode === 'cup' ? Math.max(0, TOUR[cupRun.t].rounds[cupRun.r][5] - Math.min(cupRun.fails || 0, 4) * .07) : ['santai', 'sedang', 'jago'].indexOf(level);
  if (!keep) { Object.assign(S, { score: [0, 0], server: 0, best: 0, points: 0, sinceKid: 0, gaya: 0, tricks: 0, to: CMS.points }); if (mode === 'cup') { const [k, , , to, at, s] = TOUR[cupRun.t].rounds[cupRun.r]; setFoe(k, null, Math.max(0, s - Math.min(cupRun.fails || 0, 4) * .07)); S.to = to; dress(at); } else if (mode === 'quick') { setFoe(FOES[fk] ? fk : 'rt'); dress(spot); } }
  stats.start({ mode, place: here, foe: mode === 'net' ? undefined : fk, level: mode === 'quick' ? level : undefined, tier: mode === 'cup' ? cupRun.t : undefined, final: mode === 'cup' && cupRun.r === TOUR[cupRun.t].rounds.length - 1, who, guest: mode === 'net' && !link?.host });
  coach = mode === 'net' || store.get('knows') === '1' ? 3 : 0; kid = null; verdict = null; show('play'); $('n-me').textContent = NAME[who]; $('n-rt').textContent = FN; paint();
  Object.assign(me, { x: 0, z: 3.2, sw: null }); Object.assign(foe, { x: 0, z: -3.2, sw: null });
  rigs[who].g.visible = rt.g.visible = true; if (mode !== 'net') ready(); else S.phase = 'idle';
}
function paint() { for (const [id, v] of [['s-me', S.score[0]], ['s-rt', S.score[1]]]) { const e = $(id), up = v > Number(e.textContent); e.classList.remove('naik'); if (up) { void e.offsetWidth; e.classList.add('naik'); } e.textContent = v; } $('serve-me').hidden = S.server !== 0; $('serve-rt').hidden = S.server !== 1; }
function say(t, tone = '') { const m = $('msg'); J('msg', t); m.className = 'judul'; void m.offsetWidth; m.className = 'judul show ' + tone + (t.length > 14 ? ' panjang' : ''); msgT = tone === 'mega' ? 1.5 : 1.15; }
function gaya(v) { const was = S.gaya; S.gaya = clamp(v, 0, 1); $('g-bar').style.width = S.gaya * 100 + '%'; $('gaya').classList.toggle('full', S.gaya >= 1); if (S.gaya >= 1 && was < 1) { play.ting(); $('live').textContent = 'Gaya penuh'; if ((gaya.told = (gaya.told || 0) + 1) < 3) tip('Gaya penuh! Pukulan berikutnya jadi jurus', 2.6); } }
function tip(t, hold = 2.4) { const m = $('tip'); if (m.textContent !== t) m.textContent = t; m.classList.add('show'); tipT = hold; }
function ready(w0) {
  S.phase = 'ready'; S.t = 0; S.rally = 0; S.rtTrick = false; f = mine = his = shot = dead = tr = null; me.air = foe.air = me.style = null; me.dizzy = foe.dizzy = 0; stars.visible = false; document.body.classList.remove('fx'); gaya(S.gaya); music.play(true, Math.max(...S.score) === S.to - 1 ? 1.11 : 1); verdict = null; held0 = 0; S.wind = w0 ?? (S.points ? newWind() : 0); windU.value = S.wind; trailAt.length = 0;
  const w = Math.abs(S.wind); $('wind').className = w ? '' : 'still'; $('w-txt').textContent = !w ? 'Tidak ada angin' : `${w > .8 ? 'Kencang' : 'Angin'} ke ${S.wind > 0 ? 'kanan' : 'kiri'}`; $('w-ico').style.transform = S.wind < 0 ? 'scaleX(-1)' : '';
  paint(); if (S.server === 0) tip('Geser ke atas untuk servis', 99); else tip(`${FN} servis. Siap-siap!`, 1.6);
}
function launch(nf, sound, quietly) {
  f = nf; ft = 0; shot = null; mine = his = null; verdict = null; held0 = 0; S.phase = 'rally'; S.rally++; trailAt.length = 0; if (sound) play[sound](); if (S.rally >= 8) crowd.cheer(.4);
  if (f.by === 1) { mine = f.trick ? trickMeet(f, 1, REACH) : meet(f, 1, me, 4.4, .08, 2.25, REACH); if (f.out && f.net === null) tip('Kayaknya keluar, biarkan saja', 1.3); }
  else {
    his = f.trick ? trickMeet(f, -1, REACH) : meet(f, -1, foe, LV.speed, LV.react + (f.type === 'smash' ? .08 : 0), LV.high, REACH);
    if (his) { if (f.out) his.leave = true; else if (mode !== 'net') his.miss = rtMisses(LV, f, his, f.q, S.rally, S.score[1] - S.score[0]); }
    if (mode === 'net' && !quietly) link?.send({ t: 'hit', a: f.args, q: f.q, b: [me.x, me.z] });
  }
}
function serve() {
  const p = racketAt(me, 1, 1.05); const nf = playerShot('lob', serve.side || 0, 'good', p, S.wind); nf.q = 'good'; me.sw = { t: 0, y: 1.05, done: true }; launch(nf, 'hit'); if (!learned()) tip('Lingkaran mengecil = saatnya pukul', 3); else $('tip').classList.remove('show'); maybeKid();
}
const racketAt = (b, side, y) => ({ x: b.x + REACH.x * side, y, z: b.z - REACH.z * side });

function swipe(kind, side) {
  if (paused || screen !== 'play') return;
  if (S.phase === 'ready' && S.server === 0 && S.t > .25) { serve.side = clamp(side, -.8, .8); return serve(); }
  if (S.phase !== 'rally' || !f || f.by !== 1 || shot || !mine) return;
  const d = mine.t - ft;
  if (d > .8) { tip('Sabar, tunggu lingkarannya', 1); return; }
  if (d < -.3) return;
  const q = Math.abs(d) <= LV.win.perfect ? 'perfect' : Math.abs(d) <= LV.win.good ? 'good' : 'weak';
  shot = { kind, side: clamp(side, -1, 1), q, at: d > .06 ? mine.t : ft + .05 }; me.sw = { t: ft - shot.at, y: f.at(shot.at).y, jump: kind === 'smash' && f.at(shot.at).y > 1.5 };
}
function strike() {
  const p = f.at(shot.at), gap = Math.hypot(me.x - mine.body.x, me.z - mine.body.z);
  if (p.y < .16 || gap > .75) { play.whiff(); shot = { ...shot, at: 99, gone: true }; return; }
  if (S.gaya >= 1) { gaya(0); S.tricks++; return trick(1, { smash: 'smash', drop: 'net', lob: 'moon' }[shot.kind], p, shot.side); }
  gaya(S.gaya + { perfect: .25, good: .11, weak: 0 }[shot.q]);
  const nf = playerShot(shot.kind, shot.side, shot.q, p, S.wind), q = shot.q, hard = nf.type === 'smash'; nf.q = q;
  if (hard) { say(q === 'perfect' ? 'SMASH!' : 'Smash!', 'hot'); if (!calmMotion.matches) { shake = q === 'perfect' ? .16 : .08; if (q === 'perfect' && mode !== 'net') { slowTo = .3; slowFor = .16; } } navigator.vibrate?.(q === 'perfect' ? 30 : 15); }
  else if (q === 'perfect' && Math.random() < .5 && !calmMotion.matches) { me.style = { t: 0, flip: Math.random() < .5 }; say(me.style.flip ? 'Salto!' : 'Gaya muter!'); crowd.cheer(.6); } else if (q === 'perfect') say('Pas banget!'); else if (q === 'weak') say('Kecepetan', 'dim');
  if (!learned()) { coach++; if (coach === 1) tip('Kok tinggi? Geser ke bawah: smash', 3.4); if (coach === 2) tip('Ketuk layar: drop shot pendek', 3.4); if (coach === 3) store.set('knows', '1'); }
  launch(nf, hard ? 'smash' : 'hit');
}
function rtStrike() {
  if (his.leave) return; if (his.miss) { play.whiff(); his.done = true; return; }
  if (f.trick) { say('Kok bisa?!'); play.ooh(); }
  else if (!kid && S.rally >= 4 && !S.rtTrick && his.p.y > 1.4 && Math.random() < LV.trick) { S.rtTrick = true; const m = Object.keys(FOES[fk].moves); return trick(-1, m[Math.random() * m.length | 0], his.p, (me.x > 0 ? 1 : -1) * Math.random()); }
  launch(rtShot(LV, his.p, me, S.wind, S.rally, !!kid), 'hit');
}
/* ---------- trick shots: a short show, then a very silly flight ---------- */
const SHOW = { smash: ['Super smash!', 1.02, 3.2], net: ['Net ajaib!', .8, 1.3], moon: ['Lob ke bulan!', .8, 1.6] };
function trick(side, kind, p, aim, rv = Math.random()) {
  S.phase = 'trick'; tr = { side, kind, t: 0, p, aim, rv, len: SHOW[kind][1], y: SHOW[kind][2] }; mine = his = shot = null; mark.visible = ring.visible = false; trailAt.length = 0; $('tip').classList.remove('show');
  say(side > 0 || mode === 'net' ? SHOW[kind][0] : FOES[fk].moves[kind], side > 0 ? 'mega' : 'mega bad'); if (side > 0 && mode === 'net') link?.send({ t: 'trk', k: kind, p, aim, rv, b: [me.x, me.z] }); $('live').textContent = $('msg').textContent; document.body.classList.add('fx'); play.charge(); music.duck(1.6); crowd.cheer(.85);
  const b = side > 0 ? me : foe; b.sw = b.style = null; navigator.vibrate?.(40);
}
function trickStep(dt) {
  mark.visible = ring.visible = false;
  tr.t += dt; const s = tr.side, b = s > 0 ? me : foe, r = s > 0 ? rigs[who] : rt, k = Math.min(1, tr.t / tr.len), e = k * k * (3 - 2 * k), base = s > 0 ? Math.PI : 0, big = tr.kind === 'smash', to = racketAt(b, s, tr.y), z = r.g.scale.y;
  s > 0 ? walk(foe, rt, foe, 3, dt, 0) : walk(me, rigs[who], me, 3, dt, Math.PI); (s > 0 ? rt : rigs[who]).stand('stop');
  const j = big ? 1.15 * (1 - Math.pow(1 - Math.max(0, (k - .15) / .85), 2.4)) : Math.sin(k * Math.PI) * .18, spin = calmMotion.matches ? 0 : Math.min(1, k / .8); r.run = 0;
  r.g.position.set(b.x, j, b.z); r.g.rotation.set(0, base + (spin * spin * (3 - 2 * spin)) * Math.PI * (big ? 4 : 2), 0);
  if (big) cock.position.set(tr.p.x + (to.x - tr.p.x) * e, tr.p.y + (tr.y - tr.p.y) * e + Math.sin(k * Math.PI) * .5, tr.p.z + (to.z - tr.p.z) * e);
  else { const a = Math.atan2(to.z - b.z, to.x - b.x) + k * Math.PI * 4, q = Math.min(1, k * 4), R0 = Math.hypot(to.x - b.x, to.z - b.z); cock.position.set(tr.p.x + (b.x + Math.cos(a) * R0 - tr.p.x) * q, tr.p.y + (tr.y + Math.sin(k * 12) * .25 * (1 - k) - tr.p.y) * q, tr.p.z + (b.z + Math.sin(a) * R0 - tr.p.z) * q); }
  cock.rotation.set(k * 9, 0, k * 14); blob.position.set(cock.position.x, .021, cock.position.z); trailAt.unshift([cock.position.x, cock.position.y, cock.position.z]); if (trailAt.length > TR * 2) trailAt.length = TR * 2;
  if (Math.random() < .5) burst(cock.position, 1, 1.2);
  r.stand(big ? 'smashy' : 'cheer'); if (k > .66) { _c.set(-REACH.x / z, (tr.y - j) / z, REACH.z / z); _dr.set(-.2, 1, .25).normalize(); r.swing(_c, _dr, (k - .66) / .34 * .5, true); }
  if (k < 1) return;
  const { kind, aim, rv } = tr; tr = null; document.body.classList.remove('fx'); hops = 0; b.sw = { t: 0, y: tr0(big, j) }; if (big) b.air = { t: 0, h: j };
  let nf; if (s > 0) nf = trickShot(kind, to, aim, rv, mode === 'net' ? 34 : 44); else if (mode === 'net') nf = mirror(trickShot(kind, turn(to), aim, rv, 34)); else if (big) { nf = fly(to, { x: -aim * 1.7, z: 3.6 }, 'smash', 0, { v: LV.v + 5 }); nf.hot = true; } else nf = mirror(trickShot(kind, turn(to), aim, rv));
  nf.q = 'perfect'; launch(nf, big ? 'boom' : 'hit', true); burst(to, 22, 4.5); if (big && !calmMotion.matches) { shake = .26; if (mode !== 'net') { slowTo = .32; slowFor = .22; } } if (s < 0) tip(kind === 'moon' ? 'Lihat ke atas, tunggu koknya turun' : 'Tahan! Pukul pas lingkarannya', kind === 'moon' ? 2.2 : 1.4);
}
const tr0 = (big, j) => big ? 2.05 + j : 1.4;
function flightShow(p, dt) { // extras while a trick shot is in the air
  if (f.trick === 'net' && ft > f.dance[0]) { const h = Math.floor((ft - f.dance[0]) / (f.dance[1] - f.dance[0]) * 4 + 1); if (h > hops && h < 6) { hops = h; play.tick(h); burst(p, 5, 1.6); crowd.cheer(.6); } }
  if (f.trick === 'moon') { const up = ft > f.away[0]; if (up && !hops) { hops = 1; play.ting(); crowd.cheer(.8); } if (ft > f.away[1] && hops === 1) { hops = 2; play.fall(); say('Awas di atas!'); }  moon[0].scale.setScalar(up && ft < f.away[1] ? 1 + Math.sin((ft - f.away[0]) / (f.away[1] - f.away[0]) * Math.PI) * .28 : 1); }
  if ((f.trick || f.hot) && f.trick !== 'net' && p.y < 20 && Math.random() < dt * 45) burst(p, 1, .8);
}
function impact(p) { play.boom(); burst({ ...p, y: .1 }, 34, 5); shock.position.set(p.x, .03, p.z); shockT = 0; if (!calmMotion.matches) shake = .3; navigator.vibrate?.([40, 30, 60]); }

function point(w, text) {
  if (mode === 'net' && f && f.by === 1) link?.send({ t: 'end', me: w === 0 });
  S.phase = 'point'; S.t = 0; S.best = Math.max(S.best, S.rally); S.score[w]++; S.server = w; S.points++; S.sinceKid++; after = null;
  say(text, w ? 'bad' : 'good'); w ? play.lose() : (play.win(), play.clap(), gaya(S.gaya + .06)); crowd.cheer(w ? .55 : 1.15); paint(); $('live').textContent = `${text} ${NAME[who]} ${S.score[0]}, ${FN} ${S.score[1]}`;
  rigs[who].stand(w ? 'sad' : 'cheer'); rt.stand(w ? 'cheer' : 'sad'); mine = his = shot = null; if (S.score[w] === S.to - 1 && S.score[1 - w] < S.to) after = 'Match point!';
}
function finish() {
  stats.end({ result: S.score[0] > S.score[1] ? 'win' : 'lose', me: S.score[0], opp: S.score[1], rally: S.best, tricks: S.tricks });
  const w = S.score[0] > S.score[1], lines = (a, b) => { J('head', a + '\n' + b); $('head').classList.toggle('long', Math.max(a.length, b.length) > 8); $('head').classList.toggle('kalah', !w); }; show('over'); let info = mode === 'net' ? 'Main bareng teman' : `${PLACES[here].name}, level ${level}`, next = mode === 'net' ? 'Tanding ulang' : 'Main lagi';
  w ? lines('Juara', 'Gang!') : S.score[1] - S.score[0] <= 3 ? lines('Kalah', 'tipis!') : lines(FN, 'menang!');
  if (mode === 'cup') {
    const c = TOUR[cupRun.t], [, title, prize] = c.rounds[cupRun.r];
    if (w) {
      cupRun.r++; cupRun.fails = 0; info = 'Hadiah: ' + prize;
      if (cupRun.r === c.rounds.length) { const fresh = cupRun.t === top, last = cupRun.t === TOUR.length - 1; top = Math.max(top, cupRun.t + 1); lines('Juara', c.win); cupRun = null; info = !fresh ? `${c.trophy} aman di tanganmu` : last ? 'Dari gang sampai juara dunia' : `Tingkat ${TOUR[top].name} terbuka`; next = last ? 'Lihat kejuaraan' : fresh ? 'Naik tingkat' : 'Lihat kejuaraan'; }
      else { lines('Lolos', c.rounds[cupRun.r][1] === 'Final' ? 'ke final!' : 'babak ini!'); next = 'Babak berikutnya'; }
    } else { cupRun.lives--; cupRun.fails = (cupRun.fails || 0) + 1; if (cupRun.lives) { info = 'Masih ada satu kesempatan'; next = 'Coba lagi'; } else { lines('Belum', 'rezeki!'); info = `Terhenti di ${title.toLowerCase()} ${c.name}`; cupRun = { t: cupRun.t, r: 0, lives: 2, fails: cupRun.fails }; next = 'Ulang tingkat ini'; } }
    saveCup();
  }
  $('r-name').textContent = `${NAME[who]} lawan ${FN}`; $('r-score').textContent = `${S.score[0]} - ${S.score[1]}`; $('r-best').textContent = `${info}. Reli terpanjang ${S.best}, jurus ${S.tricks}`; $('again').textContent = next; $('again').disabled = false; $('swap').textContent = mode === 'quick' ? 'Ganti lawan' : 'Ganti pemain'; $('swap').hidden = mode === 'net'; again0 = again1 = false;
  crowd.cheer(3); if (w) play.clap(); $('live').textContent = `${w ? 'Kamu menang' : FN + ' menang'} ${S.score[0]} lawan ${S.score[1]}`; w ? play.champ() : play.lose();
  if (mode !== 'net') table.finish(matchPoints({ win: w, share: S.score[0] / S.to, lost: S.score[1] / S.to, rally: S.best, tricks: S.tricks, foe: (FOES[fk].stars - 1) / 4, level: hard }));
}

/* ---------- a friend online. Each phone decides the shots that land on its own side; the host keeps the score ---------- */
let again0 = false, again1 = false;
function nextRally() { const w = S.points ? newWind() : 0; link.send({ t: 'rdy', sc: S.score, sv: S.server, w, pl: here }); ready(w); }
function meetFriend(p) { mode = 'net'; setFoe(null, p); $('live').textContent = p.name + ' masuk'; if (link.host) { dress(spot); start(); nextRally(); } else linkSay(`Ketemu ${p.name}! Siap-siap…`); }
function rematch() { if (again0 && again1 && link?.host) { start(); nextRally(); } }
function friendGone(had) { quitMatch(); link = null; if (mode !== 'net') return; if (screen === 'link' || had) { paused = false; $('menu').hidden = true; linkScreen(); linkSay(had ? 'Temanmu keluar dari permainan.' : 'Sambungan terputus. Coba lagi.'); } }
function hang() { if (!link) return; const l = link; link = null; l.send({ t: 'bye' }); setTimeout(() => l.leave(), 250); }
const whole = (v, n) => Math.max(0, Math.min(n, Math.round(Number(v)) || 0));
function hear() { while (link && link.queue.length && take(link.queue[0])) link?.queue.shift(); }
function take(e) { // true when dealt with, false to try again next frame
  const mineOut = S.phase === 'rally' && f && f.by === 0, serveIn = S.phase === 'ready' && S.server === 1, side = b => { foe.x = clamp(-Number(b?.[0]) || 0, -2.6, 2.6); foe.z = clamp(-Number(b?.[1]) || -3, -5.4, -.75); };
  if (e.t === 'bye') { link.lost(); return true; }
  if (e.t === 'again') { again1 = true; if (screen === 'over' && !again0) $('r-best').textContent = `${FN} ngajak tanding ulang`; rematch(); return true; }
  if (e.t === 'rdy' && !link.host) { if (Object.hasOwn(PLACES, e.pl)) dress(e.pl); if (screen !== 'play') start(); S.score = [whole(e.sc?.[1], 21), whole(e.sc?.[0], 21)]; S.points = S.score[0] + S.score[1]; S.server = e.sv === 1 ? 0 : 1; ready(-clamp(Number(e.w) || 0, -1.2, 1.2) || 0); return true; }
  if (e.t === 'over' && !link.host) { S.score = [whole(e.sc?.[1], 21), whole(e.sc?.[0], 21)]; finish(); return true; }
  if (screen !== 'play') return true;
  if (e.t === 'kid') { kidIn(KIDS.includes(e.k) ? e.k : 'tot', e.sg === 1 ? -1 : 1, Number(e.s) || 1); return true; }
  if (S.phase === 'trick') return false;
  if (e.t === 'hit' && (mineOut || serveIn)) { side(e.b); const nf = mirror(rebuild(e.a)); nf.q = 'good'; foe.sw = { t: 0, y: clamp(nf.at(0).y, .4, 2.3), jump: nf.type === 'smash' }; if (f?.trick && mineOut) { say('Kok bisa?!'); play.ooh(); moon[0].scale.setScalar(1); } launch(nf, nf.type === 'smash' ? 'smash' : 'hit'); if (serveIn) maybeKid(); }
  else if (e.t === 'trk' && mineOut) { side(e.b); const p = turn({ x: clamp(Number(e.p?.x) || 0, -4, 4), y: clamp(Number(e.p?.y) || 1, .1, 4), z: clamp(Number(e.p?.z) || 3, 0, 7) }); trick(-1, SHOW[e.k] ? e.k : 'smash', p, clamp(Number(e.aim) || 0, -1, 1), clamp(Number(e.rv) || 0, 0, 1)); }
  else if (e.t === 'end' && mineOut) verdict = { w: e.me ? 1 : 0 };
  else if (e.t === 'let' && mineOut) replay(f.at(ft));
  return true;
}

/* ---------- kids on the court ---------- */
function maybeKid() { if (!CMS.kids || mode === 'net' && !link?.host) return; if (!kid && S.points >= (learned() ? 1 : 2) && (S.sinceKid >= 2 || !maybeKid.seen)) { const k = S.nextKid, sg = mode === 'net' && Math.random() < .5 ? -1 : 1, s = 1 + Math.random() * 1e6 | 0; S.nextKid = KIDS[(KIDS.indexOf(k) + 1) % 3]; S.sinceKid = 0; maybeKid.seen = true; if (mode === 'net') link.send({ t: 'kid', k, sg, s }); kidIn(k, sg, s); } }
function kidIn(kind, sg, seed) { let a = seed >>> 0; const rnd = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; const [sound, title, hint] = { bike: ['bell', 'Sepeda lewat!', 'Lob tinggi lewat sepedanya'], tot: ['giggle', 'Awas bocil!', 'Lob tinggi, jangan kena bocil'], sayur: ['sayur', 'Tukang sayur lewat!', 'Lob tinggi lewat gerobaknya'] }[kind]; kid = { kind, sg, rnd, t: -1.2, x: -4.7, z: 2.05, ph: 'go', pt: 0, next: 1 + rnd() }; play[sound](); $('banner').textContent = title; $('banner').classList.add('show'); setTimeout(() => $('banner').classList.remove('show'), 2300); tip(hint, 2.6); $('live').textContent = $('banner').textContent; }
const place = (o, k, s) => { o.position.set(k.x * k.sg, 0, k.z * k.sg); o.scale.setScalar(s * (k.sg > 0 ? 1 : clamp((3.4 - Math.abs(k.x)) / .5, .01, 1))); }; // on the far side they pop out of a doorway
function kidStep(dt) {
  const k = kid; if (!k) return; k.t += dt; const b = k.kind === 'bike', v = k.kind === 'sayur'; bike.g.visible = b && k.t > 0; cart.g.visible = v && k.t > 0; tot.g.visible = toy.visible = !b && !v && k.t > 0; if (k.t < 0) return;
  if (b) { const sp = 2.7; k.x += sp * dt; k.z = 2.05 - (k.x + 4.7) * .064; place(bike.g, k, 1.12); bike.g.rotation.set(0, Math.PI / 2 + .06 + (k.sg < 0 ? Math.PI : 0), Math.sin(k.t * 5) * .03); bike.step(dt, sp); bike.r.look.y = -.75 + Math.sin(k.t * 2) * .2; k.h = 2; if (k.x > 5) kid = null; }
  else if (v) { // he stops once near the middle to call out, then pushes on
    if (k.ph === 'go' && !k.n && k.x > -.9 + k.next * .5) { k.n = 1; k.ph = 'call'; k.pt = 0; play.sayur(); } if (k.ph === 'call' && (k.pt += dt) > 1.5) k.ph = 'go';
    k.v = (k.v ?? 1.9) + ((k.ph === 'call' ? 0 : 1.9) - (k.v ?? 1.9)) * Math.min(1, dt * 7); k.x += k.v * dt; k.z = 2.05 - (k.x + 4.7) * .064; place(cart.g, k, 1); if (k.sg < 0) cart.g.scale.setScalar(clamp((2.9 - Math.abs(k.x)) / .6, .01, 1));
    cart.g.rotation.set(0, Math.PI / 2 + .064 + (k.sg < 0 ? Math.PI : 0), Math.sin(k.t * 9) * .008 * k.v); cart.r.look.y = k.ph === 'call' ? -1.1 : -.6; cart.step(dt, k.v, k.ph === 'call'); if (k.x > 5.9) kid = null;
  }
  else {
    k.pt += dt; const near = Math.abs(k.x) < 2.2;
    if (k.ph === 'go' && k.pt > k.next && near && (k.n || 0) < 3) { k.n = (k.n || 0) + 1; k.pt = 0; k.ph = ['sit', 'stop', 'back'][k.rnd() * 3 | 0]; k.next = k.ph === 'sit' ? 1.7 : k.ph === 'stop' ? .9 : .8; if (k.ph === 'sit') play.giggle(); }
    else if (k.ph !== 'go' && k.pt > k.next) { k.ph = 'go'; k.pt = 0; k.next = 1 + k.rnd() * 1.2; }
    const d = k.ph === 'go' ? 1 : k.ph === 'back' ? -1 : 0, sp = 1.35 * d; k.x += sp * dt; k.z = 1.95 - (k.x + 4.7) * .05 + Math.sin(k.t * 1.3) * .12;
    k.bx ??= k.x + .8; k.bv ??= 0; if (d > 0 && k.bx - k.x < .42) { k.bv = 2.9; play.floor(); } k.bv *= Math.exp(-dt * 1.5); k.bx += k.bv * dt; toy.position.set(k.bx * k.sg, .2, (k.z + .16) * k.sg); toy.rotation.z = -k.bx / .2;
    const yaw = d > 0 ? 1.15 : d < 0 ? -1.15 : k.ph === 'sit' ? .1 : .5; k.yaw = (k.yaw ?? 1.15) + (yaw - (k.yaw ?? 1.15)) * Math.min(1, dt * 9);
    place(tot.g, k, .76); tot.g.rotation.y = k.yaw + (k.sg < 0 ? Math.PI : 0); tot.run = Math.abs(sp) * 1.5; tot.stand(k.ph === 'sit' ? 'sit' : 'toddle'); tot.update(dt); k.h = k.ph === 'sit' ? 1 : 1.42; if (k.x > 4.8) kid = null;
  }
  if (!kid) bike.g.visible = cart.g.visible = tot.g.visible = toy.visible = false;
}
function kidHit(p) {
  if (!kid || kid.t < 0 || S.phase !== 'rally' || f.trick || (mode === 'net' && f.by === 0)) return false;
  if (kid.kind === 'sayur') { const d = (p.x - kid.x * kid.sg) * kid.sg; if (d < -1.2 || d > 1.1 || Math.abs(p.z - kid.z * kid.sg) > .42 || p.y > (d < -.6 ? 1.75 : 2.05)) return false; }
  else if (Math.abs(p.x - kid.x * kid.sg) > (kid.kind === 'bike' ? .6 : .38) || Math.abs(p.z - kid.z * kid.sg) > .4 || p.y > kid.h) return false;
  if (mode === 'net') link?.send({ t: 'let' }); replay(p); return true;
}
function replay(p) { S.phase = 'let'; S.t = 0; if (kid?.kind === 'sayur') { play.plop(); cart.bump(); say('Masuk sayur, ulang!'); } else { play.boing(); play.giggle(); say('Kena bocil, ulang!'); } mine = his = shot = null; dead = { ...p, vx: (Math.random() - .5) * 1.4, vy: 2.6, vz: f.by ? -1 : 1.2 }; }

/* ---------- input ---------- */
let down = null;
const box = () => Math.min(innerWidth, 520);
canvas.addEventListener('pointerdown', e => { wake(); if (e.button) return; down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; });
addEventListener('pointermove', e => { if (!down || e.pointerId !== down.id) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) < 44) return; const n = Math.max(Math.abs(dy), 1); down = null; swipe(dy < 0 || Math.abs(dy) < 10 ? 'lob' : 'smash', clamp(dx / n / .75, -1, 1)); });
addEventListener('pointerup', e => { if (!down || e.pointerId !== down.id) return; const d = down; down = null; if (performance.now() - d.t > 450) return; const c = (e.clientX - innerWidth / 2) / (box() / 2); S.phase === 'ready' ? swipe('lob', c) : swipe('drop', c); });
addEventListener('pointercancel', () => { down = null; });
const held = {};
addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('tunes').hidden) return $('tunesok').click(); if (e.key === 'Escape' && screen === 'play') return pause(!menuUp);
  if (screen !== 'play' || menuUp) return; held[e.key] = 1; const s = held.ArrowLeft ? -.85 : held.ArrowRight ? .85 : 0, k = { ArrowUp: 'lob', ArrowDown: 'smash', ' ': 'drop' }[e.key];
  if (k && !e.repeat && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); wake(); swipe(k, s); }
});
addEventListener('keyup', e => { delete held[e.key]; });
let menuUp = false; const quitMatch = () => stats.end({ result: 'quit', me: S.score[0], opp: S.score[1], rally: S.best, tricks: S.tricks });
function pause(v) { if (screen !== 'play') return; menuUp = v; paused = v && mode !== 'net'; $('menu').hidden = !v; $('restart').hidden = mode !== 'quick'; J('m-title', mode === 'net' ? 'Menu' : 'Istirahat'); if (mode !== 'net') rest(v); if (v) $('resume').focus(); else document.activeElement?.blur(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && mode !== 'net') pause(true); });
const on = (id, fn) => $(id).addEventListener('click', () => { canFocus = true; wake(); play.tap(); fn(); });
const home = () => { quitMatch(); hang(); mode = 'quick'; setFoe(FOES[fk] ? fk : 'rt'); show('title'); };
const pickFor = m => { mode = m; $('lvl').hidden = m !== 'quick'; $('spots').hidden = m === 'cup'; $('use').textContent = m === 'quick' ? 'Pilih lawan' : m === 'cup' ? 'Lihat kejuaraan' : 'Lanjut'; show('pick'); };
on('go', () => pickFor('quick')); on('cupin', () => cupRun || top ? (mode = 'cup', tourScreen()) : pickFor('cup')); on('netin', () => pickFor('net')); on('how', () => show('how')); on('scores', () => table.show()); on('howok', () => show('title')); on('p-raka', () => choose('raka')); on('p-sari', () => choose('sari')); on('back', home);
on('foeback', () => show('pick')); on('cupback', () => tourScreen()); on('tourback', home); on('cupgo', () => { document.activeElement?.blur(); start(); }); on('cupnew', () => { cupRun = { t: cupRun.t, r: 0, lives: 2, fails: 0 }; cupScreen(); });
$('foelist').replaceChildren(...RIVALS.map(k => { const o = FOES[k]; const b = document.createElement('button'), im = new Image(), s = document.createElement('span'), n = document.createElement('b'), i = document.createElement('i'); b.id = 'f-' + k; b.style.background = o.bg; im.src = `foe-${k}.webp`; im.alt = ''; im.loading = 'lazy'; n.textContent = o.name; i.setAttribute('aria-label', `Kekuatan ${o.stars} dari 5`); for (let q = 0; q < 5; q++) { const u = document.createElement('u'); if (q < o.stars) u.className = 'on'; i.append(u); } s.append(n, o.line, i); b.append(im, s); return b; }));
for (const k of RIVALS) on('f-' + k, () => { document.activeElement?.blur(); fk = k; start(); });

/* ---------- match code ---------- */
const linkSay = t => { $('lk-msg').textContent = t; }, linkState = s => { $('link').dataset.state = s; };
let invited = own ? clean(location.hash) : ''; if (invited.length < 4) invited = '';
function linkScreen() { linkState('choose'); $('code').value = invited; if (invited) { invited = ''; history.replaceState(null, '', location.pathname); setTimeout(() => $('jn').click(), 60); } linkSay('Satu orang buat kode, satu lagi memasukkannya.'); show('link'); reachable().then(ok => { if (!ok && screen === 'link') { linkState('none'); linkSay(own ? 'Server pertandingan belum bisa dihubungi. Coba lagi sebentar.' : 'Main bareng butuh login Claude. Buka game ini dari claude.ai saat sudah masuk, lalu coba lagi.'); } }); }
const WHY = { offline: own ? 'Belum bisa tersambung. Cek internetmu, lalu coba lagi.' : 'Belum bisa tersambung. Pastikan kamu sudah login Claude.', none: 'Kode itu tidak ketemu. Cek lagi hurufnya, dan minta temanmu tetap membuka layar kodenya.', full: 'Permainan itu sudah berdua. Minta kode baru.', busy: 'Lagi ramai. Coba lagi sebentar.', left: 'Sambungan terputus. Coba lagi.' };
const fresh = () => { hang(); const l = new Link({ pair: meetFriend, away: v => { if (screen === 'play') tip(v ? `${FN} terputus. Nunggu sebentar…` : `${FN} balik lagi!`, v ? 12 : 1.5); }, lost: friendGone }); link = l; return l; };
on('mk', async () => { linkState('busy'); linkSay('Bikin kode…'); const l = fresh(); try { const c = await l.create({ name: NAME[who], av: who }); if (link !== l || l.friend) return; $('codebig').textContent = c; $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(`Tanding BulTang yuk! Kodenya ${c}. Klik: ${location.origin}${location.pathname}#${c}`); linkState('wait'); linkSay('Kirim kode ini ke temanmu. Permainan mulai begitu dia masuk.'); } catch (e) { if (link !== l) return; link = null; linkState('choose'); linkSay(WHY[e.message] || WHY.offline); } });
on('jn', async () => { const c = clean($('code').value); if (c.length < 4) { linkSay('Kodenya empat huruf.'); $('code').focus(); return; } linkState('busy'); linkSay(`Nyari permainan ${c}…`); const l = fresh(); try { await l.join(c, { name: NAME[who], av: who }); } catch (e) { if (link !== l) return; link = null; linkState('choose'); linkSay(WHY[e.message] || WHY.offline); } });
on('cp', () => { navigator.clipboard?.writeText($('codebig').textContent).then(() => linkSay('Kode tersalin.'), () => linkSay('Salin manual ya: ' + $('codebig').textContent)); });
on('lkback', () => { hang(); show('pick'); }); $('code').addEventListener('input', e => { e.target.value = clean(e.target.value); }); $('code').addEventListener('keydown', e => { if (e.key === 'Enter') { e.target.blur(); $('jn').click(); } });
for (const k in LEVEL) on('l-' + k, () => setLevel(k));
function setSpot(k) { spot = k; store.set('place', k); dress(k); for (const n of OPEN) $('s-' + n).setAttribute('aria-pressed', n === k); }
$('spots').firstElementChild.replaceChildren(...OPEN.map(k => { const p = PLACES[k]; const b = document.createElement('button'); b.id = 's-' + k; b.textContent = p.name; b.setAttribute('aria-pressed', k === spot); return b; })); for (const k of OPEN) on('s-' + k, () => setSpot(k));
$('name').addEventListener('input', e => { const v = e.target.value.trim().slice(0, 10); NAME[who] = v || BORN[who]; store.set('name-' + who, v); names(); });
$('name').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); }); $('name').addEventListener('blur', e => { e.target.value = NAME[who]; scrollTo(0, 0); }); $('name').addEventListener('focus', e => e.target.select());
on('use', () => { mode === 'quick' ? show('foes') : mode === 'cup' ? tourScreen() : linkScreen(); });
on('again', () => { document.activeElement?.blur(); if (mode === 'cup') return cupRun ? cupScreen() : tourScreen(); if (mode === 'net') { if (!link) return linkScreen(); again0 = true; $('again').disabled = true; $('again').textContent = 'Nunggu ' + FN; link.send({ t: 'again' }); return rematch(); } start(); });
on('swap', () => mode === 'quick' ? show('foes') : pickFor(mode)); on('home', home);
on('pause', () => pause(true)); on('resume', () => pause(false)); on('restart', () => { pause(false); start(); }); on('quit', () => { pause(false); home(); });
for (const b of document.querySelectorAll('.snd')) b.addEventListener('click', () => { quiet = !quiet; store.set('quiet', quiet ? '1' : '0'); wake(); mute(quiet); sound(); });
let song = store.get('tuneless') === '1' && !store.get('song') ? 'off' : store.get('song') || 'koplo'; if (!SONGS[song] && song !== 'off') song = Object.keys(SONGS)[0] || 'off'; music.pick(song);
function sound() {
  for (const b of document.querySelectorAll('.snd')) { b.setAttribute('aria-pressed', !quiet); b.querySelector('.txt')?.replaceChildren((quiet ? 'Nyalakan' : 'Matikan') + ' efek suara'); b.classList.toggle('off', quiet); }
  for (const b of document.querySelectorAll('.mus')) { b.querySelector('.txt')?.replaceChildren('Musik: ' + (SONGS[song]?.name || 'mati')); b.classList.toggle('off', song === 'off'); }
  for (const b of $('songs').children) b.setAttribute('aria-pressed', b.dataset.k === song);
}
$('songs').replaceChildren(...[...Object.entries(SONGS), ['off', { name: 'Tanpa musik', line: 'Cuma suara gang' }]].map(([k, s]) => { const b = document.createElement('button'), n = document.createElement('b'), t = document.createElement('span'); b.dataset.k = k; n.textContent = s.name; t.textContent = s.line; b.append(n, t); b.addEventListener('click', () => { song = k; store.set('song', k); wake(); music.pick(k); music.play(true); sound(); }); return b; }));
for (const b of document.querySelectorAll('.mus')) b.addEventListener('click', () => { wake(); music.pick(song); music.play(true); $('tunes').hidden = false; $('songs').querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }); });
on('tunesok', () => { $('tunes').hidden = true; music.play(screen === 'play'); if (paused) rest(true); });
sound(); setLevel(level); names(); stats.open(); $('netin').hidden = !CMS.online; $('notice').hidden = !(CMS.notice.on && CMS.notice.text); $('notice').lastElementChild.textContent = CMS.notice.text; $('to').textContent = CMS.points;

/* ---------- every frame ---------- */
const focus = vec(), _v = vec(), _u = vec(0, 1, 0), _m = new T.Matrix4(), _q = new T.Quaternion(), _s = vec(), _c = vec(), _dr = vec();
function walk(b, r, to, speed, dt, yaw) {
  const dx = to.x - b.x, dz = to.z - b.z, L = Math.hypot(dx, dz), m = Math.min(L, speed * dt), v = L > .001 && dt > 0 ? m / dt : 0;
  if (L > .001) { b.x += dx / L * m; b.z += dz / L * m; } const flip = yaw ? -1 : 1; r.run = L > .03 ? v : 0; r.vx = L ? dx / L * flip : 0; r.vz = L ? dz / L * flip : 1;
  const j = b.sw?.jump ? Math.max(0, 1 - Math.pow((b.sw.t + .02) / .26, 2)) * .5 : 0; let lift = 0; if (b.air) { b.air.t += dt; lift = Math.max(0, b.air.h - 5 * b.air.t * b.air.t); if (!lift) b.air = null; }
  r.g.position.set(b.x, j + lift, b.z); r.g.rotation.set(0, yaw, clamp(-r.vx * r.run * .02, -.09, .09));
  if (b.style) { const q = Math.min(1, (b.style.t += dt) / .5), a = q * q * (3 - 2 * q) * Math.PI * 2; if (b.style.flip) { r.g.rotation.x = a; r.g.position.y += .95 * (1 - Math.cos(a)) + Math.sin(q * Math.PI) * .45; r.g.position.z -= .95 * Math.sin(a); } else { r.g.rotation.y += a; r.g.position.y += Math.sin(q * Math.PI) * .22; } if (q === 1) b.style = null; }
  if (b.dizzy > 0) { b.dizzy -= dt; r.stand('dizzy'); r.g.rotation.set(0, yaw + Math.sin(clock.t * 3) * .7, Math.sin(clock.t * 8) * .2); stars.visible = b.dizzy > 0; stars.position.set(b.x, 2.1, b.z); stars.rotation.y = clock.t * 5; }
  if (b.sw) { b.sw.t += dt; const t = b.sw.t, k = t < 0 ? .5 + t / .36 : .5 + t / .56; if (k >= 1) b.sw = null; else if (k > 0) { const y = (b.sw.y - j - lift) / r.g.scale.y, o = y > 1.3; _c.set(-REACH.x, y, REACH.z).divideScalar(r.g.scale.x); _c.y = y; o ? _dr.set(-.2, 1, .25) : y > .85 ? _dr.set(-.7, .25, .6) : _dr.set(-.5, -.5, .65); r.swing(_c, _dr.normalize(), k, o); } }
}
function match(dt) {
  S.t += dt; const r = rigs[who], idle = { x: 0, z: 3.2 }, idleRt = { x: 0, z: -3.2 };
  if (S.phase === 'ready') {
    r.stand('ready'); rt.stand('ready'); walk(me, r, S.server ? idle : { x: -.3, z: 2.9 }, 3.4, dt, Math.PI); walk(foe, rt, S.server ? { x: .3, z: -2.9 } : idleRt, 3.4, dt, 0);
    const b = S.server ? foe : me, p = racketAt(b, S.server ? -1 : 1, 1.05); cock.visible = true; cock.position.set(p.x, 1.02 + Math.sin(clock.t * 5) * .03, p.z); cock.rotation.set(0, 0, 0); blob.visible = true; blob.position.set(p.x, .021, p.z);
    if (S.server && mode !== 'net' && S.t > (S.points ? 1.1 : 1.6)) { foe.sw = { t: 0, y: 1.05 }; launch(rtShot(LV, { ...p }, me, S.wind, 0, true), 'hit'); maybeKid(); }
    mark.visible = ring.visible = false;
  } else if (S.phase === 'trick') trickStep(dt);
  else if (S.phase === 'rally') {
    // first shots: time slows until the player has got the idea
    const wait = f.by === 1 && mine && !shot && coach < 2 && !f.out && mine.t - ft < .3 && mine.t - ft > -.05;
    if (wait) { slow += (.07 - slow) * Math.min(1, dt * 18); tip('Geser ke atas SEKARANG', .3); }
    const far = mode === 'net' && f.by === 0; // my shot is on its way to a friend: pace it to the connection, then hold until their phone answers
    if (far) { const goal = his && !his.leave ? his.t : f.net ?? f.dur, cap = (f.net ?? f.dur) - .02; if (verdict) ft += dt * 1.5; else { ft = Math.max(ft, Math.min(cap, ft + dt * (ft < goal ? clamp(goal / (goal + link.rtt + .05), .5, 1) : .12))); if (ft >= goal && (held0 += dt) > 3) { held0 = 0; tip(`Nunggu ${FN}…`, 2); } } }
    else ft += dt * (wait ? slow : 1);
    if (shot && !shot.gone && ft >= shot.at) strike(); else if (his && !far && !his.done && ft >= his.t) { rtStrike(); if (his) his.done = true; }
    if (his && !far && !his.done && !his.leave && !foe.sw && his.t - ft < .18) foe.sw = { t: ft - his.t, y: clamp(his.p.y, .4, 2.3) };
    const p = f.at(ft); walk(me, r, mine && !(f.out && !shot) ? mine.body : f.by === 1 ? me : idle, f.by === 1 ? 4.4 : 3, dt, Math.PI);
    const chase = f.trick === 'net' && ft < f.dance[1] ? { x: clamp(p.x + .5, -2.4, 2.4), z: -1.15 } : f.trick === 'moon' && ft < f.away[1] ? { x: Math.sin(clock.t * 4) * .9, z: -3.3 } : null;
    walk(foe, rt, chase || (his ? (ft > (f.trick ? 0 : LV.react) ? his.leave ? foe : his.body : foe) : idleRt), his ? f.trick ? 5.6 : LV.speed : 2.8, dt, 0); r.stand('ready'); rt.stand(kid && !his ? 'stop' : 'ready');
    if (f.trick || f.hot) flightShow(p, dt);
    if (f.net !== null && ft >= f.net) { dead = { ...p, vx: 0, vy: 0, vz: f.by ? -.3 : .3 }; point(f.by ? 0 : 1, f.by ? 'Nyangkut di net!' : 'Kena net!'); }
    else if (kidHit(p)) { /* replay */ }
    else if (ft >= f.dur) { dead = { ...f.land, vx: 0, vy: 0, vz: 0 }; play.floor(); const w = f.out ? (f.by ? 0 : 1) : f.by, big = f.trick && f.trick !== 'net'; if (big || f.hot) impact(f.land); point(w, f.trick ? { smash: 'Meledak!', net: 'Ngeselin!', moon: 'Jatuh dari bulan!' }[f.trick] : f.out ? 'Keluar!' : w ? `Masuk, ${FN}!` : 'Masuk!'); if (big) (w ? me : foe).dizzy = 1.7; moon[0].scale.setScalar(1); }
    else {
      const n = f.at(ft + .02); _v.set(p.x - n.x, p.y - n.y, p.z - n.z).normalize(); cock.position.set(p.x, p.y, p.z); if (_v.lengthSq() > .1) cock.quaternion.setFromUnitVectors(_u, _v);
      cock.visible = p.y < 20; blob.position.set(p.x, .021, p.z); blob.scale.setScalar(1 + Math.min(p.y, 9) * .18); blob.visible = p.y < 20;
      const c = f.by === 1; mark.visible = f.net === null; mark.position.set(f.land.x, 0, f.land.z); const col = c ? f.out ? C.red : C.yellow : 0xffffff; mark.children.forEach(o => { o.material.color.set(col); o.material.opacity = c ? .95 : .4; });
      const left = mine ? mine.t - ft : 9; ring.visible = c && mine && !shot && !f.out && left < .8 && left > -.2;
      if (ring.visible) { ring.position.copy(cock.position); ring.quaternion.copy(cam.quaternion); ring.scale.setScalar(.27 + Math.max(0, left) * .95); ring.material.color.set(Math.abs(left) < .14 ? 0xffffff : C.yellow); }
      trailAt.unshift([p.x, p.y, p.z]); if (trailAt.length > TR * 2) trailAt.length = TR * 2;
    }
  } else {
    walk(me, r, me, 3, dt, Math.PI); walk(foe, rt, foe, 3, dt, 0); mark.visible = ring.visible = false;
    if (S.phase === 'point' && after && S.t > 1.1) { say(after); after = null; }
    if (mode === 'net') { if (link?.host && S.t > 1.75 && S.phase !== 'idle') { if (S.phase === 'point' && Math.max(...S.score) >= S.to) { link.send({ t: 'over', sc: S.score }); return finish(); } return nextRally(); } }
    else if (S.t > (S.phase === 'let' ? 1.5 : 1.75)) { if (S.phase === 'let') return ready(); return Math.max(...S.score) >= S.to ? finish() : ready(); }
  }
  if (dead) { dead.vy -= 7 * dt; dead.x += dead.vx * dt; dead.y = Math.max(.07, dead.y + dead.vy * dt); dead.z += dead.vz * dt; if (dead.y <= .07) dead.vx = dead.vz = 0; cock.position.set(dead.x, dead.y, dead.z); cock.rotation.z += (1.3 - cock.rotation.z) * Math.min(1, dt * 8); blob.position.set(dead.x, .021, dead.z); trailAt.length = 0; }
  const wild = tr || (f && (f.hot || (f.trick && f.trick !== 'net'))), hot = wild || (f && f.type === 'smash'); trail.visible = trailAt.length > 3; trail.material.color.set(wild ? 0xff7420 : hot ? 0xffb03a : 0xffffff);
  for (let i = 0; i < TR; i++) { const p = trailAt[i * 2 + 2]; _s.setScalar(p ? (1 - i / TR) * (wild ? 2.6 : hot ? 1.3 : .8) : 0); _m.compose(_v.set(...(p || [0, -5, 0])), _q.identity(), _s); trail.setMatrixAt(i, _m); } trail.instanceMatrix.needsUpdate = true;
  const look = cock.position; r.look = { x: clamp(-(look.y - 1.4) * .12, -.4, .2), y: clamp((me.x - look.x) * .3, -.6, .6) }; rt.look = { x: clamp(-(look.y - 1.4) * .12, -.4, .2), y: clamp((look.x - foe.x) * .3, -.6, .6) };
  r.update(dt); rt.update(dt); kidStep(dt);
}
let resized = false, prev = 0, slowN = 0, sumT = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - prev) / 1000; prev = now; if (raw <= 0 || raw > 1) return;
  if (!paused) step(Math.min(raw, .05));
  if (resized) { resized = false; size(); }
  R.render(scene, cam);
  // slower phones: draw fewer pixels, then drop the shadows
  sumT += raw; if (++frames === 45) { const a = sumT / 45; frames = sumT = 0; if (a > .025 && a < .5) { if (++slowN >= 2) { slowN = 0; if (ratio > .95) { ratio = Math.max(.95, ratio * .8); resized = true; } else if (key.castShadow) { key.castShadow = false; for (const r of [...Object.values(rigs), tot, bike, cart]) { const d = disc(0, .42, 0x05251a, .38); d.position.y = .024; r.g.add(d); } } } } else slowN = 0; }
}
function step(real) {
  if (slowFor > 0) { slowFor -= real; if (slowFor <= 0) slowTo = 1; } if (slowTo === 1) slow += (1 - slow) * Math.min(1, real * 12); const dt = real * (slowTo < 1 ? slowTo : 1);
  clock.t += dt; sway.value += calmMotion.matches ? 0 : dt;
  if (msgT > 0 && (msgT -= real) <= 0) $('msg').classList.remove('show'); if (tipT > 0 && (tipT -= real) <= 0) $('tip').classList.remove('show');
  crowd.step(dt); if (screen === 'over' && S.score[0] > S.score[1]) crowd.cheer(.7);
  shockT += real; shock.visible = shockT < .5; if (shock.visible) { shock.scale.setScalar(.3 + shockT * 5); shock.material.opacity = 1 - shockT * 2; }
  sparkAt.forEach((s, i) => { if (s.life > 0) { s.life -= dt; s.vy -= 9 * dt; s.x += s.vx * dt; s.y = Math.max(.04, s.y + s.vy * dt); s.z += s.vz * dt; } _m.compose(_v.set(s.x || 0, s.y || -5, s.z || 0), _q.identity(), _s.setScalar(s.life > 0 ? Math.min(1.4, s.life * 3.2) : 0)); sparks.setMatrixAt(i, _m); }); sparks.instanceMatrix.needsUpdate = true;
  if (link) hear();
  if (screen === 'play') match(dt);
  else for (const k in rigs) if (rigs[k].g.visible) rigs[k].update(calmMotion.matches ? dt * .3 : dt);
  if (screen === 'over') {
    const a = S.score[0] > S.score[1] ? rigs[who] : rt; a.g.updateMatrixWorld(); cup.position.copy(a.arm.L.hand).applyMatrix4(a.g.matrixWorld); cup.position.y += .04;
    confAt.forEach((c, i) => { if (!calmMotion.matches) { c.y -= dt * c.s; c.r += dt * 3; } if (c.y < 0) c.y = 4.4; _q.setFromAxisAngle(_s.set(.6, .7, .3).normalize(), c.r + i); _m.compose(_v.set(c.x + Math.sin(c.r) * .1, c.y, c.z), _q, _c.set(1, 1, 1)); conf.setMatrixAt(i, _m); }); conf.instanceMatrix.needsUpdate = true;
  }
  const [, p, l] = VIEW[view]; camX += ((view === 'play' ? me.x * .22 : 0) - camX) * Math.min(1, dt * 3); shake *= Math.exp(-real * 9);
  close += ((tr && !calmMotion.matches ? 1 : 0) - close) * Math.min(1, real * (tr ? 6 : 4.5)); if (tr) { const b = tr.side > 0 ? me : foe; focus.set(b.x, tr.kind === 'smash' ? 1.9 : 1.2, b.z); }
  cam.position.set(p[0] + camX + (Math.random() - .5) * shake, p[1] + (Math.random() - .5) * shake, p[2]); _v.set(l[0] + camX * .7, l[1], l[2]); if (close > .004) { cam.position.lerp(_s.set(focus.x * .8 + .9, focus.z < 0 ? 2.7 : 2.3, focus.z + (focus.z < 0 ? 4.1 : 5.2)), close * .8); _v.lerp(focus, close * .8); } cam.lookAt(_v);
}
const save = { get: () => ({ who, screen, score: S.score, server: S.server, points: S.points, best: S.best, gaya: S.gaya, tricks: S.tricks, to: S.to, mode, fk, level, names: { ...NAME } }) };
window.claude?.hot?.snapshot?.(save.get);
function boot(d) {
  if (d && d.who) who = d.who === 'raka' ? 'raka' : 'sari'; if (d && d.names) Object.assign(NAME, d.names); if (d && LEVEL[d.level]) setLevel(d.level); names();
  if (d && d.screen === 'play' && FOES[d.fk] && (d.mode === 'quick' || (d.mode === 'cup' && cupRun)) && Math.max(...d.score) < d.to) { mode = d.mode; setFoe(d.fk); S.to = d.to; Object.assign(S, { score: d.score, server: d.server, points: d.points, best: d.best, gaya: d.gaya || 0, tricks: d.tricks || 0 }); start(true); pause(true); } else show('title');
  document.body.classList.toggle('own', own); if (invited) pickFor('net');
  size(); $('load').remove(); document.body.classList.add('on'); requestAnimationFrame(t => { prev = t; requestAnimationFrame(frame); });
}
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
window.bultang = { get now() { return { screen, mode, foe: fk, phase: S.phase, cup: cupRun, song, rtt: link?.rtt, score: [...S.score], left: mine && !shot && f ? mine.t - ft : null, high: mine ? mine.p.y : 0, out: !!(f && f.out), kid: kid && { ...kid }, coach, rally: S.rally, gaya: S.gaya, tricks: S.tricks, level, trick: tr ? tr.kind + tr.side : f && f.trick ? 'fly-' + f.trick : '', calls: R.info.render.calls, tris: R.info.render.triangles }; } };
