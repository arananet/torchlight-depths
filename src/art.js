// Everything is modelled in code: blocks, props, the hero and the monsters.
import * as THREE from 'three';
const C = new THREE.Color(), M4 = new THREE.Matrix4(), E3 = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const BASE = { box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.IcosahedronGeometry(.5, 1), lump: new THREE.IcosahedronGeometry(.5, 0), tube: new THREE.CylinderGeometry(.5, .5, 1, 8), drum: new THREE.CylinderGeometry(.5, .5, 1, 12), cone: new THREE.ConeGeometry(.5, 1, 7), taper: new THREE.CylinderGeometry(.32, .5, 1, 6), ring: new THREE.TorusGeometry(.5, .07, 5, 14), dome: new THREE.SphereGeometry(.5, 12, 7, 0, 6.2832, 0, 1.5708) };
for (const k in BASE) BASE[k] = BASE[k].index ? BASE[k].toNonIndexed() : BASE[k];

// Collects simple solids into one flat-shaded, vertex-coloured mesh.
export class Kit {
  constructor() { this.p = []; this.c = []; this.u = []; this.uo = 0; }
  add(shape, x, y, z, sx, sy, sz, color, rx = 0, ry = 0, rz = 0, o = {}) {
    const g = BASE[shape].attributes.position; M4.compose(V.set(x, y, z), Q.setFromEuler(E3.set(rx, ry, rz)), S.set(sx, sy, sz)); if (o.parent) M4.premultiply(o.parent);
    C.set(color); const wob = o.rough || 0, tone = o.tone || 0, t = 1 + (hash(x, y * 3, z) - .5) * tone, off = o.uv ?? hash(x + 3, y, z) * 9;
    for (let i = 0; i < g.count; i++) {
      V.fromBufferAttribute(g, i); if (o.pinch && V.y > 0) { V.x *= o.pinch; V.z *= o.pinch; } V.applyMatrix4(M4);
      if (wob) { const a = Math.round(V.x * 50), b = Math.round(V.y * 50), c = Math.round(V.z * 50); V.x += (hash(a, b, c) - .5) * wob; V.y += (hash(b, c, a) - .5) * wob; V.z += (hash(c, a, b) - .5) * wob; }
      this.p.push(V.x, V.y, V.z); const s = o.shade ? o.shade(V) : 1; this.c.push(C.r * t * s, C.g * t * s, C.b * t * s); this.u.push(off);
    }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3, uv = new Float32Array(n * 2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals();
    const N = g.attributes.normal.array; for (let i = 0; i < n; i++) { const a = Math.abs(N[i * 3]), b = Math.abs(N[i * 3 + 1]), c = Math.abs(N[i * 3 + 2]), x = this.p[i * 3], y = this.p[i * 3 + 1], z = this.p[i * 3 + 2], o = this.u[i]; uv[i * 2] = (a > b && a > c ? z : x) * .8 + o; uv[i * 2 + 1] = (b >= a && b >= c ? z : y) * .8 + o * .37; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.p = this.c = this.u = null; return g;
  }
}

function canvas(n, draw) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; return t; }
export function textures() {
  const stone = canvas(128, (c, n) => {
    const d = c.createImageData(n, n); const noise = (x, y, f) => { const a = Math.floor(x * f), b = Math.floor(y * f), u = x * f - a, v = y * f - b, w = (i, j) => hash((i % f + f) % f, (j % f + f) % f, f), s = t => t * t * (3 - 2 * t); return (w(a, b) * (1 - s(u)) + w(a + 1, b) * s(u)) * (1 - s(v)) + (w(a, b + 1) * (1 - s(u)) + w(a + 1, b + 1) * s(u)) * s(v); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, a = noise(u, v, 5) * .45 + noise(u, v, 14) * .33 + noise(u, v, 40) * .3, k = 150 + a * 95 - (hash(x, y, 2) > .965 ? 60 : 0), i = (y * n + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = k; d.data[i + 3] = 255; }
    c.putImageData(d, 0, 0); c.lineWidth = 1;
    for (let k = 0; k < 9; k++) { let x = hash(k, 1, 7) * n, y = hash(k, 2, 7) * n, a = hash(k, 3, 7) * 6.28; c.strokeStyle = k % 3 ? 'rgba(20,20,26,.55)' : 'rgba(255,255,255,.25)'; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 8; j++) { a += (hash(k, j, 9) - .5) * 1.5; x += Math.cos(a) * 5; y += Math.sin(a) * 5; c.lineTo(x, y); } c.stroke(); }
  });
  const web = canvas(64, (c, n) => { c.strokeStyle = 'rgba(205,215,225,.75)'; c.lineWidth = 1; for (let k = 0; k < 6; k++) { const a = k / 5 * Math.PI / 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * n, Math.sin(a) * n); c.stroke(); } for (let r = 12; r < n; r += 11) { c.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 5 * Math.PI / 2, q = r * (k % 2 ? .9 : 1); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.stroke(); } });
  return { stone, web };
}

