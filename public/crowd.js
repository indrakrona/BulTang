// The neighbours who come out to watch. Everyone is joined into one shape; the bounce and the raised arms happen on the graphics chip.
import { T, C, M, mesh } from './kit.js';
import { weld } from './rig.js';
import { seats } from './places.js';
const SKIN = [0xb97a50, 0xc98c60, 0xa86640, 0xd09a70, 0x96603c], TOP = [C.yellow, C.blue, 0xd9487d, C.mint, 0xf08a3c, C.white, 0x8d5fc0, C.red, 0x3fae6b];
// look: 'peci', 'hijab', 'short', 'bun', 'kid', 'cap'
const SPOTS = [
  [-2.5, -7.3, 'hijab', 1], [-1.75, -7.2, 'kid'], [-1.0, -7.35, 'short', 1], [-.25, -7.2, 'bun', 1], [.5, -7.3, 'kid'], [1.2, -7.25, 'peci', 1], [1.95, -7.3, 'hijab', 1], [2.65, -7.2, 'short', 1],
  [-2.15, -8.3, 'cap'], [-1.35, -8.4, 'peci'], [-.6, -8.3, 'hijab'], [.15, -8.45, 'short'], [.85, -8.3, 'bun'], [1.6, -8.4, 'cap'], [2.35, -8.3, 'short'],
  [-3.0, -1.5, 'bun', 1], [-2.98, -2.35, 'kid'], [3.0, -1.35, 'short', 1], [2.98, -2.2, 'hijab', 1], [-3.0, -5.9, 'peci'], [3.0, -5.8, 'kid'],
  [3.0, 3.1, 'peci', 1], [3.0, 4.0, 'hijab', 1], [-3.0, 4.2, 'short', 1], [-3.0, 5.0, 'kid'],
];
function neighbour(x, z, look, sit, i, high = 0) {
  const g = new T.Group(), S = M(SKIN[i * 3 % 5]), top = M(TOP[i * 4 % 9]), dark = M(0x1a1412), kid = look === 'kid', b = sit ? -.22 : 0, ball = (r, m, p, s) => { const o = mesh(new T.SphereGeometry(r, 12, 9), m, p, g); if (s) o.scale.set(...s); return o; };
  const tube = (a, c, r0, r1, m, lift) => { const A = new T.Vector3(...a), B = new T.Vector3(...c), d = B.clone().sub(A), o = mesh(new T.CylinderGeometry(r1, r0, 1, 8), m, null, g); o.position.copy(A).addScaledVector(d, .5); o.scale.y = d.length(); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); if (lift) o.userData.lift = lift; return o; };
  if (sit) { // the red plastic chair every kampung owns
    const r = M(i % 2 ? C.red : C.blue); mesh(new T.BoxGeometry(.5, .05, .46), r, [0, .4, 0], g); mesh(new T.BoxGeometry(.5, .42, .05), r, [0, .66, -.23], g); for (const a of [-.2, .2]) for (const c of [-.18, .18]) mesh(new T.BoxGeometry(.05, .4, .05), r, [a, .2, c], g);
    for (const a of [-.12, .12]) { tube([a, .47, 0], [a, .47, .32], .09, .08, dark); tube([a, .47, .32], [a, .08, .36], .07, .06, S); }
  } else for (const a of [-.11, .11]) tube([a, .6, 0], [a, .06, .02], .1, .08, i % 3 ? dark : M(C.navy));
  const body = mesh(new T.LatheGeometry([[0, .52], [.22, .55], [.24, .75], [.23, .95], [.12, 1.06], [0, 1.08]].map(p => new T.Vector2(...p)), 14), top, [0, b, 0], g); body.scale.z = .8;
  ball(.29, S, [0, 1.32 + b, .02]); const y = 1.33 + b;
  for (const a of [-1, 1]) { ball(.034, dark, [a * .1, y + .01, .29], [1, 1.25, .5]); }
  ball(.07, M(0x7a201c), [0, y - .11, .275], [1, .55, .4]);
  if (look === 'hijab') { const h = M(TOP[(i * 4 + 3) % 9]); const o = mesh(new T.SphereGeometry(.335, 14, 10, 0, 6.283, 0, 1.75), h, [0, y - .01, -.05], g, [-.55, 0, 0]); o.scale.z = 1.02; mesh(new T.CylinderGeometry(.2, .32, .22, 14), h, [0, y - .32, -.01], g); }
  else if (look === 'peci') { mesh(new T.CylinderGeometry(.24, .28, .2, 14), dark, [0, y + .21, -.02], g); }
  else if (look === 'cap') { mesh(new T.SphereGeometry(.305, 12, 7, 0, 6.283, 0, 1.45), M(TOP[(i + 2) % 9]), [0, y + .03, 0], g); mesh(new T.BoxGeometry(.3, .03, .2), M(TOP[(i + 2) % 9]), [0, y + .1, .33], g); }
  else { mesh(new T.SphereGeometry(.308, 12, 8, 0, 6.283, 0, 1.5), dark, [0, y + .02, -.02], g, [-.35, 0, 0]); if (look === 'bun') ball(.12, dark, [0, y + .22, -.27]); if (kid) ball(.06, dark, [0, y + .31, .05]); }
  for (const a of [-1, 1]) { tube([a * .22, .98 + b, 0], [a * .38, .76 + b, .14], .075, .06, top, [0, .38]); tube([a * .38, .76 + b, .14], [a * .3, .66 + b, .32], .055, .05, S, [.38, .86]); const h = ball(.06, S, [a * .3, .66 + b, .32]); h.userData.lift = [.86, .86]; }
  if (i % 4 === 0) { const st = tube([.3, .66 + b, .32], [.34, 1.16 + b, .36], .01, .01, M(0xe8d9a8), [.86, .86]); for (const [c, dy] of [[C.red, .09], [C.white, 0]]) { const f = mesh(new T.BoxGeometry(.3, .09, .012), c, [.49, 1.07 + dy + b - .02, .36], g); f.userData.lift = [.86, .86]; } }
  if (kid) g.scale.setScalar(.76); g.position.set(x, high, z); g.rotation.y = Math.abs(x) > 2.9 && z > -6.5 ? (x > 0 ? -1.35 : 1.35) : -x * .06;
  const beat = (i * 2.39) % 6.28; g.traverse(o => { if (o.isMesh) { o.userData.beat = beat; o.castShadow = false; } }); return g;
}
export function audience(spots, fans) {
  const all = new T.Group(), U = { uT: { value: 0 }, uE: { value: 0 } }; (spots || SPOTS).forEach((s, i) => all.add(neighbour(s[0], s[1], s[2], s[3], i, s[4])));
  weld(all, { crowd: true }).forEach(o => { o.frustumCulled = false; o.material.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'attribute vec2 crowd;uniform float uT;uniform float uE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat e=clamp(uE*1.25-fract(crowd.x*3.7)*.25,0.,1.);transformed.y+=abs(sin(uT*7.+crowd.x))*e*.2+sin(uT*2.2+crowd.x)*.012+crowd.y*(e*.92+sin(uT*11.+crowd.x)*e*.1);transformed.x+=sin(uT*1.6+crowd.x)*.014+crowd.y*sin(uT*9.+crowd.x)*e*.07;'); }; });
  if (fans) stands(all, U);
  let level = 0;
  return { g: all, cheer(v) { level = Math.max(level, v); }, step(dt) { level = Math.max(0, level - dt * .42); U.uT.value += dt; U.uE.value += (Math.min(1, level) - U.uE.value) * Math.min(1, dt * 9); } };
}

