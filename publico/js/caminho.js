// Caminhos pela cafeteria: grade + A* e colisão deslizante.
import { SALA, OBSTACULOS } from './planta.js';
const C = .16, NX = Math.floor((SALA.x1 - SALA.x0) / C), NZ = Math.floor((SALA.z1 - SALA.z0) / C), FOLGA = .2;
export const livre = (x, z, f = FOLGA) => {
  if (x < SALA.x0 + f || x > SALA.x1 - f || z < SALA.z0 + f || z > SALA.z1 - f) return false;
  for (const o of OBSTACULOS) if (o.raio ? Math.hypot(x - o.x, z - o.z) < o.raio + f * .8 : x > o.x0 - f && x < o.x1 + f && z > o.z0 - f && z < o.z1 + f) return false;
  return true;
};
const px = i => SALA.x0 + (i + .5) * C, pz = j => SALA.z0 + (j + .5) * C;
const grade = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) grade[j * NX + i] = livre(px(i), pz(j)) ? 1 : 0;
// só o pedaço ligado à porta conta como piso do cliente
const cel = (x, z) => [Math.min(NX - 1, Math.max(0, Math.floor((x - SALA.x0) / C))), Math.min(NZ - 1, Math.max(0, Math.floor((z - SALA.z0) / C)))];
function perto(x, z) { const [i, j] = cel(x, z); if (grade[j * NX + i]) return [i, j]; let m = null, d = 1e9; for (let b = -12; b <= 12; b++) for (let a = -12; a <= 12; a++) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= NX || J >= NZ || !grade[J * NX + I]) continue; const q = a * a + b * b; if (q < d) { d = q; m = [I, J]; } } return m; }
const visada = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .07); for (let i = 1; i < n; i++) if (!livre(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, FOLGA * .92)) return false; return true; };

export function rota(x0, z0, x1, z1) {
  const A = perto(x0, z0), B = perto(x1, z1); if (!A || !B) return null;
  const g = new Float32Array(NX * NZ).fill(1e9), de = new Int32Array(NX * NZ).fill(-1), fim = B[1] * NX + B[0], ini = A[1] * NX + A[0], fila = [[0, ini]]; g[ini] = 0;
  while (fila.length) {
    let k = 0; for (let i = 1; i < fila.length; i++) if (fila[i][0] < fila[k][0]) k = i; const [, n] = fila[k]; fila[k] = fila.at(-1); fila.pop(); if (n === fim) break;
    const i = n % NX, j = (n / NX) | 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= NX || J >= NZ) continue; const q = J * NX + I; if (!grade[q] || (a && b && (!grade[j * NX + I] || !grade[J * NX + i]))) continue; const c = g[n] + (a && b ? 1.414 : 1); if (c < g[q] - 1e-4) { g[q] = c; de[q] = n; fila.push([c + Math.hypot(I - B[0], J - B[1]), q]); } }
  }
  if (g[fim] > 1e8) return null;
  const p = []; for (let n = fim; n >= 0; n = de[n]) p.push([px(n % NX), pz((n / NX) | 0)]); p.reverse();
  if (livre(x1, z1)) p[p.length - 1] = [x1, z1]; p[0] = [x0, z0];
  const r = [p[0]]; let k = 0; while (k < p.length - 1) { let m = k + 1; for (let q = p.length - 1; q > k + 1; q--) if (visada(p[k], p[q])) { m = q; break; } r.push(p[m]); k = m; }
  r.total = 0; for (let i = 1; i < r.length; i++) r.total += Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); return r;
}
export function noCaminho(r, d) { for (let i = 1; i < r.length; i++) { const dx = r[i][0] - r[i - 1][0], dz = r[i][1] - r[i - 1][1], L = Math.hypot(dx, dz); if (d <= L || i === r.length - 1) { const k = L ? Math.min(1, d / L) : 1; return [r[i - 1][0] + dx * k, r[i - 1][1] + dz * k, Math.atan2(dx, dz)]; } d -= L; } return [...r[0], 0]; }