export const LOOK = [
  { floor: '#8d929c', wall: '#8b8d97', moss: '#5d6c48', cloth: '#7a2b26', fire: '#ff9a45', sky: '#7f96c4', ground: '#3a4157', ambient: 1.0, wet: '#1b2732' },
  { floor: '#70858c', wall: '#73858c', moss: '#48694f', cloth: '#2f5560', fire: '#ffa552', sky: '#6f9fc0', ground: '#27414d', ambient: .9, wet: '#16303a' },
  { floor: '#a09a90', wall: '#918b86', moss: '#6c6b55', cloth: '#4c3458', fire: '#ffb066', sky: '#8a8fc4', ground: '#35324c', ambient: .8, wet: '#241d27' },
  { floor: '#7f7d80', wall: '#7a767a', moss: '#5b4a42', cloth: '#7d4a2c', fire: '#ff9440', sky: '#7a83a8', ground: '#40282a', ambient: .74, wet: '#2b1713' } ];

export function wallBlocks(look) {
  return [0, 1, 2].map(v => { const k = new Kit(); k.add('box', .5, 1.2, .5, .9, 2.4, .9, '#2b2d34');
    for (let c = 0; c < 5; c++) for (let b = 0; b < 2; b++) { const a = (c + v) % 2, y = c * .5 + .25, q = (b + .5) * .5; const o = { rough: .055, tone: .42, uv: hash(c, b, v) * 7 }; k.add('box', a ? q : .5, y, a ? .5 : q, a ? .475 : .985, .47, a ? .985 : .475, look.wall, 0, 0, 0, o); }
    return k.build(); });
}
const wood = '#8b7558', dark = '#50443a', iron = '#5f646e', bone = '#d8cfb4';
export const PROPS = {
  crate(k, p) { const s = .68 + p.seed * .14, P = at(p); k.add('box', 0, s / 2, 0, s, s, s, wood, 0, 0, 0, { parent: P, tone: .2, rough: .02 }); for (const y of [.06, s - .06]) for (const a of [-1, 1]) { k.add('box', 0, y, a * s / 2, s + .06, .1, .06, dark, 0, 0, 0, { parent: P }); k.add('box', a * s / 2, y, 0, .06, .1, s + .06, dark, 0, 0, 0, { parent: P }); } k.add('box', 0, s / 2, s / 2 + .01, .09, s * 1.15, .05, dark, 0, 0, .7, { parent: P }); k.add('box', s / 2 + .01, s / 2, 0, .05, s * 1.15, .09, dark, .7, 0, 0, { parent: P }); if (p.seed > .6) k.add('box', .04, s + .2, .03, .42, .4, .42, '#7c684e', 0, .5, 0, { parent: P, tone: .3, rough: .02 }); },
  barrel(k, p) { const P = at(p); k.add('drum', 0, .22, 0, .6, .44, .6, wood, 0, 0, 0, { parent: P, pinch: 1.16, tone: .2 }); k.add('drum', 0, .62, 0, .7, .4, .7, '#7f6a50', 0, 0, 0, { parent: P, pinch: .86 }); for (const y of [.14, .44, .74]) k.add('drum', 0, y, 0, y === .44 ? .74 : .68, .07, y === .44 ? .74 : .68, iron, 0, 0, 0, { parent: P }); k.add('drum', 0, .83, 0, .5, .03, .5, dark, 0, 0, 0, { parent: P }); },
  pillar(k, p, look) { k.add('box', p.x, .14, p.z, .98, .28, .98, look.wall, 0, 0, 0, { rough: .05, tone: .2 }); for (let n = 0; n < 4; n++) k.add('tube', p.x, .5 + n * .48, p.z, .68, .46, .68, look.wall, 0, n * .4, 0, { rough: .05, tone: .35 }); k.add('box', p.x, 2.34, p.z, .92, .26, .92, look.wall, 0, 0, 0, { rough: .05, tone: .2 }); },
  rubble(k, p, look) { for (let n = 0; n < 9; n++) { const a = hash(p.x, n, p.z) * 6.28, d = hash(n, p.z, p.x) * .42, s = .14 + hash(n, 4, p.x) * .3; k.add('lump', p.x + Math.cos(a) * d, s * .32, p.z + Math.sin(a) * d, s * 1.3, s, s, look.wall, a, a * 2, 0, { tone: .4, rough: .04 }); } },
  pebbles(k, p, look) { for (let n = 0; n < 5; n++) { const a = n * 2.4 + p.seed * 6, s = .05 + hash(n, p.x, 1) * .09; k.add('lump', p.x + Math.cos(a) * .25, s * .4, p.z + Math.sin(a) * .25, s, s, s, look.floor, a, a, 0, { tone: .4 }); } },
  bones(k, p) { for (let n = 0; n < (p.soft ? 3 : 8); n++) { const a = n * 1.9 + p.seed * 6, d = .1 + .28 * hash(n, p.x, p.z); k.add('box', p.x + Math.cos(a) * d, .04 + (p.soft ? 0 : n * .02), p.z + Math.sin(a) * d, .3, .05, .05, bone, 0, a * 2, 0, { tone: .25 }); } if (p.seed > .5 || !p.soft) skull(k, p.x, .1, p.z, .19, p.rot); },
  skulls(k, p) { for (let n = 0; n < 9; n++) { const r = n < 5 ? .24 : n < 8 ? .14 : 0, a = n * 1.256 + (n < 5 ? 0 : .6); skull(k, p.x + Math.cos(a) * r, .12 + (n < 5 ? 0 : n < 8 ? .19 : .36), p.z + Math.sin(a) * r, .23, a); } },
  sarcophagus(k, p, look) { k.add('box', p.x, .24, p.z, .86, .48, .92, look.wall, 0, 0, 0, { rough: .03, tone: .2 }); k.add('box', p.x, .54, p.z, .96, .14, .99, look.floor, 0, p.seed * .24 - .1, 0, { rough: .03 }); k.add('box', p.x, .64, p.z, .2, .09, .62, look.wall, 0, p.seed * .24 - .1, 0); k.add('box', p.x, .64, p.z - .1, .5, .09, .16, look.wall, 0, p.seed * .24 - .1, 0); },
  anvil(k, p) { k.add('drum', p.x, .2, p.z, .62, .4, .62, dark, 0, 0, 0, { tone: .2 }); const P = at(p); k.add('box', 0, .46, 0, .26, .16, .22, iron, 0, 0, 0, { parent: P }); k.add('box', 0, .62, 0, .62, .18, .28, iron, 0, 0, 0, { parent: P }); k.add('cone', .42, .63, 0, .2, .3, .2, iron, 0, 0, -1.57, { parent: P }); k.add('box', -.1, .76, .05, .1, .09, .42, '#8b8f97', 0, .5, 0, { parent: P }); },
  coal(k, p) { for (let n = 0; n < 12; n++) { const a = n * 2.4, d = .4 * Math.sqrt(n / 12); k.add('lump', p.x + Math.cos(a) * d, .2 - d * .3, p.z + Math.sin(a) * d, .26, .24, .26, n % 4 ? '#2e2c30' : '#7c3216', a, a, 0, { tone: .4 }); } },
  brazier(k, p) { for (let n = 0; n < 3; n++) { const a = n * 2.094 + .4; k.add('box', p.x + Math.cos(a) * .2, .36, p.z + Math.sin(a) * .2, .07, .78, .07, iron, Math.sin(a) * -.3, 0, Math.cos(a) * .3); } k.add('drum', p.x, .78, p.z, .5, .24, .5, iron, 0, 0, 0, { pinch: 1.4 }); k.add('drum', p.x, .9, p.z, .56, .05, .56, '#e8792a', 0, 0, 0, {}); for (let n = 0; n < 6; n++) k.add('lump', p.x + Math.cos(n) * .16, .93, p.z + Math.sin(n) * .16, .15, .12, .15, n % 2 ? '#ffae4a' : '#3b2a25', n, n, 0); },
  bars(k, p) { for (let n = 0; n < 5; n++) k.add('tube', p.x - .4 + n * .2, .95, p.z, .065, 1.9, .065, iron, 0, 0, 0, { tone: .2 }); for (const y of [.3, 1.1, 1.82]) k.add('box', p.x, y, p.z, 1, .07, .1, iron, 0, 0, 0); },
  shrine(k, p, look) { k.add('box', p.x, .12, p.z, .98, .24, .98, look.floor, 0, 0, 0, { rough: .03 }); k.add('box', p.x, .5, p.z, .56, .6, .56, look.wall, 0, 0, 0, { rough: .03 }); k.add('box', p.x, .84, p.z, .8, .12, .8, look.floor, 0, 0, 0, { rough: .03 }); k.add('taper', p.x, 1.28, p.z, .34, .78, .34, '#6f7c92', 0, .5, 0, { rough: .03 }); k.add('box', p.x, 1.3, p.z, .16, .34, .4, '#9fdcff', 0, .6, 0); },
  banner(k, p, look) { const P = at({ x: p.x + p.dx * .02, z: p.z + p.dz * .02, rot: p.dx ? Math.PI / 2 : 0 }); k.add('box', 0, 2.12, .05, .74, .06, .06, dark, 0, 0, 0, { parent: P }); for (let n = 0; n < 5; n++) k.add('box', 0, 1.96 - n * .24, .05 + Math.sin(n) * .012, .6, .245, .025, look.cloth, 0, 0, 0, { parent: P, tone: .25 }); k.add('box', 0, 1.62, .08, .22, .22, .02, '#b08d4a', 0, 0, .785, { parent: P }); for (const a of [-.2, 0, .2]) k.add('box', a, .84 - (a ? 0 : .06), .05, .18, .2, .025, look.cloth, 0, 0, .1 * Math.sign(a), { parent: P }); },
  chain(k, p) { for (let n = 0; n < 9; n++) k.add('ring', p.x + p.dx * .08, 2.2 - n * .15, p.z + p.dz * .08, .13, .18, .2, iron, 0, n % 2 ? 1.57 : 0, 0); },
};
function at(p) { return new THREE.Matrix4().makeRotationY(p.rot || 0).setPosition(p.x, 0, p.z); }
function skull(k, x, y, z, s, a) { const P = at({ x, z, rot: a }); k.add('ball', 0, y, 0, s, s * .95, s * 1.1, bone, 0, 0, 0, { parent: P }); k.add('box', 0, y - s * .42, s * .25, s * .55, s * .35, s * .5, bone, 0, 0, 0, { parent: P }); for (const e of [-1, 1]) k.add('box', e * s * .22, y, s * .48, s * .24, s * .26, s * .14, '#17130f', 0, 0, 0, { parent: P }); }
export function sconce(l) { const k = new Kit(), P = at({ x: l.x, z: l.z, rot: Math.atan2(l.dx, l.dz) }); k.add('box', 0, 1.18, .05, .2, .3, .1, iron, 0, 0, 0, { parent: P }); k.add('box', 0, 1.24, .17, .08, .07, .24, iron, 0, 0, 0, { parent: P }); k.add('tube', 0, 1.33, .26, .1, .46, .1, wood, .22, 0, 0, { parent: P }); k.add('drum', 0, 1.53, .31, .17, .12, .17, iron, .22, 0, 0, { parent: P }); k.add('ball', 0, 1.6, .32, .13, .1, .13, '#ffb45c', 0, 0, 0, { parent: P }); return k; }
export function chestParts() { const a = new Kit(), b = new Kit(); a.add('box', 0, .2, 0, .74, .4, .5, wood, 0, 0, 0, { tone: .2 }); for (const x of [-.33, 0, .33]) a.add('box', x, .2, 0, .08, .42, .54, '#9a7a3c'); a.add('box', 0, .385, 0, .62, .05, .38, '#1a120c'); b.add('tube', 0, .02, .25, .5, .74, .5, wood, 0, 0, 1.5708, { tone: .15 }); for (const x of [-.33, 0, .33]) b.add('tube', x, .02, .25, .55, .08, .55, '#9a7a3c', 0, 0, 1.5708); b.add('box', 0, .0, .53, .14, .16, .06, '#d9b45a'); return [a.build(), b.build()]; }
export function doorPanel(locked) { const k = new Kit(), w = locked ? '#5e5146' : wood; for (let n = 0; n < 4; n++) k.add('box', .125 + n * .245, .92, 0, .235, 1.84, .12, w, 0, 0, 0, { tone: .4, rough: .015 }); for (const y of [.35, 1.45]) k.add('box', .5, y, 0, .98, .12, .17, iron); k.add('ring', .82, .9, .09, .18, .18, .2, '#b8975a'); k.add('ring', .82, .9, -.09, .18, .18, .2, '#b8975a'); if (locked) { k.add('box', .9, .92, 0, .26, .34, .24, '#c79a3e'); k.add('box', .9, .9, 0, .07, .14, .27, '#1c140c'); } return k.build(); }
export function doorFrame(d, look) { const k = new Kit(); for (const s of [-1.06, 1.06]) k.add('box', d.x + (d.alongX ? 0 : s), 1.05, d.z + (d.alongX ? s : 0), .34, 2.1, .34, look.wall, 0, 0, 0, { rough: .04, tone: .2 }); return k; }
export function spikePlate() { const a = new Kit(), b = new Kit(); a.add('box', 0, .012, 0, .94, .05, .94, '#4c5059', 0, 0, 0, { tone: .1 }); for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) { a.add('drum', (x - 1) * .28, .035, (z - 1) * .28, .15, .03, .15, '#121318'); b.add('cone', (x - 1) * .28, -.3, (z - 1) * .28, .12, .62, .12, '#b9c0ca'); } return [a.build(), b.build()]; }
export function blade() { const k = new Kit(); k.add('box', 0, -1.3, 0, .07, 2.0, .07, iron); k.add('drum', 0, -2.35, 0, .84, .05, .84, '#aab2bd', 1.5708, 0, 0, {}); k.add('drum', 0, -2.35, 0, .3, .1, .3, iron, 1.5708, 0, 0); return k.build(); }
export function keyMesh() { const k = new Kit(); k.add('ring', 0, .22, 0, .26, .26, .5, '#f0c35a'); k.add('box', 0, 0, 0, .06, .34, .06, '#f0c35a'); k.add('box', .07, -.12, 0, .12, .06, .06, '#f0c35a'); k.add('box', .06, -.02, 0, .1, .05, .06, '#f0c35a'); return k.build(); }
export function potionMesh() { const k = new Kit(); k.add('ball', 0, .14, 0, .27, .26, .27, '#c8403a'); k.add('tube', 0, .3, 0, .1, .14, .1, '#d8e2e6'); k.add('tube', 0, .39, 0, .12, .07, .12, '#7b5a38'); return k.build(); }

