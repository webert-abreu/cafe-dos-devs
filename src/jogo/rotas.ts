// O trânsito em volta do café: caminhos, semáforo e a distância entre um carro e outro. Só contas, sem desenho.
import { FAIXAS, FORA, QUADRA as Q, type Mao } from './bairro.js';
import type { Par } from './tipos.js';
export type Veiculo = 'taxi' | 'sedan' | 'suv' | 'hatch' | 'furgao' | 'onibus';
/** Onde o carro para no sinal. X e Z dizem em qual das quatro esquinas. */
interface Parada {
  s: number;
  mao: Mao;
  X: boolean;
  Z: boolean;
}
export interface Caminho {
  pts: Par[];
  tam: number;
  volta: boolean;
  paradas: Parada[];
}
export interface Carro {
  tipo: Veiculo;
  L: number;
  fixo?: boolean | undefined;
  /** O caminho, ou null enquanto espera a vez de entrar. */
  c: Caminho | null;
  s: number;
  v: number;
  x: number;
  z: number;
  r: number;
  freia: number;
  espera: number;
  quer: number;
  bolas: Par[];
  mao?: Mao;
}
const PASSO = 0.25,
  LONGE = 46,
  RAIO = 3.4;
export const FUNDO = 118; // para o lado dos arranha-céus as ruas seguem bem mais longe
// um caminho com as esquinas arredondadas, medido de 25 em 25 cm
function caminho(pts: Par[], volta = false): Caminho {
  const l: Par[] = [],
    n = pts.length,
    reta = (a: Par, b: Par): void => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
        k = Math.max(1, Math.round(d / 0.05));
      for (let i = 0; i < k; i++) l.push([a[0] + ((b[0] - a[0]) * i) / k, a[1] + ((b[1] - a[1]) * i) / k]);
    };
  const rumo = (a: Par, b: Par): Par => {
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
    },
    curva = (i: number): [Par, Par, Par] => {
      const p = pts[i]!,
        a = rumo(pts[(i + n - 1) % n]!, p),
        b = rumo(p, pts[(i + 1) % n]!);
      return [[p[0] - a[0] * RAIO, p[1] - a[1] * RAIO], [p[0] + b[0] * RAIO, p[1] + b[1] * RAIO], p];
    };
  let de = volta ? curva(0)[1] : pts[0]!;
  for (let i = 1; i < (volta ? n + 1 : n - 1); i++) {
    const [a, b, p] = curva(i % n);
    reta(de, a);
    for (let k = 0; k < 90; k++) {
      const t = k / 90,
        u = 1 - t;
      l.push([u * u * a[0] + 2 * u * t * p[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[1] + t * t * b[1]]);
    }
    de = b;
  }
  if (!volta) reta(de, pts[n - 1]!);
  const o: Par[] = [l[0]!];
  let s = 0,
    falta = PASSO;
  for (let i = 1; i < l.length; i++) {
    s = Math.hypot(l[i]![0] - l[i - 1]![0], l[i]![1] - l[i - 1]![1]);
    falta -= s;
    if (falta <= 0) {
      o.push(l[i]!);
      falta += PASSO;
    }
  }
  const c: Caminho = { pts: o, tam: o.length * PASSO, volta, paradas: [] },
    dentro = (p: Par): boolean => {
      const X = p[0] > Q.x1 ? 1 : p[0] < Q.x0 ? -1 : 0,
        Z = p[1] > Q.z1 ? 1 : p[1] < Q.z0 ? -1 : 0;
      return !!X && !!Z && p[0] < FORA.x1 && p[0] > FORA.x0 && p[1] < FORA.z1 && p[1] > FORA.z0;
    };
  for (let i = 1; i < o.length; i++)
    if (dentro(o[i]!) && !dentro(o[i - 1]!)) {
      const a = o[i]!,
        b = o[Math.max(0, i - 3)]!;
      c.paradas.push({
        s: i * PASSO - 2.1,
        mao: Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? 'x' : 'z',
        X: a[0] > 0,
        Z: a[1] > 0,
      });
    }
  return c;
}
export function ponto(c: Caminho, s: number, o: Par = [0, 0]): Par {
  let i = s / PASSO;
  const n = c.pts.length;
  if (c.volta) i = ((i % n) + n) % n;
  const a = Math.min(n - 1, Math.max(0, Math.floor(i))),
    b = c.volta ? (a + 1) % n : Math.min(n - 1, a + 1),
    k = i - a,
    A = c.pts[a]!,
    B = c.pts[b]!;
  o[0] = A[0] + (B[0] - A[0]) * k;
  o[1] = A[1] + (B[1] - A[1]) * k;
  if (!c.volta) {
    const [u, v]: Par = i < 0 ? [0, 1] : i > n - 1 ? [n - 2, n - 1] : [0, 0];
    if (u !== v) {
      const e = i < 0 ? i : i - (n - 1),
        U = c.pts[u]!,
        V = c.pts[v]!;
      o[0] += (V[0] - U[0]) * e;
      o[1] += (V[1] - U[1]) * e;
    }
  }
  return o;
}
const [d, f] = FAIXAS,
  X0 = (o: number): number => Q.x0 - o,
  X1 = (o: number): number => Q.x1 + o,
  Z0 = (o: number): number => Q.z0 - o,
  Z1 = (o: number): number => Q.z1 + o;
