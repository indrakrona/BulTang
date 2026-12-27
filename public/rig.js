// Moving characters. The body and head come from kit.js; arms and legs follow the hands and feet.
import { T, C, M, mesh, limb, tex, person, racket } from './kit.js';
import { LOOK } from './foes.js';
const Y = new T.Vector3(0, 1, 0), v = () => new T.Vector3();

// Join a group's still parts into a few meshes, keeping each part's colour, so phones have little to draw.
export function weld(root, opt = {}) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), sets = new Map(), drop = [], normal = new T.Matrix3(), m4 = new T.Matrix4();
  root.traverse(o => {
    if (!o.isMesh || (opt.skip && opt.skip(o))) return;
    const m = o.material, std = m.isMeshStandardMaterial;
    const r = m.metalness > .2 || m.roughness < .4 ? .3 : .72;
    const key = [m.type, std ? r : 0, m.metalness, m.map ? m.map.uuid : '', m.transparent, m.opacity, m.side, m.emissive ? m.emissive.getHex() * m.emissiveIntensity : 0, m.toneMapped, m.fog, o.castShadow, o.receiveShadow].join();
    if (!sets.has(key)) sets.set(key, { m, r, list: [], cast: o.castShadow, get: o.receiveShadow });
    sets.get(key).list.push(o); drop.push(o);
  });
  const out = [];
  for (const { m, r, list, cast, get } of sets.values()) {
    let nv = 0, ni = 0;
    for (const o of list) { nv += o.geometry.attributes.position.count; ni += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), K = new Float32Array(nv * 3), I = new Uint32Array(ni), S = opt.sway ? new Float32Array(nv) : null, X = opt.crowd ? new Float32Array(nv * 2) : null;
    let a = 0, b = 0; const p = v();
    for (const o of list) {
      const g = o.geometry, gp = g.attributes.position, gn = g.attributes.normal, gu = g.attributes.uv;
      m4.multiplyMatrices(inv, o.matrixWorld); normal.getNormalMatrix(m4);
      const flip = m4.determinant() < 0;
      for (let i = 0; i < gp.count; i++) {
        if (S) S[a + i] = Math.max(0, -gp.getY(i) / .42); if (X) { const q = o.userData.lift, w = q ? q[0] + (q[1] - q[0]) * (gp.getY(i) + .5) : 0; X[(a + i) * 2] = o.userData.beat || 0; X[(a + i) * 2 + 1] = w; }
        p.fromBufferAttribute(gp, i).applyMatrix4(m4).toArray(P, (a + i) * 3);
        p.fromBufferAttribute(gn, i).applyMatrix3(normal).normalize().toArray(N, (a + i) * 3);
        if (gu) { const mt = m.map; U[(a + i) * 2] = gu.getX(i) * (mt ? mt.repeat.x : 1); U[(a + i) * 2 + 1] = gu.getY(i) * (mt ? mt.repeat.y : 1); }
        o.material.color.toArray(K, (a + i) * 3);
      }
      const n = g.index ? g.index.count : gp.count;
      for (let i = 0; i < n; i++) { const q = flip ? i - i % 3 + 2 - i % 3 : i; I[b + i] = a + (g.index ? g.index.getX(q) : q); }
      a += gp.count; b += n;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(K, 3));
    if (m.map) g.setAttribute('uv', new T.BufferAttribute(U, 2));
    if (S) g.setAttribute('sway', new T.BufferAttribute(S, 1));
    if (X) g.setAttribute('crowd', new T.BufferAttribute(X, 2));
    g.setIndex(new T.BufferAttribute(I, 1));
    const w = m.clone(); w.color.set(0xffffff); w.vertexColors = true; if (m.isMeshStandardMaterial) w.roughness = r;
    if (w.map) { w.map = m.map.clone(); w.map.repeat.set(1, 1); w.map.needsUpdate = true; }
    const o = new T.Mesh(g, w); o.castShadow = cast; o.receiveShadow = get; out.push(o);
  }
  for (const o of drop) o.removeFromParent();
  out.forEach(o => root.add(o));
  return out;
}