// --- living things: groups of limbs that the animator turns ---------------
// Each kind is modelled once; every later monster shares its geometry.
const shapes = new Map(); let maker = '', part = 0; const kind = name => { maker = name; part = 0; };
const limb = (draw, mat, x = 0, y = 0, z = 0) => { const id = maker + part++; if (!shapes.has(id)) { const k = new Kit(); draw(k); shapes.set(id, k.build()); } const m = new THREE.Mesh(shapes.get(id), mat); m.castShadow = true; m.position.set(x, y, z); return m; };
const glow = (color, size, ...at) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color }); for (const [x, y, z] of at) { const e = new THREE.Mesh(BASE.box, m); e.scale.setScalar(size); e.position.set(x, y, z); g.add(e); } return g; };
export function makeHero(mat) {
  kind('hero');
  const root = new THREE.Group(), body = new THREE.Group(), steel = '#a3acb8', mail = '#6d7683', leather = '#6d4a30', red = '#8e3a2c'; root.add(body);
  const leg = x => limb(k => { k.add('box', 0, -.16, 0, .15, .34, .17, '#4f4438'); k.add('box', 0, -.38, .015, .16, .2, .19, leather); k.add('box', 0, -.48, .05, .17, .09, .28, '#3b2a1e'); k.add('box', 0, -.27, .08, .14, .12, .05, steel); }, mat, x, .53, 0), legL = leg(-.11), legR = leg(.11);
  const torso = limb(k => { k.add('box', 0, .07, 0, .36, .16, .25, leather); k.add('taper', 0, .3, 0, .5, .42, .34, mail, Math.PI, .52, 0); k.add('box', 0, .33, .1, .32, .3, .16, steel, -.08); k.add('box', 0, .33, .19, .04, .28, .03, '#d5dce4'); k.add('box', 0, .08, .13, .1, .09, .04, '#d9b45a'); k.add('box', 0, -.06, .11, .28, .2, .05, red); k.add('box', 0, -.06, -.11, .3, .2, .05, red); for (const s of [-1, 1]) { k.add('ball', s * .25, .49, 0, .24, .2, .28, steel); k.add('box', s * .27, .41, 0, .17, .05, .25, '#767f8c'); } k.add('drum', 0, .56, -.01, .4, .1, .34, red); }, mat, 0, .53, 0);
  const head = limb(k => { k.add('ball', 0, .15, -.02, .37, .4, .4, red); k.add('cone', 0, .29, -.12, .27, .3, .27, red, -.9); k.add('box', 0, .12, .13, .22, .23, .12, '#2a1712'); k.add('box', 0, .1, .155, .16, .17, .1, '#e0ab82'); k.add('box', 0, .04, .2, .14, .07, .05, '#6a4028'); k.add('box', -.04, .13, .21, .03, .035, .02, '#1b1210'); k.add('box', .04, .13, .21, .03, .035, .02, '#1b1210'); }, mat, 0, 1.1, 0);
  const arm = (x, draw) => limb(k => { k.add('box', 0, -.13, 0, .13, .28, .14, mail); k.add('box', 0, -.33, .0, .12, .2, .13, leather); k.add('box', 0, -.32, .05, .13, .14, .06, steel); k.add('box', 0, -.46, .01, .12, .1, .12, '#4a3222'); draw(k); }, mat, x, .99, 0);
  const torch = arm(-.27, k => { k.add('tube', 0, -.46, .16, .07, .62, .07, '#8b7558', 1.25); k.add('drum', 0, -.38, .44, .13, .14, .13, '#4d4038', 1.25); });
  const tip = new THREE.Object3D(); tip.position.set(0, -.34, .54); torch.add(tip);
  const sword = arm(.27, k => { k.add('box', 0, -.46, .08, .06, .06, .2, '#4a2f20', 0, 0, 0); k.add('box', 0, -.46, .19, .26, .06, .05, '#d9b45a'); k.add('box', 0, -.46, .58, .085, .03, .74, '#dfe6ee'); k.add('box', 0, -.46, .58, .03, .045, .7, '#9aa5b3'); k.add('cone', 0, -.46, 1.0, .085, .14, .03, '#dfe6ee', 1.5708); k.add('ball', 0, -.46, -.03, .08, .08, .08, '#d9b45a'); });
  body.add(legL, legR, torso, head, torch, sword); torch.castShadow = false;
  const g = new THREE.PlaneGeometry(1, 1, 4, 7); const cloak = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#8a3326', side: THREE.DoubleSide })); cloak.castShadow = true; cloak.frustumCulled = false;
  return { root, body, legL, legR, torso, head, torch, sword, tip, cloak, chain: Array.from({ length: 8 }, () => new THREE.Vector3()), old: Array.from({ length: 8 }, () => new THREE.Vector3()) };
}
export function makeSkeleton(mat, boss) {
  kind(boss ? 'boss' : 'skeleton');
  const root = new THREE.Group(), body = new THREE.Group(), b = boss ? '#c9bda0' : '#ddd5bd', rust = '#8d7768'; root.add(body);
  const leg = x => limb(k => { k.add('box', 0, -.13, 0, .075, .26, .075, b); k.add('box', 0, -.27, .01, .1, .08, .1, b); k.add('box', 0, -.39, 0, .065, .22, .065, b); k.add('box', 0, -.5, .05, .1, .06, .22, b); }, mat, x, .53, 0), legL = leg(-.1), legR = leg(.1);
  const torso = limb(k => { k.add('box', 0, .03, 0, .27, .12, .15, b); k.add('box', 0, .2, -.03, .07, .34, .07, b); for (let n = 0; n < 4; n++) { k.add('box', 0, .2 + n * .08, .03, .3 - n * .012 + (n === 2 ? .03 : 0), .038, .2, b); } k.add('box', 0, .3, .14, .05, .26, .03, b); k.add('box', 0, .5, -.01, .42, .06, .09, b); if (boss) { for (const s of [-1, 1]) { k.add('ball', s * .28, .5, 0, .28, .22, .3, '#5d6270'); k.add('cone', s * .34, .63, 0, .08, .2, .08, '#8d94a2', 0, 0, -s * .5); } k.add('box', 0, .32, .1, .34, .3, .14, '#4f5562'); k.add('box', 0, -.08, .09, .3, .24, .04, '#4a2f4c'); } else { k.add('box', 0, -.06, .06, .22, .16, .04, '#54493f'); } }, mat, 0, .53, 0);
  const head = limb(k => { k.add('ball', 0, .15, 0, .29, .28, .32, b); k.add('box', 0, .02, .07, .17, .09, .17, b); for (const e of [-1, 1]) k.add('box', e * .065, .14, .135, .08, .08, .06, '#14100e'); k.add('box', 0, .07, .15, .035, .05, .03, '#14100e'); if (boss) { k.add('drum', 0, .25, 0, .36, .13, .36, '#5d6270'); for (const e of [-1, 1]) { k.add('cone', e * .24, .36, 0, .11, .34, .11, '#d9cba6', 0, 0, -e * .8); } } }, mat, 0, 1.06, 0);
  const eyes = glow(boss ? '#ff7a3c' : '#9be4ff', boss ? .055 : .05, [-.065, .14, .17], [.065, .14, .17]); head.add(eyes);
  const arm = (x, draw) => limb(k => { k.add('box', 0, -.13, 0, .06, .26, .06, b); k.add('box', 0, -.34, 0, .055, .2, .055, b); k.add('box', 0, -.46, 0, .08, .08, .08, b); draw(k); }, mat, x, 1.0, 0);
  const sword = arm(.25, boss ? k => { k.add('tube', 0, -.46, .36, .07, 1.0, .07, '#6b4a33', 1.5708); k.add('box', 0, -.46, .86, .34, .34, .46, '#6a707d', 0, 0, 0, { rough: .03 }); k.add('box', 0, -.46, .86, .38, .1, .5, '#3e434d'); } : k => { k.add('box', 0, -.46, .14, .22, .05, .05, rust); k.add('box', 0, -.46, .47, .08, .03, .64, '#a79b92', 0, 0, 0, { rough: .02 }); });
  const shield = arm(-.25, boss ? () => {} : k => { k.add('drum', -.03, -.36, .12, .54, .06, .54, '#7a5638', 1.5708, 0, 0, { tone: .2 }); k.add('drum', -.03, -.36, .15, .17, .07, .17, iron, 1.5708); k.add('ring', -.03, -.36, .14, .54, .54, .6, iron); });
  body.add(legL, legR, torso, head, sword, shield); if (boss) body.scale.setScalar(1.75);
  return { root, body, legL, legR, torso, head, sword, shield, eyes };
}
export function makeRat(mat) {
  kind('rat');
  const root = new THREE.Group(), body = new THREE.Group(), fur = '#7a675a'; root.add(body);
  const torso = limb(k => { k.add('ball', 0, 0, -.12, .36, .34, .5, fur, 0, 0, 0, { tone: .15 }); k.add('ball', 0, -.01, .12, .29, .28, .36, '#84705f'); k.add('box', 0, .15, -.1, .06, .05, .4, '#54453b'); }, mat, 0, .24, 0);
  const head = limb(k => { k.add('ball', 0, 0, .06, .22, .2, .26, '#8b7767'); k.add('cone', 0, -.02, .22, .15, .2, .13, '#8b7767', 1.5708); k.add('ball', 0, -.01, .32, .05, .05, .05, '#d08a86'); for (const e of [-1, 1]) { k.add('drum', e * .09, .1, 0, .12, .03, .12, '#b88379', 1.2, 0, e * .3); } k.add('box', 0, -.07, .26, .04, .05, .02, '#eee4cc'); }, mat, 0, .26, .26);
  head.add(glow('#ff5a3a', .042, [-.07, .035, .15], [.07, .035, .15]));
  const legs = [[-.12, .14], [.12, .14], [-.13, -.24], [.13, -.24]].map(([x, z]) => limb(k => { k.add('box', 0, -.07, 0, .06, .16, .07, '#63534a'); k.add('box', 0, -.14, .03, .07, .035, .11, '#c08f86'); }, mat, x, .16, z));
  const tail = [0, 1, 2].map(n => limb(k => k.add('box', 0, 0, -.11, .05 - n * .012, .05 - n * .012, .24, '#b88379'), mat, 0, 0, n ? -.22 : -.36)); tail[0].position.y = .24; tail[0].add(tail[1]); tail[1].add(tail[2]);
  body.add(torso, head, tail[0], ...legs); return { root, body, torso, head, legs, tail };
}
export function makeSlime(mat) {
  kind('slime');
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = limb(k => { k.add('dome', 0, 0, 0, 1, 1.15, 1, '#86a860', 0, 0, 0, { shade: v => .62 + v.y * .8 }); k.add('lump', .12, .28, -.05, .26, .22, .26, '#58703f'); for (let n = 0; n < 7; n++) k.add('ball', Math.cos(n * .9) * .44, .05, Math.sin(n * .9) * .44, .24, .13, .24, '#6f9150'); k.add('ball', -.16, .44, .16, .12, .09, .12, '#cfe0a8'); }, mat);
  const eyes = glow('#f2ff9a', .1, [-.17, .34, .4], [.17, .34, .4]); body.add(skin, eyes); return { root, body, skin, eyes };
}