export const VOLTA = caminho(
  [
    [X0(d), Z1(d)],
    [X1(d), Z1(d)],
    [X1(d), Z0(d)],
    [X0(d), Z0(d)],
  ],
  true,
);
export const RETAS = (
  [
    [
      [-FUNDO, Z1(f)],
      [LONGE, Z1(f)],
    ],
    [
      [X1(f), LONGE],
      [X1(f), -FUNDO],
    ],
    [
      [LONGE, Z0(f)],
      [-FUNDO, Z0(f)],
    ],
    [
      [X0(f), -FUNDO],
      [X0(f), LONGE],
    ],
  ] as Par[][]
).map(p => caminho(p));
export const DOBRAS = (
  [
    [
      [-FUNDO, Z1(d)],
      [X1(d), Z1(d)],
      [X1(d), -FUNDO],
    ],
    [
      [X1(d), LONGE],
      [X1(d), Z0(d)],
      [-FUNDO, Z0(d)],
    ],
    [
      [LONGE, Z0(d)],
      [X0(d), Z0(d)],
      [X0(d), LONGE],
    ],
    [
      [X0(d), -FUNDO],
      [X0(d), Z1(d)],
      [LONGE, Z1(d)],
    ],
  ] as Par[][]
).map(p => caminho(p));

// semáforo: 9 s para uma rua, 2,5 s tudo fechado, 9 s para a outra
const VERDE = 9,
  LIMPA = 2.5;
export type Luz = 'verde' | 'amarelo' | 'vermelho';
export function sinal(t: number, mao: Mao): Luz {
  const c = 2 * (VERDE + LIMPA),
    q = (((t + (mao === 'x' ? 0 : VERDE + LIMPA)) % c) + c) % c;
  return q < VERDE - 1.8 ? 'verde' : q < VERDE ? 'amarelo' : 'vermelho';
}

const noCruzamento = (o: Carro, w: Parada): boolean =>
  o.bolas.some(
    ([x, z]) =>
      (w.X ? x > Q.x1 - 0.8 && x < FORA.x1 + 0.3 : x < Q.x0 + 0.8 && x > FORA.x0 - 0.3) &&
      (w.Z ? z > Q.z1 - 0.8 && z < FORA.z1 + 0.3 : z < Q.z0 + 0.8 && z > FORA.z0 - 0.3),
  );

