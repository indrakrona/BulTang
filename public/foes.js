// How the newer opponents look. kit.js draws the shared body and face, then calls wear() for the clothes, hair and hat.
// sleeve: none, short or full. legs: long trousers in this colour, or bare. shoe: sneaker, boot or sandal.
export const LOOK = {
  komar: { skin: 0x9c6239, col: 0x24506e, sleeve: 'short', legs: 0xa58a5c, shoe: 'boot', tough: 1, stache: 0x1a1412, racket: 0xf08a3c, wear(q) { // parking attendant
    vest(q, 0xf0702a, 0xffe27a); cap(q, 0xf0702a, 0x1c2a33); const w = q.mesh(new q.T.CylinderGeometry(.03, .03, .07, 14), 0xffd25e, [.07, q.b + .26, .235], q.g, [0, 0, 1.57]); w.name = 'whistle'; q.limb(q.g, [.02, q.b + .45, .17], [.06, q.b + .28, .225], .008, q.M(0x1a1412));
  } },
  jago: { skin: 0x9a5c34, col: 0x20282d, sleeve: 'none', legs: 0x35557d, shoe: 'boot', tough: 1, stache: 0x120d0b, racket: 0xe03a2b, wear(q) { // the self-declared champion of the alley
    q.cap(.344, 1.4, -.35); q.cap(.35, 1.12, -.12, q.M(0xe03a2b)); const b = q.mesh(new q.T.TorusGeometry(.326, .026, 12, 48), 0xb52a1e, [0, .13, -.01], q.H, [Math.PI / 2 - .14, 0, 0]); b.scale.z = 1.7;
    for (const x of [-1, 1]) q.limb(q.H, [0, .08, -.35], [x * .11, -.1, -.44], .03, q.M(0xe03a2b), .05); for (const [x, y] of [[-.16, .2], [0, .24], [.16, .2]]) q.mesh(new q.T.SphereGeometry(.022, 10, 8), 0xf6fbf7, q.on(x * 2.4, y * 2.6, .352), q.H);
    const c = q.mesh(new q.T.TorusGeometry(.15, .016, 10, 36), q.M(0xffc93c, { metalness: .5, roughness: .25 }), [0, q.b + .38, .07], q.g, [1.05, 0, 0]); c.scale.y = 1.15; for (const x of [-1, 1]) q.mesh(new q.T.SphereGeometry(.1, 16, 12), q.S, [x * .25, q.b + .42, 0], q.g);
  } },
  taufik: { skin: 0xb97a50, col: 0xf6fbf7, sleeve: 'short', legs: 0x4a5a63, shoe: 'sandal', stache: 0x2a1a12, racket: 0x2b9c6c, wear(q) { // sells bakso
    bib(q, 0x2b9c6c); q.cap(.342, 1.4, -.3); const h = q.M(0x2b9c6c); q.mesh(new q.T.CylinderGeometry(.27, .325, .2, 40), h, [0, .23, -.02], q.H, [-.08, 0, 0]); q.mesh(new q.T.CylinderGeometry(.33, .43, .07, 40), h, [0, .13, -.01], q.H, [-.08, 0, 0]);
    const t = q.M(0xffd25e); q.limb(q.g, [-.17, q.b + .48, .06], [-.2, q.b + .2, .24], .045, t); q.limb(q.g, [.17, q.b + .48, .06], [.2, q.b + .24, .235], .045, t); q.limb(q.g, [-.17, q.b + .48, .04], [.17, q.b + .48, -.1], .045, t);
  } },
  susi: { skin: 0xc98c60, col: 0x006ab4, sleeve: 'short', legs: 0x22313a, shoe: 'sneaker', fem: 1, lips: 0xc23a48, racket: 0xfecf22, wear(q) { // minimarket cashier
    collar(q, 0xd61627); stripe(q, 0xfecf22, .12); q.mesh(new q.T.BoxGeometry(.12, .05, .02), 0xf6fbf7, [.11, q.b + .3, .213], q.g, [-.1, .3, 0]); bob(q, 0x1f1411); const v = q.M(0xd61627); q.mesh(new q.T.CylinderGeometry(.337, .345, .075, 48, 1, true), q.M(0xd61627, { side: 2 }), [0, .15, -.01], q.H, [-.12, 0, 0]); q.mesh(new q.T.CylinderGeometry(.34, .34, .02, 40, 1, false, -1.1, 2.2), v, [0, .16, .1], q.H, [.2, 0, 0]);
  } },
  siti: { skin: 0xd09a70, col: 0x6d56c4, sleeve: 'full', legs: 0x2a2f55, shoe: 'sneaker', fem: 1, veil: 0xffc2cf, lips: 0xc84a5a, racket: 0xffc2cf, wear(q) { stripe(q, 0xffc2cf, .12); } },
  asep: { skin: 0xa86640, col: 0xc9503a, sleeve: 'full', legs: 0x3d4a3a, shoe: 'sandal', racket: 0xb9d25a, wear(q) { // vegetable seller with a woven hat
    q.cap(.342, 1.42, -.35); stripe(q, 0xf6d9a0, .3); stripe(q, 0xf6d9a0, .18); const st = q.M(0xe0bd72, { roughness: .95 }); q.mesh(new q.T.ConeGeometry(.56, .34, 48), st, [0, .33, -.02], q.H, [-.08, 0, 0]); for (const [r, y] of [[.545, .175], [.4, .265], [.25, .355]]) q.mesh(new q.T.TorusGeometry(r, .012, 8, 48), 0xa87f3a, [0, y, -.02], q.H, [Math.PI / 2 - .08, 0, 0]);
  } },
  sayur: { skin: 0x8f5a36, col: 0x3f7fb0, sleeve: 'short', legs: 0x4b5560, shoe: 'sandal', stache: 0x1a1412, wear(q) { // Tukang Sayur: not an opponent, he crosses the court with his cart
    q.cap(.342, 1.4, -.35); const h = q.M(0xff8a1f), t = q.M(0xfff4dc); q.mesh(new q.T.CylinderGeometry(.25, .33, .21, 36), h, [0, .24, -.02], q.H, [-.1, 0, 0]); q.mesh(new q.T.CylinderGeometry(.33, .45, .08, 36), h, [0, .13, -.01], q.H, [-.1, 0, 0]); q.mesh(new q.T.CylinderGeometry(.327, .336, .05, 36), 0xb3241a, [0, .175, -.02], q.H, [-.1, 0, 0]);
    q.limb(q.g, [-.17, q.b + .48, .06], [-.19, q.b + .16, .25], .05, t); q.limb(q.g, [.17, q.b + .48, .06], [.19, q.b + .22, .245], .05, t); q.limb(q.g, [-.17, q.b + .48, .04], [.17, q.b + .48, -.1], .05, t);
  } },
  made: { skin: 0xa86a42, col: 0x8a1f35, sleeve: 'short', shorts: 0xf6fbf7, shoe: 'sneaker', tough: 1, racket: 0xffd25e, wear(q) { // Balinese head cloth and a frangipani
    q.cap(.342, 1.45, -.4); stripe(q, 0xffd25e, .1); const w = q.M(0xf6fbf7), band = q.mesh(new q.T.TorusGeometry(.325, .05, 14, 48), w, [0, .15, -.01], q.H, [Math.PI / 2 - .22, 0, 0]); band.scale.z = 1.5; q.cap(.35, .95, -.5, w); for (const [x, r] of [[-.05, .5], [.06, -.35]]) { const c = q.mesh(new q.T.ConeGeometry(.07, .22, 16), w, [x, .37, .2], q.H, [.35, 0, r]); c.scale.z = .5; }
    flower(q, .33, .05, .06, 0xfff3c4);
  } },
  rina: { skin: 0xbf8154, col: 0xe8b22c, sleeve: 'short', shorts: 0x7a1f2b, shoe: 'sneaker', fem: 1, lips: 0xb8303e, racket: 0x7a1f2b, wear(q) { // provincial champion with big curls
    stripe(q, 0x7a1f2b, .3); q.cap(.342, 1.35, -.25); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .3 - (i / 26) * .46, r = Math.sqrt(Math.max(.03, .13 - Math.max(0, y) ** 2 * 1.1)), z = -Math.abs(Math.cos(a)) * r - (y < .12 ? .06 : -.03); q.mesh(new q.T.SphereGeometry(.105, 14, 10), q.hair, [Math.sin(a) * r * 1.02, y, z], q.H); }
    const h = q.mesh(new q.T.TorusGeometry(.33, .032, 12, 48), 0x7a1f2b, [0, .13, .0], q.H, [Math.PI / 2 - .2, 0, 0]); h.scale.z = 1.4; for (const x of [-1, 1]) q.mesh(new q.T.TorusGeometry(.04, .009, 8, 20), 0xffd25e, [x * .335, -.15, .03], q.H);
  } },
  bram: { skin: 0xcf9668, col: 0xf6fbf7, sleeve: 'short', shorts: 0x1d3f8a, shoe: 'sneaker', racket: 0x1d3f8a, wear(q) { // home from playing abroad
    stripe(q, 0x1d3f8a, .26); stripe(q, 0xf08a3c, .2); const h = q.M(0x3a2418, { roughness: .5 }); q.cap(.343, 1.32, -.4, h); for (let i = -2; i <= 2; i++) { const s = q.mesh(new q.T.SphereGeometry(.1, 16, 12), h, [i * .085, .29 - Math.abs(i) * .015, .14], q.H, [-.5, 0, -i * .15]); s.scale.set(.75, .8, 1.5); }
    const f = q.M(0x14202a, { roughness: .3 }); for (const x of [-1, 1]) { const r = q.mesh(new q.T.TorusGeometry(.088, .013, 10, 30), f, q.on(x * .38, .0, .335), q.H); r.rotation.y = x * .3; r.scale.y = .95; q.limb(q.H, [x * .205, .02, .27], [x * .32, .02, .02], .009, f); } q.limb(q.H, q.on(-.1, .02, .345), q.on(.1, .02, .345), .01, f);
  } },
  laras: { skin: 0xc58a5e, col: 0xc92a35, sleeve: 'full', legs: 0xc92a35, shoe: 'sneaker', fem: 1, tough: 1, lips: 0xa82634, racket: 0xf6fbf7, wear(q) { // the coach
    stripe(q, 0xf6fbf7, .24); collar(q, 0xf6fbf7); q.limb(q.g, [0, q.b + .46, .165], [0, q.b + .02, .19], .009, q.M(0xf6fbf7)); q.cap(.343, 1.45, -.28); q.cap(.348, 1.9, -.95); q.mesh(new q.T.SphereGeometry(.135, 24, 18), q.hair, [0, .36, -.14], q.H); q.mesh(new q.T.TorusGeometry(.085, .024, 10, 24), 0xffd25e, [0, .29, -.13], q.H, [1.3, 0, 0]);
    q.limb(q.g, [-.12, q.b + .46, .13], [0, q.b + .24, .245], .008, q.M(0x14202a)); q.limb(q.g, [.12, q.b + .46, .13], [0, q.b + .24, .245], .008, q.M(0x14202a)); q.mesh(new q.T.CylinderGeometry(.032, .032, .06, 14), 0xffd25e, [0, q.b + .22, .25], q.g, [0, 0, 1.57]);
  } },
  darmo: { skin: 0xb07a52, col: 0x5b4636, sleeve: 'full', shoe: 'sandal', tough: 1, brow: 0xf2f2ec, racket: 0x8a4b1f, long: 1, wear(q) { // the old master who taught everyone
    const lurik = q.tex(128, 32, g => { g.fillStyle = '#4a3a2e'; g.fillRect(0, 0, 128, 32); for (let i = 0; i < 16; i++) { g.fillStyle = i % 3 ? '#2c211a' : '#d9b36a'; g.fillRect(i * 8, 0, i % 3 ? 3 : 2, 32); } }, [5, 1]); q.topM.map = lurik; q.topM.color.set(0xffffff);
    q.mesh(new q.T.LatheGeometry([[.25, q.b + .06], [.265, q.b - .05], [.27, q.b - .3], [.285, .12], [0, .12]].map(p => new q.T.Vector2(...p)), 40), q.M(0xffffff, { map: q.batik(), side: 2 }), null, q.tg); for (let i = 0; i < 4; i++) q.mesh(new q.T.SphereGeometry(.014, 10, 8), 0xffd25e, [0, q.b + .4 - i * .09, .175 + i * .012], q.g);
    const w = q.M(0xf2f2ec, { roughness: .9 }), bl = q.M(0xffffff, { map: q.batik() }); q.cap(.336, 1.6, -.75, w); q.mesh(new q.T.SphereGeometry(.352, 40, 24, 0, 6.283, 0, 1.3), bl, [0, .03, -.02], q.H, [-.22, 0, 0]); const b = q.mesh(new q.T.TorusGeometry(.33, .032, 12, 48), 0x3a2112, [0, .115, -.01], q.H, [Math.PI / 2 - .2, 0, 0]); b.scale.z = 1.3; q.mesh(new q.T.SphereGeometry(.075, 18, 14), bl, [0, .06, -.37], q.H);
    for (const x of [-1, 1]) q.limb(q.H, q.on(x * .05, -.31, .33), q.on(x * .5, -.52, .325), .038, w, .016); for (const [x, l, r] of [[0, .3, .085], [-.085, .22, .07], [.085, .22, .07]]) q.limb(q.H, [x, -.25, .22], [x * .55, -.25 - l, .25], r, w, .02);
  } },
};
function vest(q, c, s) { // sleeveless safety vest with two bright bands
  const pr = [[.262, -.02], [.262, .12], [.285, .3], [.27, .4], [.2, .465]].map(([r, y]) => new q.T.Vector2(r * q.w, q.b + y)); q.mesh(new q.T.LatheGeometry(pr, 40, .28, 5.72), q.M(c, { side: 2 }), null, q.tg); for (const y of [.1, .24]) q.mesh(new q.T.CylinderGeometry((.262 + y * .09) * q.w, (.258 + y * .09) * q.w, .045, 40, 1, true, .28, 5.72), q.M(s, { side: 2, emissive: s, emissiveIntensity: .25 }), [0, q.b + y, 0], q.tg);
}
function cap(q, c, brim) { q.cap(.341, 1.4, -.4); q.mesh(new q.T.SphereGeometry(.352, 40, 24, 0, 6.283, 0, 1.38), c, [0, .035, -.015], q.H, [-.12, 0, 0]); q.mesh(new q.T.CylinderGeometry(.31, .31, .024, 40, 1, false, -1.05, 2.1), brim, [0, .125, .15], q.H, [.2, 0, 0]); q.mesh(new q.T.SphereGeometry(.025, 12, 10), brim, [0, .39, -.05], q.H); }
function bib(q, c) { const m = q.M(c, { side: 2 }); q.mesh(new q.T.CylinderGeometry(.262, .262, .3, 24, 1, true, -.75, 1.5), m, [0, q.b + .2, 0], q.tg); q.mesh(new q.T.CylinderGeometry(.268, .3, .3, 24, 1, true, -1.15, 2.3), m, [0, q.b - .09, 0], q.tg); q.mesh(new q.T.BoxGeometry(.17, .1, .02), 0x1f7a52, [0, q.b - .06, .225], q.g); for (const x of [-1, 1]) q.limb(q.g, [x * .15, q.b + .33, .17], [x * .11, q.b + .475, .07], .018, m); }
function collar(q, c) { q.mesh(new q.T.TorusGeometry(.13, .032, 12, 32), c, [0, q.b + .475, .01], q.tg, [1.45, 0, 0]); q.mesh(new q.T.BoxGeometry(.035, .16, .015), c, [0, q.b + .37, .186], q.g, [-.28, 0, 0]); }
function stripe(q, c, y) { const r = .235 + y * .11; q.mesh(new q.T.CylinderGeometry(r * q.w + .006, r * q.w + .003, .05, 40, 1, true), q.M(c, { side: 2 }), [0, q.b + y, 0], q.tg); }
function bob(q, c) { const h = q.M(c, { roughness: .5 }); q.cap(.345, 1.36, -.2, h); q.cap(.352, 1.95, -.9, h); for (const x of [-1, 1]) { q.limb(q.H, [x * .285, .12, .1], [x * .325, -.2, .07], .075, h, .06); q.limb(q.H, [x * .29, .1, -.1], [x * .3, -.24, -.08], .11, h, .08); } q.limb(q.H, [-.2, -.2, -.24], [.2, -.2, -.24], .12, h); for (const x of [-1, 0, 1]) { const f = q.mesh(new q.T.SphereGeometry(.09, 18, 12), h, [x * .13, .235, .22], q.H, [0, 0, -x * .3]); f.scale.set(1.2, .7, .7); } }
function flower(q, x, y, z, c) { const f = new q.T.Group(); f.position.set(x, y, z); q.H.add(f); for (let i = 0; i < 5; i++) q.mesh(new q.T.SphereGeometry(.036, 12, 9), c, [.03, .045 * Math.cos(i * 1.257), .045 * Math.sin(i * 1.257)], f); q.mesh(new q.T.SphereGeometry(.026, 12, 9), 0xffb63e, [.055, 0, 0], f); }
