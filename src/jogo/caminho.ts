// Caminhos pela cafeteria: uma grade por andar + A* e colisão deslizante.
import { OBSTACULOS, SALAS, type Sala } from './planta.js';
import type { Par, Trio } from './tipos.js';
/** Os pontos por onde passar e o comprimento total. */
export type Rota = Par[] & { total: number };
const C = 0.16,
  FOLGA = 0.2;
export const livre = (x: number, z: number, f: number = FOLGA, an = 0): boolean => {
  const S = SALAS[an];
  if (!S) return false;
  if (x < S.x0 + f || x > S.x1 - f || z < S.z0 + f || z > S.z1 - f) return false;
  for (const o of OBSTACULOS)
    if (
      o.an === an &&
      ('raio' in o
        ? Math.hypot(x - o.x, z - o.z) < o.raio + f * 0.8
        : x > o.x0 - f && x < o.x1 + f && z > o.z0 - f && z < o.z1 + f)
    )
      return false;
  return true;
};
interface Mapa {
  S: Sala;
  NX: number;
  NZ: number;
  px: (i: number) => number;
  pz: (j: number) => number;
  grade: Uint8Array;
}
const mapas = SALAS.map((S, an): Mapa => {
  const NX = Math.floor((S.x1 - S.x0) / C),
    NZ = Math.floor((S.z1 - S.z0) / C),
    px = (i: number): number => S.x0 + (i + 0.5) * C,
    pz = (j: number): number => S.z0 + (j + 0.5) * C,
    grade = new Uint8Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) grade[j * NX + i] = livre(px(i), pz(j), FOLGA, an) ? 1 : 0;
  return { S, NX, NZ, px, pz, grade };
});
const cel = (m: Mapa, x: number, z: number): Par => [
  Math.min(m.NX - 1, Math.max(0, Math.floor((x - m.S.x0) / C))),
  Math.min(m.NZ - 1, Math.max(0, Math.floor((z - m.S.z0) / C))),
];
function perto(m: Mapa, x: number, z: number): Par | null {
  const { NX, NZ, grade } = m,
    [i, j] = cel(m, x, z);
  if (grade[j * NX + i]) return [i, j];
  let r: Par | null = null,
    d = 1e9;
  for (let b = -12; b <= 12; b++)
    for (let a = -12; a <= 12; a++) {
      const I = i + a,
        J = j + b;
      if (I < 0 || J < 0 || I >= NX || J >= NZ || !grade[J * NX + I]) continue;
      const q = a * a + b * b;
      if (q < d) {
        d = q;
        r = [I, J];
      }
    }
  return r;
}
const visada = (a: Par, b: Par, an: number): boolean => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.ceil(d / 0.07);
  for (let i = 1; i < n; i++)
    if (!livre(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, FOLGA * 0.92, an)) return false;
  return true;
};

export const mede = (l: Par[]): Rota => {
  let total = 0;
  for (let i = 1; i < l.length; i++) total += Math.hypot(l[i]![0] - l[i - 1]![0], l[i]![1] - l[i - 1]![1]);
  return Object.assign(l, { total });
};
export function rota(x0: number, z0: number, x1: number, z1: number, an = 0): Rota | null {
  const m = mapas[an];
  if (!m) return null;
  const { NX, NZ, grade, px, pz } = m,
    A = perto(m, x0, z0),
    B = perto(m, x1, z1);
  if (!A || !B) return null;
  const g = new Float32Array(NX * NZ).fill(1e9),
    de = new Int32Array(NX * NZ).fill(-1),
    fim = B[1] * NX + B[0],
    ini = A[1] * NX + A[0],
    fila: Par[] = [[0, ini]];
  g[ini] = 0;
  while (fila.length) {
    let k = 0;
    for (let i = 1; i < fila.length; i++) if (fila[i]![0] < fila[k]![0]) k = i;
    const n = fila[k]![1],
      ultimo = fila.pop()!;
    if (k < fila.length) fila[k] = ultimo;
    if (n === fim) break;
    const i = n % NX,
      j = (n / NX) | 0;
    for (let b = -1; b <= 1; b++)
      for (let a = -1; a <= 1; a++) {
        if (!a && !b) continue;
        const I = i + a,
          J = j + b;
        if (I < 0 || J < 0 || I >= NX || J >= NZ) continue;
        const q = J * NX + I;
        if (!grade[q] || (a && b && (!grade[j * NX + I] || !grade[J * NX + i]))) continue;
        const c = g[n]! + (a && b ? 1.414 : 1);
        if (c < g[q]! - 1e-4) {
          g[q] = c;
          de[q] = n;
          fila.push([c + Math.hypot(I - B[0], J - B[1]), q]);
        }
      }
  }
  if (g[fim]! > 1e8) return null;
  const p: Par[] = [];
  for (let n = fim; n >= 0; n = de[n]!) p.push([px(n % NX), pz((n / NX) | 0)]);
  p.reverse();
  if (livre(x1, z1, FOLGA, an)) p[p.length - 1] = [x1, z1];
  p[0] = [x0, z0];
  const r: Par[] = [p[0]];
  let k = 0;
  while (k < p.length - 1) {
    let q0 = k + 1;
    for (let q = p.length - 1; q > k + 1; q--)
      if (visada(p[k]!, p[q]!, an)) {
        q0 = q;
        break;
      }
    r.push(p[q0]!);
    k = q0;
  }
  return mede(r);
}
/** Onde se está depois de andar d metros: x, z e a direção. */
export function noCaminho(r: Par[], d: number): Trio {
  for (let i = 1; i < r.length; i++) {
    const de = r[i - 1]!,
      dx = r[i]![0] - de[0],
      dz = r[i]![1] - de[1],
      L = Math.hypot(dx, dz);
    if (d <= L || i === r.length - 1) {
      const k = L ? Math.min(1, d / L) : 1;
      return [de[0] + dx * k, de[1] + dz * k, Math.atan2(dx, dz)];
    }
    d -= L;
  }
  return [...(r[0] ?? [0, 0]), 0];
}
