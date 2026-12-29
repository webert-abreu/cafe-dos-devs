// Caminhos pela cafeteria: uma grade por andar + A* e colisão deslizante.
import { OBSTACULOS, SALAS } from './planta.js';
const C = .16, FOLGA = .2;
export const livre = (x, z, f = FOLGA, an = 0) => {
  const S = SALAS[an]; if (x < S.x0 + f || x > S.x1 - f || z < S.z0 + f || z > S.z1 - f) return false;
  for (const o of OBSTACULOS) if (o.an === an && (o.raio ? Math.hypot(x - o.x, z - o.z) < o.raio + f * .8 : x > o.x0 - f && x < o.x1 + f && z > o.z0 - f && z < o.z1 + f)) return false;
  return true;
};
const mapas = SALAS.map((S, an) => { const NX = Math.floor((S.x1 - S.x0) / C), NZ = Math.floor((S.z1 - S.z0) / C), px = i => S.x0 + (i + .5) * C, pz = j => S.z0 + (j + .5) * C, grade = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) grade[j * NX + i] = livre(px(i), pz(j), FOLGA, an) ? 1 : 0; return { S, an, NX, NZ, px, pz, grade }; });
const cel = (m, x, z) => [Math.min(m.NX - 1, Math.max(0, Math.floor((x - m.S.x0) / C))), Math.min(m.NZ - 1, Math.max(0, Math.floor((z - m.S.z0) / C)))];
function perto(m, x, z) { const { NX, NZ, grade } = m, [i, j] = cel(m, x, z); if (grade[j * NX + i]) return [i, j]; let r = null, d = 1e9; for (let b = -12; b <= 12; b++) for (let a = -12; a <= 12; a++) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= NX || J >= NZ || !grade[J * NX + I]) continue; const q = a * a + b * b; if (q < d) { d = q; r = [I, J]; } } return r; }
const visada = (a, b, an) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .07); for (let i = 1; i < n; i++) if (!livre(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, FOLGA * .92, an)) return false; return true; };

export const mede = r => { r.total = 0; for (let i = 1; i < r.length; i++) r.total += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); return r; };
export function rota(x0, z0, x1, z1, an = 0) {
  const m = mapas[an], { NX, NZ, grade, px, pz } = m, A = perto(m, x0, z0), B = perto(m, x1, z1); if (!A || !B) return null;
  const g = new Float32Array(NX * NZ).fill(1e9), de = new Int32Array(NX * NZ).fill(-1), fim = B[1] * NX + B[0], ini = A[1] * NX + A[0], fila = [[0, ini]]; g[ini] = 0;
  while (fila.length) {
    let k = 0; for (let i = 1; i < fila.length; i++) if (fila[i][0] < fila[k][0]) k = i; const [, n] = fila[k]; fila[k] = fila.at(-1); fila.pop(); if (n === fim) break;
    const i = n % NX, j = (n / NX) | 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= NX || J >= NZ) continue; const q = J * NX + I; if (!grade[q] || (a && b && (!grade[j * NX + I] || !grade[J * NX + i]))) continue; const c = g[n] + (a && b ? 1.414 : 1); if (c < g[q] - 1e-4) { g[q] = c; de[q] = n; fila.push([c + Math.hypot(I - B[0], J - B[1]), q]); } }
  }
  if (g[fim] > 1e8) return null;
  const p = []; for (let n = fim; n >= 0; n = de[n]) p.push([px(n % NX), pz((n / NX) | 0)]); p.reverse();
  if (livre(x1, z1, FOLGA, an)) p[p.length - 1] = [x1, z1]; p[0] = [x0, z0];
  const r = [p[0]]; let k = 0; while (k < p.length - 1) { let q0 = k + 1; for (let q = p.length - 1; q > k + 1; q--) if (visada(p[k], p[q], an)) { q0 = q; break; } r.push(p[q0]); k = q0; }
  return mede(r);
}
export function noCaminho(r, d) { for (let i = 1; i < r.length; i++) { const dx = r[i][0] - r[i - 1][0], dz = r[i][1] - r[i - 1][1], L = Math.hypot(dx, dz); if (d <= L || i === r.length - 1) { const k = L ? Math.min(1, d / L) : 1; return [r[i - 1][0] + dx * k, r[i - 1][1] + dz * k, Math.atan2(dx, dz)]; } d -= L; } return [...r[0], 0]; }