const _d = v(), _p = v();
function bend(a, b, l1, l2, pole, out) { // elbow or knee between two points
  _d.subVectors(b, a); const L = _d.length(), R = l1 + l2; _d.divideScalar(L || 1);
  if (L >= R - .002) return out.copy(a).addScaledVector(_d, L * l1 / R);
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  _p.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize();
  return out.copy(a).addScaledVector(_d, x).addScaledVector(_p, h);
}
const span = (m, a, b) => { _d.subVectors(b, a); const L = _d.length() || .001; m.position.copy(a).addScaledVector(_d, .5); m.scale.y = L; m.quaternion.setFromUnitVectors(Y, _d.divideScalar(L)); };
const tube = (g, r1, r2, m) => mesh(new T.CylinderGeometry(r2, r1, 1, 16), m, null, g);
const knob = (g, r, m) => mesh(new T.SphereGeometry(r, 16, 12), m, null, g);

function shoe(k, S) {
  const g = new T.Group(), s = (r, c, p, x, y, z) => { const o = mesh(new T.SphereGeometry(r, 18, 12), c, p, g); o.scale.set(x, y, z); };
  const lk = LOOK[k];
  if (k === 'raka' || k === 'sari' || lk?.shoe === 'sneaker') { s(.1, C.white, [0, 0, .05], .85, .65, 1.4); s(.103, lk ? lk.racket : k === 'raka' ? C.blue : C.yellow, [0, -.035, .05], .87, .35, 1.42); }
  else if (k === 'satpam' || lk?.shoe === 'boot') s(.1, M(0x111c22, { roughness: .3 }), [0, -.01, .05], .85, .62, 1.45);
  else { s(.085, S, [0, -.005, .05], .85, .55, 1.4); s(.1, C.yellow, [0, -.045, .05], .9, .22, 1.45); mesh(new T.TorusGeometry(.066, .014, 8, 16, Math.PI), C.blue, [0, -.03, .07], g); }
  weld(g); return g;
}

