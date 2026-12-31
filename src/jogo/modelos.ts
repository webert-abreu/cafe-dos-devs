// Peças simples (cilindros, caixas, tornos) para montar os objetos pequenos: xícaras e notebooks.
import * as THREE from 'three';
import type { Par, Trio } from './tipos.js';

const _m = new THREE.Matrix4(),
  _n = new THREE.Matrix3(),
  _v = new THREE.Vector3(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _c = new THREE.Color(),
  _s = new THREE.Vector3(),
  _p = new THREE.Vector3();
// A cor pode ser '#hex' ou [r, g, b]. Valores acima de 1 brilham sozinhos: lâmpadas, telas e néon.
// junta os vértices repetidos: a placa de vídeo calcula cada um uma vez só
const magras = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
function enxuta(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const ja = magras.get(g);
  if (ja) return ja;
  const A = g.getAttribute('position'),
    B = g.getAttribute('normal'),
    n = g.index?.count ?? A.count,
    visto = new Map<string, number>(),
    p: number[] = [],
    q: number[] = [],
    I: number[] = [];
  for (let k = 0; k < n; k++) {
    const i = g.index ? g.index.getX(k) : k,
      v = [A.getX(i), A.getY(i), A.getZ(i), B.getX(i), B.getY(i), B.getZ(i)] as const,
      c = v.map(x => Math.round(x * 1e4)).join();
    let j = visto.get(c);
    if (j === undefined) {
      visto.set(c, (j = p.length / 3));
      p.push(v[0], v[1], v[2]);
      q.push(v[3], v[4], v[5]);
    }
    I.push(j);
  }
  const f = new THREE.BufferGeometry();
  f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  f.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3));
  f.setIndex(I);
  magras.set(g, f);
  return f;
}
/** r: giro; s: escala; c: cor; em: matriz de quem carrega a peça; osso: a parte do corpo que ela segue. */
export interface Jeito {
  r?: Trio | undefined;
  s?: number | Trio | undefined;
  c?: string | Trio | undefined;
  em?: THREE.Matrix4 | undefined;
  osso?: number | undefined;
}
export class Molde {
  P: number[] = [];
  N: number[] = [];
  C: number[] = [];
  B: number[] = [];
  I: number[] = [];
  add(g: THREE.BufferGeometry, p: Trio = [0, 0, 0], o: Jeito = {}): this {
    const f = enxuta(g),
      s = o.s ?? 1,
      base = this.P.length / 3;
    _m.compose(
      _p.set(...p),
      _q.setFromEuler(_e.set(...(o.r ?? ([0, 0, 0] as Trio)))),
      Array.isArray(s) ? _s.set(...s) : _s.set(s, s, s),
    );
    if (o.em) _m.premultiply(o.em);
    _n.getNormalMatrix(_m);
    const A = f.getAttribute('position'),
      B = f.getAttribute('normal');
    if (Array.isArray(o.c)) _c.setRGB(...o.c);
    else _c.set(o.c ?? '#ffffff');
    for (let i = 0; i < A.count; i++) {
      _v.fromBufferAttribute(A, i).applyMatrix4(_m);
      this.P.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(B, i).applyMatrix3(_n).normalize();
      this.N.push(_v.x, _v.y, _v.z);
      this.C.push(_c.r, _c.g, _c.b);
      this.B.push(o.osso ?? 0);
    }
    // peça espelhada (escala negativa) precisa inverter a ordem dos vértices
    const I = f.index?.array ?? [],
      vira = _m.determinant() < 0;
    for (let i = 0; i < I.length; i += 3)
      this.I.push(base + I[i]!, base + I[i + (vira ? 2 : 1)]!, base + I[i + (vira ? 1 : 2)]!);
    return this;
  }
  geo(comOssos = false): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    for (const [k, a] of [
      ['position', this.P],
      ['normal', this.N],
      ['color', this.C],
    ] as [string, number[]][])
      g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
    g.setIndex(this.I);
    if (comOssos) {
      const n = this.B.length,
        I = new Uint16Array(n * 4),
        W = new Float32Array(n * 4);
      this.B.forEach((b, i) => {
        I[i * 4] = b;
        W[i * 4] = 1;
      });
      g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
    }
    return g;
  }
}
const guarda = new Map<string, THREE.BufferGeometry>();
function memo(k: string, f: () => THREE.BufferGeometry): THREE.BufferGeometry {
  let g = guarda.get(k);
  if (!g) guarda.set(k, (g = f()));
  return g;
}
type Geo = THREE.BufferGeometry;
export const esf = (r = 1, n = 16): Geo =>
  memo(`e${r},${n}`, () => new THREE.SphereGeometry(r, n, Math.max(6, (n * 0.7) | 0)));
export const cil = (a: number, b: number, h: number, n = 16): Geo =>
  memo(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n));
export const cone = (r: number, h: number, n = 14): Geo =>
  memo(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n));
export const cubo = (x: number, y: number, z: number): Geo =>
  memo(`b${x},${y},${z}`, () => new THREE.BoxGeometry(x, y, z));
export const rosca = (R: number, r: number, a: number = Math.PI * 2, n = 18): Geo =>
  memo(`t${R},${r},${a},${n}`, () => new THREE.TorusGeometry(R, r, 7, n, a));
export const capsula = (r: number, h: number, n = 10): Geo =>
  memo(`p${r},${h},${n}`, () => new THREE.CapsuleGeometry(r, h, 4, n));
export const torno = (pts: Par[], n = 20): Geo =>
  memo(
    'l' + n + pts.join(),
    () =>
      new THREE.LatheGeometry(
        pts.map(p => new THREE.Vector2(...p)),
        n,
      ),
  );
const tres = (p: Trio, f: (v: number, eixo: 0 | 1 | 2) => number): Trio => [f(p[0], 0), f(p[1], 1), f(p[2], 2)];
// caixa de cantos arredondados, com 108 triângulos
export const caixa = (x: number, y: number, z: number, r = 0.04): Geo =>
  memo(`r${x},${y},${z},${r}`, () => {
    const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3).toNonIndexed(),
      P = g.getAttribute('position'),
      N = g.getAttribute('normal'),
      h: Trio = [x / 2, y / 2, z / 2],
      k = Math.min(r, ...h.map(v => v * 0.98));
    for (let i = 0; i < P.count; i++) {
      const p = tres([P.getX(i), P.getY(i), P.getZ(i)], (v, a) => Math.sign(v) * (Math.abs(v) > 0.4 ? h[a] : h[a] - k)),
        d = tres(p, (v, a) => v - Math.sign(v) * Math.min(Math.abs(v), h[a] - k)),
        L = Math.hypot(...d) || 1;
      P.setXYZ(i, ...tres(p, (v, a) => v - d[a] + (d[a] / L) * k));
      N.setXYZ(i, ...tres(d, v => v / L));
    }
    return g;
  });
