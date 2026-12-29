// Peças simples (cilindros, caixas, tornos) para montar os objetos pequenos: xícaras e notebooks.
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
// A cor pode ser '#hex' ou [r, g, b]. Valores acima de 1 brilham sozinhos: lâmpadas, telas e néon.
// junta os vértices repetidos: a placa de vídeo calcula cada um uma vez só
const magras = new WeakMap();
function enxuta(g) {
  if (magras.has(g)) return magras.get(g);
  const A = g.attributes.position, B = g.attributes.normal, n = g.index?.count ?? A.count, visto = new Map(), p = [], q = [], I = [];
  for (let k = 0; k < n; k++) { const i = g.index ? g.index.getX(k) : k, v = [A.getX(i), A.getY(i), A.getZ(i), B.getX(i), B.getY(i), B.getZ(i)], c = v.map(x => Math.round(x * 1e4)).join(); let j = visto.get(c); if (j === undefined) { visto.set(c, j = p.length / 3); p.push(v[0], v[1], v[2]); q.push(v[3], v[4], v[5]); } I.push(j); }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); f.setIndex(I); magras.set(g, f); return f;
}
export class Molde {
  constructor() { this.P = []; this.N = []; this.C = []; this.B = []; this.I = []; }
  add(g, p = [0, 0, 0], o = {}) {
    const f = enxuta(g), s = o.s ?? 1, base = this.P.length / 3; _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...(o.r ?? [0, 0, 0]))), Array.isArray(s) ? _s.set(...s) : _s.set(s, s, s));
    if (o.em) _m.premultiply(o.em); _n.getNormalMatrix(_m); const A = f.attributes.position, B = f.attributes.normal; Array.isArray(o.c) ? _c.setRGB(...o.c) : _c.set(o.c ?? '#ffffff');
    for (let i = 0; i < A.count; i++) { _v.fromBufferAttribute(A, i).applyMatrix4(_m); this.P.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(B, i).applyMatrix3(_n).normalize(); this.N.push(_v.x, _v.y, _v.z); this.C.push(_c.r, _c.g, _c.b); this.B.push(o.osso ?? 0); }
    // peça espelhada (escala negativa) precisa inverter a ordem dos vértices
    const I = f.index.array, vira = _m.determinant() < 0; for (let i = 0; i < I.length; i += 3) this.I.push(base + I[i], base + I[i + (vira ? 2 : 1)], base + I[i + (vira ? 1 : 2)]);
    return this;
  }
  geo(comOssos) {
    const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.P], ['normal', this.N], ['color', this.C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(this.I);
    if (comOssos) { const n = this.B.length, I = new Uint16Array(n * 4), W = new Float32Array(n * 4); this.B.forEach((b, i) => { I[i * 4] = b; W[i * 4] = 1; }); g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); }
    return g;
  }
}
const guarda = new Map(), memo = (k, f) => { if (!guarda.has(k)) guarda.set(k, f()); return guarda.get(k); };
export const esf = (r = 1, n = 16) => memo(`e${r},${n}`, () => new THREE.SphereGeometry(r, n, Math.max(6, n * .7 | 0)));
export const cil = (a, b, h, n = 16) => memo(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n));
export const cone = (r, h, n = 14) => memo(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n));
export const cubo = (x, y, z) => memo(`b${x},${y},${z}`, () => new THREE.BoxGeometry(x, y, z));
export const rosca = (R, r, a = Math.PI * 2, n = 18) => memo(`t${R},${r},${a},${n}`, () => new THREE.TorusGeometry(R, r, 7, n, a));
export const capsula = (r, h, n = 10) => memo(`p${r},${h},${n}`, () => new THREE.CapsuleGeometry(r, h, 4, n));
export const torno = (pts, n = 20) => memo('l' + n + pts, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n));
// caixa de cantos arredondados, com 108 triângulos
export const caixa = (x, y, z, r = .04) => memo(`r${x},${y},${z},${r}`, () => {
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, h = [x / 2, y / 2, z / 2], k = Math.min(r, ...h.map(v => v * .98));
  for (let i = 0; i < P.count; i++) {
    const p = [P.getX(i), P.getY(i), P.getZ(i)].map((v, a) => Math.sign(v) * (Math.abs(v) > .4 ? h[a] : h[a] - k)), d = p.map((v, a) => v - Math.sign(v) * Math.min(Math.abs(v), h[a] - k)), L = Math.hypot(...d) || 1;
    P.setXYZ(i, ...p.map((v, a) => v - d[a] + d[a] / L * k)); N.setXYZ(i, ...d.map(v => v / L));
  }
  return g;
});