export class Rig {
  constructor(k, o = {}) {
    this.k = k; this.g = new T.Group();
    const b = person(k, 'ready', { rig: 1, tint: o.tint, headScale: o.headScale, pose: { head: [0, 0, 0] } }), u = b.userData, S = u.skin;
    this.head = b.getObjectByName('head'); this.head.removeFromParent();
    weld(this.head); weld(b); this.body = b; this.g.add(b, this.head); this.headY = this.head.position.y;
    const lk = LOOK[k], sh = u.w * .235, short = u.player || u.child || lk?.shorts, long = k === 'rt', full = k === 'jamu' || k === 'ningsih' || lk?.sleeve === 'full', legM = k === 'satpam' ? M(C.navy) : lk?.legs ? M(lk.legs) : S, pants = lk?.shorts ? lk.shorts : k === 'bocah' ? C.blue : k === 'balita' ? C.mint : C.navy;
    this.arm = {}; this.leg = {};
    for (const [s, x] of [['L', 1], ['R', -1]]) {
      const A = { root: new T.Vector3(x * sh, 1.03, 0), hand: v(), elbow: v(), pole: new T.Vector3(x * .9, -.8, -.25), top: tube(this.g, .068, .06, S), low: tube(this.g, full ? .084 : .06, full ? .07 : .05, full ? u.top : S), e: knob(this.g, full ? .085 : .06, full ? u.top : S), h: knob(this.g, .073, S) };
      if (k !== 'raka' && lk?.sleeve !== 'none') { A.sleeve = tube(this.g, .088, k === 'sari' ? .092 : .09, k === 'sari' ? M(C.white) : u.top); A.part = full ? 1 : long ? .85 : .62; }
      this.arm[s] = A;
      const L = { root: new T.Vector3(x * .12, .62, 0), foot: v(), knee: v(), pole: new T.Vector3(x * .22, 0, 1), top: tube(this.g, .098, .082, legM), low: tube(this.g, .08, .062, legM), k: knob(this.g, .082, legM), shoe: shoe(k, S), pitch: 0 };
      this.g.add(L.shoe);
      if (short) L.shorts = tube(this.g, .135, .14, M(pants));
      if (u.player || lk?.shorts) L.sock = tube(this.g, .074, .078, M(C.white));
      this.leg[s] = L;
    }
    if (!o.noRacket) { this.racket = racket(o.tint ? C.white : { satpam: C.blue, jamu: C.red, ningsih: C.mint }[k] || lk?.racket || C.yellow); this.gait = k === 'jamu' || k === 'ningsih' || lk?.long ? .55 : 1; weld(this.racket); this.g.add(this.racket); }
    this.dir = new T.Vector3(-.1, 1, .3).normalize(); this.look = { x: 0, y: 0 }; this.t = Math.random() * 9; this.run = 0; this.hop = 0; this.lift = 0;
    this.goal = { hL: v(), hR: v(), dir: v(), fL: v(), fR: v() }; this.stand('ready'); this.snap();
  }
  stand(name) { this.mode = name; }
  snap() { this.aim(0); this.arm.L.hand.copy(this.goal.hL); this.arm.R.hand.copy(this.goal.hR); this.dir.copy(this.goal.dir); this.leg.L.foot.copy(this.goal.fL); this.leg.R.foot.copy(this.goal.fR); this.fit(); }
  aim(dt) {
    const g = this.goal, t = this.t, br = Math.sin(t * 2.4) * .012;
    this.lift = 0; this.lean = 0; this.leg.L.pitch = this.leg.R.pitch = 0;
    g.fL.set(.21, .07, 0); g.fR.set(-.21, .07, 0);
    if (this.mode === 'ready') { g.hL.set(.4, .97 + br, .34); g.hR.set(-.42, .98 + br, .34); g.dir.set(.12, .9, .35); this.lift = -.035 + br; }
    if (this.mode === 'proud') { g.hL.set(.29, .7, .13); g.hR.set(-.48, 1.04 + br, .26); g.dir.set(-.18, 1, .08); g.fL.x = .17; g.fR.x = -.17; }
    if (this.mode === 'cheer') { const h = Math.abs(Math.sin(t * 6)); this.lift = h * .22; g.hL.set(.45, 1.5 + h * .06, .14); g.hR.set(-.47, 1.5 + h * .06, .12); g.dir.set(-.22, 1, .05); }
    if (this.mode === 'champ') { const h = Math.max(0, Math.sin(t * 3)); this.lift = h * .06; g.hL.set(.44, 1.52, .14); g.hR.set(-.47, 1.5, .1); g.dir.set(-.18, 1, .05); }
    if (this.mode === 'sad') { g.hL.set(.33, .62, .1); g.hR.set(-.33, .62, .12); g.dir.set(-.25, -.75, .55); this.lift = -.02; }
    if (this.mode === 'smashy') { g.hL.set(.6, 1.36 + br * 3, .24); g.hR.set(-.48, 1.56 + br * 3, .12); g.dir.set(-.1, 1, .25); g.fL.set(.24, .2, -.06); g.fR.set(-.32, .3, -.38); this.leg.L.pitch = .5; this.leg.R.pitch = 1.2; }
    if (this.mode === 'dizzy') { g.hL.set(.62, 1.02 + Math.sin(t * 9) * .1, .1); g.hR.set(-.62, 1.02 - Math.sin(t * 9) * .1, .1); g.dir.set(-.8, .3, .3); g.fL.x = .27; g.fR.x = -.27; this.lift = -.06; }
    if (this.mode === 'stop') { g.hL.set(.44, 1.38, .34); g.hR.set(-.42, .98, .3); g.dir.set(-.1, 1, .2); }
    if (this.mode === 'toddle') { const w = Math.sin(t * 9) * .08; g.hL.set(.36, 1.12 + w, .46); g.hR.set(-.36, 1.12 - w, .46); }
    if (this.mode === 'sit') { this.lift = -.42; g.fL.set(.2, .5, .42); g.fR.set(-.2, .5, .42); const c = Math.abs(Math.sin(t * 8)) * .16; g.hL.set(.06 + c, 1.05, .42); g.hR.set(-.06 - c, 1.05, .42); this.leg.L.pitch = this.leg.R.pitch = -1.1; }
    if (this.run > .15 && this.mode !== 'sit') { // steps
      const ph = this.phase = (this.phase || 0) + dt * (5 + this.run * 2.6), st = Math.min(.26, .09 + this.run * .05) * (this.gait || 1), fx = this.vx || 0, fz = this.vz || 1;
      for (const [f, q, s] of [[g.fL, ph, 'L'], [g.fR, ph + Math.PI, 'R']]) { const c = Math.sin(q), up = Math.max(0, Math.cos(q)); f.x = (s === 'L' ? .15 : -.15) + fx * c * st; f.z = fz * c * st; f.y = .07 + up * .17; this.leg[s].pitch = up * .5 * fz; }
      this.lift += Math.abs(Math.cos(ph)) * .045 - .02;
    }
  }
  // c: where the racket head must be (in body space); k: 0 to 1 along the swing
  swing(c, dir, k, over) { this.sw = { c, dir, k, over }; }
  update(dt) {
    this.t += dt; this.aim(dt);
    const g = this.goal, e = 1 - Math.exp(-dt * 16), A = this.arm;
    if (this.sw) {
      const { c, dir, k, over } = this.sw, hit = _hit.copy(c).addScaledVector(dir, -.6), a = _a, d = _dir;
      if (k < .5) { // wind up, then through the shuttle at k = .5
        const q = Math.pow(k * 2, 1.6);
        over ? (a.set(-.36, 1.36, -.2), d.set(-.1, -.35, -.9)) : (a.set(-.5, .9, -.12), d.set(-.75, .35, -.55));
        a.lerp(hit, q); d.lerp(dir, q);
      } else { const q = 1 - Math.pow(1 - (k - .5) * 2, 2); over ? (a.set(.12, .82, .5), d.set(.35, -.7, .6)) : (a.set(.05, 1.4, .42), d.set(.35, .8, .5)); a.lerp(hit, 1 - q); d.lerp(dir, 1 - q); }
      A.R.hand.copy(a); this.dir.copy(d).normalize(); if (over) g.hL.set(.42, k < .5 ? 1.42 : .9, .3);
      this.sw = null;
    } else { A.R.hand.lerp(g.hR, e); this.dir.lerp(g.dir, e).normalize(); }
    A.L.hand.lerp(g.hL, e); this.leg.L.foot.lerp(g.fL, Math.min(1, e * 1.6)); this.leg.R.foot.lerp(g.fR, Math.min(1, e * 1.6));
    this.up = (this.up || 0) + (this.lift - (this.up || 0)) * Math.min(1, e * 1.4);
    this.fit();
  }
  fit() {
    const up = (this.up || 0);
    this.body.position.y = up; this.head.position.y = this.headY + up;
    this.head.rotation.set(this.look.x + Math.sin(this.t * 1.7) * .02, this.look.y, 0);
    for (const s of ['L', 'R']) {
      const A = this.arm[s], L = this.leg[s], ar = _r.copy(A.root); ar.y += up;
      bend(ar, A.hand, .32, .31, A.pole, A.elbow); span(A.top, ar, A.elbow); span(A.low, A.elbow, A.hand); A.e.position.copy(A.elbow); A.h.position.copy(A.hand);
      if (A.sleeve) span(A.sleeve, ar, _q.lerpVectors(ar, A.elbow, A.part));
      const lr = _r2.copy(L.root); lr.y += up;
      bend(lr, L.foot, .29, .29, L.pole, L.knee); span(L.top, lr, L.knee); span(L.low, L.knee, L.foot); L.k.position.copy(L.knee);
      if (L.shorts) span(L.shorts, lr, _q.lerpVectors(lr, L.knee, .66));
      if (L.sock) span(L.sock, L.foot, _q.lerpVectors(L.foot, L.knee, .4));
      L.shoe.position.copy(L.foot); L.shoe.rotation.set(L.pitch, s === 'L' ? .2 : -.2, 0);
    }
    if (this.racket) { this.racket.position.copy(this.arm.R.hand); this.racket.quaternion.setFromUnitVectors(Y, this.dir); }
  }
}
const _hit = v(), _a = v(), _dir = v(), _r = v(), _r2 = v(), _q = v();

