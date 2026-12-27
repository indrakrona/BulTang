// Where a match can be played. Each builder puts its court and surroundings into a group; game.js joins the still parts together.
// Keep x beyond 3.1 clear for z 1.4 to 2.7 and -2.7 to -1.4: the kids come and go there.
import { T, C, M, mesh, limb, tex, glow, floor, string, kampung, house, palm, plant } from './kit.js';

// The minimarket's sponsor. Put the sponsor's own files in this folder and name them here:
// sign: the logo board (2.86 to 1, used exactly as supplied). band: the coloured strip along the shop front (stretched sideways). Without them the shop stays plain.
export const SPONSOR = { name: 'Indomaret', sign: 'sponsor-sign.webp', band: 'sponsor-band.webp' };
const artwork = (file, o) => { o.userData.late = 1; if (file) new T.TextureLoader().load(file, t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; o.material.map = t; o.material.needsUpdate = true; }); return o; };

const lit = (c, k = 1) => M(c, { emissive: c, emissiveIntensity: k }), box = (p, w, h, d, m, x, y, z, r) => mesh(new T.BoxGeometry(w, h, d), m, [x, y, z], p, r), light = (p, c, s, op, x, y, z) => { const g = glow(c, s, op); g.position.set(x, y, z); p.add(g); };
const letters = (w, h, f) => { const t = tex(w, h, f); t.minFilter = T.LinearFilter; t.generateMipmaps = false; return t; };
const panel = (p, w, h, map, x, y, z, ry = 0) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ ...(map && { map }), toneMapped: false })); o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
const word = (g, s, x, y, size, c) => { g.font = `${size}px "Lilita One",Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); };

function minimarket(s) {
  floor(s, { ground: 0x55676f, court: '#2b8f86' });
  { const pave = tex(256, 256, c => { c.fillStyle = '#8d8a84'; c.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { c.fillStyle = ['#97938c', '#88847e', '#a08f84', '#918d87'][(x * 3 + y * 5 + 9) % 4]; c.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } }, [9, 7]); const o = mesh(new T.PlaneGeometry(14, 11), M(0xffffff, { map: pave }), [0, -.012, -4.2], s, [-Math.PI / 2, 0, 0]); o.castShadow = false; }
  const g = new T.Group(); g.position.set(0, 0, -9.7); s.add(g); const wall = M(0xf1f1ec), dark = M(0x3c474d), metal = M(0xc3ccd0, { metalness: .3, roughness: .5 });
  box(g, 12.8, 4.5, .3, wall, 0, 2.25, -3); for (const x of [-6.1, 6.1]) box(g, .6, 4.1, 3.2, wall, x, 2.05, -1.5); box(g, .95, 3, .5, wall, 0, 1.5, -.15); box(g, 12.8, .14, .5, 0xb9b6ae, 0, .07, .05); // white shell, pillar between two glass bays
  box(g, 12.2, .95, 2.6, wall, 0, 4.5, -1.75); box(g, 12.5, .12, 2.8, 0xd9d9d2, 0, 5, -1.75); // parapet
  box(g, 11.4, 3, .06, lit(0xf4fbff, .8), 0, 1.6, -2.3).castShadow = false; box(g, 11.4, .04, 2.3, lit(0xe3ecee, .35), 0, .06, -1.1); box(g, 11.4, .04, 2.3, lit(0xf4fbff, .5), 0, 2.98, -1.1).castShadow = false;
  for (const cx of [-4.5, -2.9, -1.3, 1.3, 2.9, 4.5]) box(g, .8, .05, .14, lit(0xffffff, 1.7), cx, 2.92, -.8).castShadow = false; // strip lights
  const goods = [0xe03a2b, 0xffd25e, 0x2b7fb8, 0x3fae6b, 0xf08a3c, 0xd9487d, 0xf6fbf7, 0x8d5fc0].map(c => lit(c, .32));
  for (const cx of [-4.5, -2.2, 2.2, 4.5]) for (let r = 0; r < 4; r++) { box(g, 1.85, .05, .5, 0xb7c6c4, cx, .42 + r * .5, -1.5); for (let i = 0; i < 7; i++) { const h = .24 + ((i * 7 + r * 3) % 4) * .045; box(g, .21, h, .22, goods[(i + r * 3 + (cx > 0 ? 2 : 0)) % 8], cx - .78 + i * .26, .445 + r * .5 + h / 2, -1.36); } }
  const jug = M(0x3f8fd0, { roughness: .3 }); for (let i = 0; i < 9; i++) { mesh(new T.CylinderGeometry(.17, .17, .38, 16), jug, [-5.1 + i * .47, .33, -.55], g); mesh(new T.CylinderGeometry(.06, .13, .11, 12), jug, [-5.1 + i * .47, .57, -.55], g); } // water jugs behind the glass
  for (const m of [-1, 1]) { for (const x of [.55, 1.85, 3.15, 4.45, 5.75]) box(g, .07, 2.75, .08, dark, m * x, 1.5, 0); box(g, 5.25, .09, .09, dark, m * 3.15, 2.86, 0); box(g, 5.25, .05, .06, dark, m * 3.15, 2.1, 0); box(g, 5.3, .22, .22, 0xa9b0b2, m * 3.15, 3.02, .05); }
  // the shop front: a long band with the name board in the middle, lamps on arms above it
  box(g, 13, 1.12, .3, 0xf6fbf7, 0, 3.78, .5); if (SPONSOR.band) artwork(SPONSOR.band, panel(g, 12.96, 1.08, null, 0, 3.78, .66)); else box(g, 13.02, .1, .32, lit(0xffb25e, .8), 0, 3.27, .5);
  box(g, 3.62, 1.34, .12, 0xffffff, 0, 3.8, .7); const board = letters(1280, 448, (c, w, h) => { c.fillStyle = '#F6FBF7'; c.fillRect(0, 0, w, h); word(c, SPONSOR.name, w / 2, h / 2 + 8, 172, '#17324D'); }); artwork(SPONSOR.sign, panel(g, 3.541, 1.24, board, 0, 3.8, .77));
  for (const x of [-5.2, -2.6, 2.6, 5.2]) { for (const d of [-.6, .6]) limb(g, [x + d, 4.34, .5], [x + d, 4.62, 1], .02, dark); box(g, 1.5, .09, .14, metal, x, 4.64, 1.02); box(g, 1.4, .03, .1, lit(0xfff6dc, 1.6), x, 4.59, 1.02).castShadow = false; light(g, 0xfff0c8, 2.6, .34, x, 4.4, 1); }
  const can = new T.Group(); can.position.set(0, 3.2, .35); can.rotation.x = .1; g.add(can); box(can, 12.6, .04, 1.3, 0xb7bdbd, 0, 0, .65); for (let i = 0; i < 42; i++) box(can, .1, .05, 1.3, 0xcfd5d4, -6.2 + i * .302, .02, .65); // corrugated canopy
  // hanging banners, in the game's own words
  const ban = (x, w, bg, fg, a, b2) => { limb(g, [x - w * .4, 3.1, 1.62], [x - w * .4, 2.95, 1.62], .01, dark); limb(g, [x + w * .4, 3.1, 1.62], [x + w * .4, 2.95, 1.62], .01, dark); const o = panel(g, w, .6, letters(Math.round(w * 340), 204, (c, W, H) => { c.fillStyle = bg; c.fillRect(0, 0, W, H); c.strokeStyle = fg; c.lineWidth = 7; c.strokeRect(9, 9, W - 18, H - 18); word(c, a, W / 2, 66, 50, fg); word(c, b2, W / 2, 142, 58, fg); }), x, 2.65, 1.62); o.material.side = T.DoubleSide; };
  ban(-4.6, 1.35, '#FFE14A', '#B3241A', 'KOK', '3 ribu'); ban(-3.1, 1.35, '#FFE14A', '#17324D', 'ES TEH', '2 ribu'); ban(-1.2, 2.1, '#2B9C6C', '#FFF6D0', 'PESTA RAKET', 'SMASH HARGA!'); ban(3.6, 1.7, '#FFE14A', '#B3241A', 'GRATIS', 'tepuk tangan');
  // up on the roof: a dish and a mast
  limb(g, [2.5, 5, -1.6], [2.5, 5.65, -1.6], .05, metal); const dish = mesh(new T.SphereGeometry(1.05, 28, 10, 0, 6.283, 0, .8), M(0xd3dbde, { side: T.DoubleSide, emissive: 0x55656c, emissiveIntensity: .5 }), [2.5, 5.55, -1.55], g, [2.5, 0, .35]); dish.castShadow = false; limb(g, [2.5, 5.75, -1.45], [2.2, 6.5, -.85], .015, metal); limb(g, [-3.6, 5, -1.8], [-3.6, 7.6, -1.8], .025, metal); for (const y of [6.3, 6.8, 7.2]) limb(g, [-3.85, y, -1.8], [-3.35, y, -1.8], .012, metal);
  light(g, 0xf0f8ff, 5, .3, -3.2, 1.7, .4); light(g, 0xf0f8ff, 5, .3, 3.2, 1.7, .4); light(g, 0xfff4dc, 5, .2, 0, 3.8, 1);
  // out front: ice cream freezer, water jugs, plants
  box(s, 1.5, .8, .7, 0xf6fbf7, 3.95, .45, -8.7); box(s, 1.42, .06, .62, lit(0x9fdcf0, .5), 3.95, .87, -8.7); for (let i = 0; i < 4; i++) mesh(new T.SphereGeometry(.13, 14, 10), [C.red, C.yellow, 0xd9487d, C.mint][i], [3.45 + i * .33, .5, -8.36], s).scale.z = .3;
  // bakso cart
  const k = new T.Group(); k.position.set(-3.95, 0, -4.4); k.rotation.y = .9; s.add(k); box(k, 1.6, .75, .8, 0x2b9c6c, 0, .85, 0); box(k, 1.66, .06, .86, 0xe0bd72, 0, 1.25, 0); box(k, .9, .55, .5, lit(0xffe9b8, .7), -.25, 1.56, 0); for (const x of [-.72, .72]) for (const z of [-.34, .34]) limb(k, [x, 1.2, z], [x, 2.15, z], .025, M(0xe9efe6)); box(k, 1.9, .08, 1.1, C.red, 0, 2.2, 0); mesh(new T.CylinderGeometry(.21, .19, .3, 22), M(0xc8d2d4, { metalness: .4, roughness: .3 }), [.45, 1.42, 0], k); for (const x of [-.5, .5]) mesh(new T.TorusGeometry(.28, .05, 10, 26), 0x14181c, [x, .33, .42], k); light(k, 0xffc060, 2.4, .4, 0, 1.75, .3);
  for (const [x, z] of [[3.9, -4.1], [4.3, 4.4]]) { mesh(new T.CylinderGeometry(.5, .5, .05, 26), C.yellow, [x, .72, z], s); limb(s, [x, 0, z], [x, .7, z], .05, M(0xe9efe6)); limb(s, [x, .7, z], [x, 2.2, z], .025, M(0xe9efe6)); mesh(new T.ConeGeometry(1.1, .45, 8), z < 0 ? 0xd61627 : 0x006ab4, [x, 2.3, z], s); }
  for (const [x, z] of [[-3.7, 3.7], [3.75, -.1], [-3.7, -.2], [5.5, -6.8], [-5.5, -7]]) { mesh(new T.CylinderGeometry(.07, .09, .1, 12), 0x23424c, [x, .05, z], s); limb(s, [x, 0, z], [x, 4.3, z], .045, M(0x23424c)); const h = x > 0 ? -1 : 1; limb(s, [x, 4.3, z], [x + h * .6, 4.45, z], .035, M(0x23424c)); const b = new T.Mesh(new T.SphereGeometry(.12, 14, 10), new T.MeshBasicMaterial({ color: 0xfff1cf, toneMapped: false })); b.position.set(x + h * .6, 4.36, z); s.add(b); light(s, 0xffe2a0, 1.9, .6, x + h * .6, 4.36, z); }
  for (const [x, z, k2] of [[-3.3, 3.3, 1], [3.3, .6, .9], [3.3, -3.3, 1], [-3.2, -6.3, 1], [2.9, -8.6, .9], [-2.9, -8.6, .9]]) plant(s, x, z, k2);
  house(s, -1, -2.4, { x: 7.2, w: 5, c: 0xd98a7a, c2: 0xa85a4c, roof: C.roof, door: C.navy }); house(s, 1, -2.4, { x: 7.2, w: 5, c: 0x7fb7a0, c2: 0x4a8069, roof: 0xa83b22, door: 0x8a4b1f }); house(s, -1, 4.6, { x: 7.2, w: 5, c: 0xe8c27a, c2: 0xb98a45, roof: 0xa83b22, door: 0x2b7fb8 }); house(s, 1, 4.6, { x: 7.2, w: 5, c: 0x6f9fc0, c2: 0x44708e, roof: C.roof, door: 0xa83b22 });
  palm(s, -8.4, -14, 7.5); palm(s, 8.8, -15, 8); string(s, -5.4, 6.1, 1); string(s, -8, 6.3, 1);
}

function stall(s, x, z, tarp, tarp2, kind) {
  const g = new T.Group(), sd = x > 0 ? -1 : 1; g.position.set(x, 0, z); g.rotation.y = sd * Math.PI / 2; s.add(g); const wood = M(0x8a5a2e), W = 1.9;
  box(g, W, .08, 1.1, wood, 0, .74, -.1, [.2, 0, 0]); box(g, W, .6, .06, 0x6f4522, 0, .36, .42); for (const a of [-.9, .9]) { limb(g, [a, 0, .45], [a, 2.25, .45], .03, wood); limb(g, [a, 0, -.7], [a, 2.7, -.7], .03, wood); }
  for (let i = 0; i < 6; i++) { const o = box(g, W / 6 + .05, .04, 1.75, i % 2 ? tarp : tarp2, -W / 2 + W / 12 + i * W / 6, 2.47, 0, [.36, 0, 0]); o.material.side = T.DoubleSide; }
  const b = new T.Mesh(new T.SphereGeometry(.08, 12, 9), new T.MeshBasicMaterial({ color: 0xffdf8a, toneMapped: false })); b.position.set(0, 1.92, .2); g.add(b); limb(g, [0, 2.4, .2], [0, 1.98, .2], .01, M(0x07202b)); light(g, 0xffb63e, 2.6, .55, 0, 1.9, .3);
  const heaps = { fruit: [0xf08a3c, 0xe03a2b, 0xb9d25a], veg: [0x3fae6b, 0xe03a2b, 0xf08a3c], roots: [0xd9a066, 0xf6eedc, 0x9b4fa0], fish: [0x9fc3d4, 0xf0a08a, 0xc8d2d4] }[kind];
  heaps.forEach((c, h) => { const cx = -.6 + h * .6; box(g, .54, .12, .8, 0xc9964f, cx, .84, -.06, [.2, 0, 0]); for (let i = 0; i < 12; i++) { const a = i % 4, r = i / 4 | 0; const o = mesh(new T.SphereGeometry(.082, 10, 8), c, [cx - .18 + a * .12 + (r % 2) * .03, .93 + (r === 1 ? .07 : 0) - r * .035 + .05, -.24 + r * .2], g); if (kind === 'fish') o.scale.set(.7, .5, 1.6); if (kind === 'veg' && h === 1) o.scale.set(.5, .5, 1.5); } });
  if (kind === 'fruit') for (const a of [-.62, .62]) for (let i = 0; i < 8; i++) { const o = mesh(new T.CapsuleGeometry(.035, .15, 4, 8), C.yellow, [a + Math.cos(i * .785) * .09, 1.78 - (i % 2) * .1, .28 + Math.sin(i * .785) * .09], g, [Math.sin(i * .785) * .4, 0, -Math.cos(i * .785) * .4]); o.castShadow = false; }
  else for (const a of [-.7, -.45, .6]) mesh(new T.SphereGeometry(.12, 12, 9), kind === 'veg' ? 0xf0e4d0 : 0x3fae6b, [a, 1.72, .28], g).scale.y = 1.4;
}
function pasar(s) {
  floor(s, { ground: 0x7d6f63, court: '#2f8f5b' });
  const kinds = ['fruit', 'veg', 'roots', 'fish'], T1 = [C.red, C.blue, 0xf08a3c, 0x3fae6b, 0xd9487d], T2 = [C.white, C.yellow];
  [4.7, .3, -4.0, -6.1].forEach((z, i) => { stall(s, -3.95, z, T1[i % 5], T2[i % 2], kinds[i % 4]); stall(s, 3.95, z, T1[(i + 2) % 5], T2[(i + 1) % 2], kinds[(i + 1) % 4]); });
  // the gate, and the rest of the market behind it
  const g = new T.Group(); g.position.set(0, 0, -9.6); s.add(g); for (const x of [-3.7, 3.7]) { box(g, .75, 3.9, .75, 0xe8c27a, x, 1.95, 0); box(g, .95, .3, .95, C.roof, x, .15, 0); box(g, .95, .25, .95, C.roof, x, 3.95, 0); mesh(new T.ConeGeometry(.75, .8, 4), 0xa83b22, [x, 4.45, 0], g, [0, Math.PI / 4, 0]); }
  box(g, 8, 1.15, .5, 0xa83b22, 0, 3.55, 0); box(g, 8.3, .16, .62, C.yellow, 0, 4.18, 0); box(g, 8.3, .12, .62, C.yellow, 0, 2.93, 0);
  panel(g, 5.6, 1, letters(1400, 256, (c, w, h) => { c.fillStyle = '#A83B22'; c.fillRect(0, 0, w, h); word(c, 'PASAR MALAM', w / 2, h / 2 + 9, 158, '#FFD25E'); }), 0, 3.56, .27); light(g, 0xffc868, 6, .24, 0, 3.4, .8);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const x = -7.8 + i * 2.6 + (r % 2) * 1.2, z = -12.2 - r * 2.5, h = 2.3 + r * .55; mesh(new T.ConeGeometry(1.65, .85, 4), T1[(i + r * 2) % 5], [x, h + .4, z], s, [0, Math.PI / 4, 0]); box(s, 2, .8, .9, 0x8a5a2e, x, .4, z); box(s, 2.1, h - 1.2, .05, lit(0xffc060, .55), x, 1.4 + r * .1, z - .7).castShadow = false; if (r < 2) light(s, 0xffb63e, 2.4, .42, x, h - .2, z + .5); }
  // sacks, baskets and a scale by the court
  for (const [x, z, c] of [[-3.25, -2.95, 0xe6d6ae], [3.3, -2.95, 0xe6d6ae], [3.35, 1.35, 0xd9c08a], [-3.35, 5.95, 0xe6d6ae]]) { const o = mesh(new T.SphereGeometry(.27, 18, 14), c, [x, .27, z], s); o.scale.set(1, 1.15, .9); mesh(new T.CylinderGeometry(.13, .19, .14, 16), c, [x, .56, z], s); }
  for (const [x, z, c] of [[-3.2, -7.1, C.red], [3.25, -7.2, 0x3fae6b]]) { mesh(new T.CylinderGeometry(.3, .22, .3, 20), 0xc9964f, [x, .15, z], s); for (let i = 0; i < 7; i++) mesh(new T.SphereGeometry(.1, 10, 8), c, [x + Math.cos(i * .9) * (i ? .15 : 0), .34 + (i ? 0 : .07), z + Math.sin(i * .9) * (i ? .15 : 0)], s); }
  palm(s, -6.6, -11, 7); palm(s, 7.4, -12, 7.8); house(s, -1, -.5, { x: 6.6, w: 7, c: 0xe2d9b4, c2: 0xa89a68, roof: C.roof, door: 0x2b7fb8 }); house(s, 1, -.5, { x: 6.6, w: 7, c: 0x3a8f96, c2: 0x1f5f68, roof: 0xa83b22, door: 0x8a4b1f });
  for (const a of [[-2.6, 5.7, 0], [-5.2, 6.1, 1], [-8.3, 6.2, 1]]) string(s, ...a);
}

const ROWS = 8;
function senayan(s) {
  floor(s, { ground: 0x1c3b52, court: '#1f8a63' }); const mat = box(s, 7, .012, 13.4, 0x2a5f86, 0, -.012, 0); mat.castShadow = false;
  // stands on three sides
  const step = [M(0x9c2f27), M(0x8a2822)]; for (let r = 0; r < ROWS; r++) { const h = .75 + r * .55, d = r * .85; box(s, 13 + r * 1.7, h, .9, step[r % 2], 0, h / 2, -9.3 - d); for (const x of [-1, 1]) box(s, .9, h, 17 + r * .9, step[(r + 1) % 2], x * (5.4 + d), h / 2, -.6 - r * .4); }
  for (const x of [-2.3, 2.3]) for (let r = 0; r < ROWS; r++) box(s, .55, .06, .9, 0xe9efe6, x, .79 + r * .55, -9.3 - r * .85); // aisles
  // light boards round the court, with gaps for the kids
  const ad = letters(2048, 128, (c, w, h) => { c.fillStyle = '#0B2433'; c.fillRect(0, 0, w, h); ['BULTANG', 'AYO!', 'BULTANG', 'SIKAT!'].forEach((t, i) => word(c, t, w * (i + .5) / 4, h / 2 + 5, 84, i % 2 ? '#FFD25E' : '#F6FBF7')); }), half = ad.clone(); half.repeat.set(.5, 1); half.needsUpdate = true;
  box(s, 7.6, .74, .12, 0x0b1c28, 0, .37, -7.35); panel(s, 7.5, .6, ad, 0, .38, -7.28);
  for (const x of [-1, 1]) for (const [z, l] of [[-4.9, 4.1], [0, 2.6], [5, 4.4]]) { box(s, .12, .74, l, 0x0b1c28, x * 3.75, .37, z); panel(s, l - .1, .6, half, x * 3.68, .38, z, -x * Math.PI / 2); }
  // the roof: an open ring, white ribs, lamps
  const rib = M(0xdfe9ec), ring = (rx, rz, y, r, m) => { let p = null; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, q = [Math.cos(a) * rx, y, Math.sin(a) * rz - 3]; if (p) limb(s, p, q, r, m); p = q; } }; ring(11.5, 15.5, 8.1, .12, rib); ring(16, 20.5, 7.3, .16, rib);
  const roof = M(0x31586e, { side: T.DoubleSide }); for (let i = 0; i < 40; i++) { const a = (i + .5) / 40 * Math.PI * 2, p1 = [Math.cos(a) * 11.5, 8.1, Math.sin(a) * 15.5 - 3], p2 = [Math.cos(a) * 16, 7.3, Math.sin(a) * 20.5 - 3]; if (i % 2) limb(s, p1, p2, .06, rib); const mid = new T.Vector3((p1[0] + p2[0]) / 2, 7.74, (p1[2] + p2[2]) / 2), o = box(s, 2.95, .05, Math.hypot(p1[0] - p2[0], p1[2] - p2[2]), roof, 0, 0, 0); o.position.copy(mid); o.lookAt(0, 7.74 + .8, -3); o.castShadow = false; }
  for (let i = 0; i < 9; i++) { const a = Math.PI * (1.1 + i * .1), x = Math.cos(a) * 11.2, z = Math.sin(a) * 15 - 3; box(s, 1, .4, .2, lit(0xfff6dc, 1.6), x, 7.75, z).castShadow = false; light(s, 0xfff2cc, 3.4, .75, x, 7.75, z + .3); }
  for (let i = 0; i < 12; i++) { const a = Math.PI * (1.02 + i * .087), x = Math.cos(a) * 15.6, z = Math.sin(a) * 20 - 3; box(s, .9, 1.9, .04, i % 2 ? C.white : C.red, x, 6.2, z, [0, Math.PI / 2 - a + Math.PI, 0]).castShadow = false; }
  // the big screen
  box(s, 5.4, 1.9, .3, 0x0b1c28, 0, 6.15, -16.2); panel(s, 5.1, 1.6, letters(1024, 320, (c, w, h) => { const r = c.createLinearGradient(0, 0, w, 0); r.addColorStop(0, '#E03A2B'); r.addColorStop(1, '#A3241A'); c.fillStyle = r; c.fillRect(0, 0, w, h); word(c, 'SENAYAN', w / 2, h / 2 + 10, 168, '#F6FBF7'); }), 0, 6.15, -16.03).userData.late = 'over'; for (const x of [-2.2, 2.2]) limb(s, [x, 5.2, -16.3], [x, 3.6, -16.3], .08, M(0x23424c));
  // the umpire's chair
  const u = M(0xe9efe6); for (const z of [-.28, .28]) for (const x of [-.25, .25]) limb(s, [3.28 + x * 1.5, 0, z * 1.4], [3.28 + x, 1.35, z], .03, u); box(s, .56, .06, .62, C.blue, 3.28, 1.38, 0); box(s, .06, .6, .62, C.blue, 3.53, 1.7, 0); for (const y of [.4, .75, 1.05]) box(s, .04, .04, .7, u, 2.98 - (1 - y) * .05, y, 0);
}

// spots: who watches and where: x, z, look, sitting, height. fans: rows of seats in the stands.
const front = z => [[-2.5, z, 'hijab', 1], [-1.75, z + .1, 'kid'], [-1, z - .05, 'short', 1], [-.25, z + .1, 'bun', 1], [.5, z, 'kid'], [1.2, z + .05, 'peci', 1], [1.95, z, 'hijab', 1], [2.65, z + .1, 'short', 1]];
const behind = z => [[-2.15, z, 'cap'], [-1.35, z - .1, 'peci'], [-.6, z, 'hijab'], [.15, z - .15, 'short'], [.85, z, 'bun'], [1.6, z - .1, 'cap'], [2.35, z, 'short']];
export const PLACES = {
  gang: { name: 'Gang', where: 'di gang', tag: 'Badminton di gang sendiri', build: kampung, lamp: 0xffb865, spots: null },
  minimarket: { name: SPONSOR.name, where: 'di depan ' + SPONSOR.name, build: minimarket, lamp: 0xffd9a0, spots: [...front(-7.1), ...behind(-7.95), [-3.15, -1, 'bun', 1], [3.1, -.75, 'short', 1], [3.2, -5.3, 'hijab', 1], [-3.1, -5.4, 'peci'], [3.2, 3.4, 'cap', 1], [-3.2, 4.4, 'short', 1], [-3.1, 5.2, 'kid']] },
  pasar: { name: 'Pasar', where: 'di pasar', build: pasar, lamp: 0xffa94d, spots: [...front(-7.4), ...behind(-8.3), [-3.05, .3, 'hijab', 1], [3.05, .3, 'cap', 1], [3.05, -4.2, 'bun'], [-3.05, -4.3, 'kid'], [3.05, 4.4, 'peci', 1], [-3.05, 4.6, 'hijab', 1], [-3.1, -5.9, 'short']] },
  senayan: { name: 'Senayan', where: 'di Senayan', build: senayan, lamp: 0xfff0d8, spots: [...front(-8.0), [3.3, 0, 'cap', 1, 1], [-3.15, 3.5, 'short', 1], [-3.15, -3.6, 'bun', 1]], fans: 1 },
};
// The seats in the stands, as [x, y, z, facing]
export function seats() { const o = []; for (let r = 0; r < ROWS; r++) { const y = .75 + r * .55; for (let i = 0; i < 17 + r * 2; i++) { const x = (i - (16 + r * 2) / 2) * .72; if (Math.abs(Math.abs(x) - 2.3) > .4) o.push([x, y, -9.3 - r * .85, 0]); } if (r < 6) for (const s of [-1, 1]) for (let i = 0; i < 15; i++) o.push([s * (5.4 + r * .85), y, 5.6 - i * .92, -s * Math.PI / 2]); } return o; }