// A full stadium: one simple body and one head, drawn hundreds of times
function stands(all, U) {
  const at = seats(), m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1), c = new T.Color(), P = pts => pts.map(p => new T.Vector2(...p));
  const parts = [[new T.LatheGeometry(P([[.2, 0], [.25, .1], [.25, .4], [.12, .56], [0, .58]]), 8), i => [C.red, C.white, C.red, C.yellow, C.white, 0x2b7fb8, 0x3fae6b][i * 5 % 7]], [new T.SphereGeometry(.2, 9, 7).translate(0, .76, 0), i => SKIN[i * 3 % 5]], [new T.SphereGeometry(.212, 9, 5, 0, 6.283, 0, 1.5).rotateX(-.4).translate(0, .78, 0), i => i % 4 ? 0x1a1412 : TOP[i * 7 % 9]]];
  for (const [g, col] of parts) {
    const o = new T.InstancedMesh(g, M(0xffffff), at.length); o.frustumCulled = false; at.forEach(([x, y, z, r], i) => { m.compose(new T.Vector3(x + (i * 37 % 10 - 5) * .012, y, z), q.setFromAxisAngle(up, r), one); o.setMatrixAt(i, m); o.setColorAt(i, c.set(col(i)).multiplyScalar(.62 + (i * 13 % 7) * .03)); });
    o.material.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'uniform float uT;uniform float uE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat b=float(gl_InstanceID)*2.39;float w=max(0.,sin(uT*2.6-instanceMatrix[3].x*.35));transformed.y+=abs(sin(uT*7.+b))*clamp(uE,0.,1.)*.24+w*w*w*.1;transformed.x+=sin(uT*1.6+b)*.02;'); };
    all.add(o);
  }
}