// A boy on his bicycle. Forward is +z.
export function cyclist() {
  const g = new T.Group(), f = M(C.red, { roughness: .3 }), bk = M(0x14181c), st = M(0xc8d2d4, { metalness: .5, roughness: .3 });
  const bar = (p, a, b, r, m) => { const t = mesh(new T.CylinderGeometry(r, r, 1, 10), m, null, p); span(t, new T.Vector3(...a), new T.Vector3(...b)); };
  const wheels = [-.45, .62].map(z => { const w = new T.Group(); w.position.set(0, .31, z); mesh(new T.TorusGeometry(.27, .045, 10, 32), bk, null, w, [0, Math.PI / 2, 0]); mesh(new T.TorusGeometry(.235, .012, 6, 32), st, null, w, [0, Math.PI / 2, 0]); for (let i = 0; i < 6; i++) mesh(new T.CylinderGeometry(.007, .007, .47, 5), st, null, w, [i * Math.PI / 6, 0, 0]); weld(w); g.add(w); return w; });
  const fr = new T.Group();
  for (const [a, b, r, m] of [[[0, .31, .02], [0, .66, -.12], .028, f], [[0, .31, .02], [0, .72, .44], .032, f], [[0, .6, -.09], [0, .76, .42], .032, f], [[0, .31, .02], [0, .31, -.45], .022, f], [[0, .62, -.1], [0, .31, -.45], .022, f], [[0, .31, .62], [0, .97, .4], .03, st], [[-.27, .98, .42], [.27, .98, .42], .022, st], [[.18, .98, .42], [.33, .98, .42], .034, M(C.yellow)], [[-.18, .98, .42], [-.33, .98, .42], .034, M(C.yellow)], [[0, .55, -.5], [0, 1.5, -.62], .011, st]]) bar(fr, a, b, r, m);
  mesh(new T.SphereGeometry(.12, 16, 12), bk, [0, .69, -.13], fr).scale.set(.85, .45, 1.35); mesh(new T.BoxGeometry(.3, .19, .2), M(0xc98f4a), [0, .84, .66], fr);
  const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(-.34, .1); sh.lineTo(0, .2); mesh(new T.ShapeGeometry(sh), M(C.red, { side: T.DoubleSide }), [0, 1.3, -.6], fr, [0, -Math.PI / 2, 0]); weld(fr); g.add(fr);
  const r = new Rig('bocah', { noRacket: 1, headScale: 1.08 }); r.g.position.set(0, .16, -.08); g.add(r.g);
  return { g, r, step(dt, sp) {
    this.a = (this.a || 0) + dt * sp / .31; wheels.forEach(w => { w.rotation.x = this.a; }); const c = this.a * .55;
    r.t += dt; r.arm.L.hand.set(.26, .84, .49); r.arm.R.hand.set(-.26, .84, .49); r.arm.L.pole.set(.9, .1, -.2); r.arm.R.pole.set(-.9, .1, -.2);
    r.leg.L.foot.set(.14, .22 + Math.cos(c) * .13, .12 + Math.sin(c) * .13); r.leg.R.foot.set(-.14, .22 - Math.cos(c) * .13, .12 - Math.sin(c) * .13); r.fit();
  } };
}