export function criaRotas(frota: Pick<Carro, 'tipo' | 'L' | 'fixo'>[], sorte: () => number = Math.random) {
  // frota: [{ tipo, L, fixo }]; fixo: dá voltas no quarteirão
  const v = frota.map((m): Carro => ({
      ...m,
      c: null,
      s: 0,
      v: 0,
      x: 0,
      z: 0,
      r: 0,
      freia: 0,
      bolas: [],
      espera: 0,
      quer: m.tipo === 'onibus' || m.tipo === 'furgao' ? 5 : 6.2 + sorte() * 1.6,
    })),
    a: Par = [0, 0],
    b: Par = [0, 0],
    p: Par = [0, 0];
  const poe = (q: Carro): void => {
    if (!q.c) return;
    const m = q.L * 0.3;
    ponto(q.c, q.s - q.L / 2 + m, a);
    ponto(q.c, q.s - q.L / 2 - m, b);
    q.x = (a[0] + b[0]) / 2;
    q.z = (a[1] + b[1]) / 2;
    q.r = Math.atan2(a[0] - b[0], a[1] - b[1]);
    const dx = Math.sin(q.r) * q.L * 0.28,
      dz = Math.cos(q.r) * q.L * 0.28;
    q.bolas = [
      [q.x + dx, q.z + dz],
      [q.x, q.z],
      [q.x - dx, q.z - dz],
    ];
  };
  const escolhe = (q: Carro): Caminho =>
      q.tipo === 'onibus' ? RETAS[(sorte() * 4) | 0]! : (sorte() < 0.5 ? RETAS : DOBRAS)[(sorte() * 4) | 0]!,
    livre = (q: Carro, folga = 9): boolean => v.every(o => o === q || !o.c || Math.hypot(o.x - q.x, o.z - q.z) > folga);
  let t = sorte() * 20,
    volta = 0;
  const daVolta = v.filter(q => q.fixo).length;
  for (const q of v) {
    if (q.fixo) {
      q.c = VOLTA;
      q.s = (volta++ / daVolta) * VOLTA.tam;
    } else {
      q.c = escolhe(q);
      q.s = q.L + 8 + sorte() * (q.c.tam - 20);
    }
    poe(q);
    for (let k = 0; k < 40 && !livre(q); k++) {
      if (!q.fixo) q.c = escolhe(q);
      q.s = q.L + sorte() * ((q.c?.tam ?? 0) - 12);
      poe(q);
    }
    q.v = q.quer * 0.6;
  }
  function anda(dt: number): void {
    t += dt;
    for (const q of v) {
      if (q.espera > 0) {
        q.espera -= dt;
        if (q.espera <= 0) {
          q.c = escolhe(q);
          q.s = 0;
          poe(q);
          if (!livre(q, 13)) {
            q.c = null;
            q.espera = 1 + sorte() * 2;
            q.x = 999;
          } else q.v = q.quer;
        }
        continue;
      }
      if (!q.c) continue;
      let vai = 99;
      for (const w of q.c.paradas) {
        let e = w.s - q.s;
        if (q.c.volta) e = ((e % q.c.tam) + q.c.tam) % q.c.tam;
        if (e >= -0.2 && e < 16) {
          const s = sinal(t, w.mao);
          if (e < 0.25) q.mao = w.mao;
          if (
            s === 'vermelho' ||
            (e > 0.1 && v.some(o => o !== q && o.c && o.mao !== w.mao && noCruzamento(o, w))) ||
            (s === 'amarelo' && e > (q.v * q.v) / 7)
          )
            vai = Math.min(vai, Math.max(0, e - 0.4));
        }
      }
      for (const o of v) {
        if (o === q || !o.c || Math.hypot(o.x - q.x, o.z - q.z) > 11 + (q.L + o.L) / 2) continue;
        for (let k = 0.4; k < 11; k += 0.7) {
          ponto(q.c, q.s + k, p);
          if (o.bolas.some(m => Math.hypot(m[0] - p[0], m[1] - p[1]) < 1.35)) {
            vai = Math.min(vai, Math.max(0, k - 1.5));
            break;
          }
        }
      }
      const alvo = Math.min(q.quer, Math.sqrt(2 * 2.6 * vai)),
        antes = q.v;
      q.v += Math.max(-7 * dt, Math.min(2.4 * dt, alvo - q.v));
      if (q.v < 0.02 && alvo < 0.05) q.v = 0;
      q.freia += ((q.v < antes - 0.3 * dt || q.v < 0.3 ? 1 : 0) - q.freia) * Math.min(1, dt * 9);
      q.s += q.v * dt;
      if (q.c.volta) {
        if (q.s > q.c.tam) q.s -= q.c.tam;
      } else if (q.s - q.L > q.c.tam) {
        q.c = null;
        q.x = 999;
        q.espera = 0.5 + sorte() * 5;
        continue;
      }
      poe(q);
    }
  }
  return { carros: v, anda, sinal: (m: Mao): Luz => sinal(t, m) };
}