// Tukang Sayur pushing his vegetable cart. Forward is +z, the middle of cart and man is at 0.
export function greengrocer() {
  const g = new T.Group(), c = new T.Group(), wood = M(0x9a6432), leaf = M(0x3fae6b), dark = M(0x1f7a45), Z = .42, ball = (r, m, x, y, z, s) => { const o = mesh(new T.SphereGeometry(r, 12, 9), m, [x, y, z], c); if (s) o.scale.set(...s); return o; };
  mesh(new T.BoxGeometry(.74, .36, 1.3), 0x17935a, [0, .72, Z], c); for (const y of [.53, .92]) mesh(new T.BoxGeometry(.8, .055, 1.36), wood, [0, y, Z], c);
  const sign = tex(512, 128, (q, w, h) => { q.fillStyle = '#ffc629'; q.fillRect(0, 0, w, h); q.strokeStyle = '#10243e'; q.lineWidth = 10; q.strokeRect(5, 5, w - 10, h - 10); q.font = '92px "Lilita One"'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#b3241a'; q.fillText('SAYUR', w / 2, h / 2 + 5); });
  for (const s of [-1, 1]) { mesh(new T.PlaneGeometry(1, .25), new T.MeshStandardMaterial({ map: sign, roughness: .8 }), [s * .376, .725, Z], c, [0, s * Math.PI / 2, 0]).castShadow = false; limb(c, [s * .3, .92, Z - .6], [s * .3, .95, -.52], .026, wood); limb(c, [s * .28, .55, Z + .52], [s * .28, .06, Z + .56], .028, wood); }
  limb(c, [-.32, .95, -.52], [.32, .95, -.52], .03, wood);
  // the goods, front to back: cabbages, carrots, aubergines, chillies, corn, greens
  for (const [x, z] of [[-.2, .92], [.05, .95], [.24, .8]]) { ball(.135, M(0xb9dc7a), x, 1.05, z); ball(.14, leaf, x, 1.01, z, [1.08, .72, 1.08]); }
  for (let i = 0; i < 6; i++) { const x = -.27 + i * .105; mesh(new T.ConeGeometry(.045, .26, 10), 0xff8a1f, [x, 1.01, .62], c, [1.35, 0, (i % 3 - 1) * .1]); ball(.045, dark, x, 1.04, .47, [.7, .7, 1.4]); }
  for (let i = 0; i < 4; i++) { const x = -.24 + i * .16; mesh(new T.CapsuleGeometry(.05, .16, 4, 10), 0x6b3f8f, [x, 1.03, .3], c, [1.5, 0, (i % 2 - .5) * .3]); ball(.042, dark, x, 1.04, .42); }
  for (let i = 0; i < 12; i++) mesh(new T.ConeGeometry(.02, .15, 7), 0xe2332b, [-.29 + i % 6 * .055, .98 + (i / 6 | 0) * .035, .1], c, [1.4, i * 1.1, 0]);
  for (let i = 0; i < 3; i++) mesh(new T.CapsuleGeometry(.045, .17, 4, 10), C.yellow, [.1 + i * .1, 1.02, .1], c, [1.5, 0, 0]);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .035 + i % 4 * .03; mesh(new T.SphereGeometry(.05, 9, 7), i % 3 ? leaf : dark, [Math.cos(a) * r * 2.1, 1.08 + i % 3 * .05, -.1 + Math.sin(a) * r], c, [.4 * Math.sin(a), 0, .5 * Math.cos(a)]).scale.set(.8, 2.1, .5); }
  // a striped awning on four posts, with bananas and bags of spice hanging from it
  for (const x of [-.34, .34]) for (const z of [-.18, 1.02]) limb(c, [x, .92, z], [x, 1.93, z], .018, wood);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) mesh(new T.BoxGeometry(.5, .03, .27), i % 2 ? 0xfff4dc : 0xe2332b, [s * .225, 1.98, -.25 + i * .268], c, [0, 0, -s * .24]);
  for (const [x, z] of [[-.3, .9], [.3, .2]]) for (let i = 0; i < 6; i++) mesh(new T.CapsuleGeometry(.026, .12, 4, 8), C.yellow, [x + Math.cos(i * 1.05) * .05, 1.74, z + Math.sin(i * 1.05) * .05], c, [Math.sin(i * 1.05) * .35, 0, -Math.cos(i * 1.05) * .35]);
  for (const [x, z, k] of [[-.31, .32, 0xe2332b], [-.31, .55, 0xfff4dc], [.31, .72, 0xff8a1f]]) { mesh(new T.SphereGeometry(.065, 10, 8), k, [x, 1.7, z], c).scale.y = 1.25; limb(c, [x, 1.76, z], [x, 1.9, z], .008, wood); }
  weld(c); g.add(c);
  const wheels = [-1, 1].map(s => { const w = new T.Group(); w.position.set(s * .43, .33, Z - .05); mesh(new T.TorusGeometry(.285, .045, 8, 28), 0x14181c, null, w, [0, Math.PI / 2, 0]); for (let i = 0; i < 4; i++) mesh(new T.CylinderGeometry(.018, .018, .56, 6), 0xffc629, null, w, [i * Math.PI / 4, 0, 0]); mesh(new T.SphereGeometry(.06, 10, 8), 0xe2332b, null, w); weld(w); g.add(w); return w; });
  const pop = new T.Group(); mesh(new T.SphereGeometry(.13, 12, 9), 0xb9dc7a, null, pop); mesh(new T.SphereGeometry(.135, 12, 9), leaf, [0, -.035, 0], pop).scale.set(1.08, .72, 1.08); weld(pop); g.add(pop);
  const r = new Rig('sayur', { noRacket: 1 }); r.g.position.set(0, 0, -.92); r.g.scale.setScalar(1.05); g.add(r.g); let up = 9;
  return { g, r, bump() { up = 0; }, step(dt, sp, call) {
    this.a = (this.a || 0) + dt * sp / .33; wheels.forEach(w => { w.rotation.x = this.a; }); up += dt; const j = Math.max(0, up * 4.2 - up * up * 4.9 * 1.6); pop.position.set(-.02, 1.06 + j, .72); pop.rotation.x = j * 5;
    r.run = sp * 1.25; r.stand('ready'); r.update(dt); r.arm.L.hand.set(.27, .93, .37); r.arm.R.hand.set(-.27, .93, .37); if (call) r.arm.R.hand.set(-.2, 1.24, .36); r.arm.L.pole.set(.9, -.5, -.3); r.arm.R.pole.set(-.9, -.5, -.3); r.fit(); // one hand to the mouth when he calls
  } };
}
