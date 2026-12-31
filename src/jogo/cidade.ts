// A cidade até o horizonte: onde fica cada arranha-céu. O renderizador desenha os prédios na imagem;
// o jogo usa as mesmas medidas para as luzes que piscam. Tudo é sorteado com a mesma semente, então nunca muda.
// É uma Nova York de maquete: os prédios famosos são inspirados, mais baixos e mais perto do que na vida real.
import { QUADRA as Q, RUA_L } from './bairro.js';
import type { Par, Trio } from './tipos.js';
import { DIREITA, OLHO, POSICAO } from './olho.js';

const sorte = (s: number) => (): number => (s = (s * 16807) % 2147483647) / 2147483647,
  G = Math.PI / 180,
  OX = POSICAO[0],
  OY = POSICAO[1],
  OZ = POSICAO[2],
  S = Math.SQRT1_2;
// u: lugar na imagem, da esquerda para a direita (0 é o meio); D: distância até quem olha; graus: quanto o topo sobe acima do horizonte
const lugar = (u: number, D: number): Par => {
    const l = (u * D * Math.cos(OLHO.inclina)) / OLHO.dist;
    return [OX - D * S + DIREITA[0] * l, OZ - D * S + DIREITA[2] * l];
  },
  topo = (D: number, graus: number): number => OY + D * Math.tan(graus * G);
const onde = (x: number, z: number): Par => {
  const dx = x - OX,
    dz = z - OZ,
    D = -(dx + dz) * S,
    l = dx * DIREITA[0] + dz * DIREITA[2];
  return [(l * OLHO.dist) / (Math.max(0.1, D) * Math.cos(OLHO.inclina)), D];
};

// estilo: 0 pedra clara, 1 tijolo, 2 vidro, 3 pedra cinza, 4 concreto em grade
export type NomeFamoso = keyof typeof PONTA;
interface Predio {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  estilo: number;
  D: number;
}
export interface Famoso extends Predio {
  nome: NomeFamoso;
}
export interface Torre extends Predio {
  recuos: number;
  agua: boolean;
  luz: number;
  faixa: number;
}
const famoso = (
  nome: NomeFamoso,
  u: number,
  D: number,
  graus: number,
  w: number,
  d: number,
  estilo: number,
): Famoso => {
  const [x, z] = lugar(u, D);
  return { nome, x, z, w, d, h: topo(D, graus), estilo, D };
};
export const FAMOSOS = [
  famoso('empire', 1.5, 200, 8.4, 25, 21, 0),
  famoso('chrysler', -13.5, 175, 7.4, 18, 18, 3),
  famoso('piramide', 13.5, 165, 7.4, 17, 17, 0),
  famoso('vidro', 25.5, 265, 9.4, 29, 29, 2),
  famoso('inclinado', -27.5, 200, 7.6, 23, 23, 2),
  famoso('laje', 20, 215, 7.8, 34, 13, 0),
  famoso('lapis', -20.5, 215, 9.8, 9.5, 9.5, 4),
  famoso('verde', -7, 235, 8, 20, 20, 1),
  famoso('coroa', 7.8, 240, 8, 17, 17, 3),
  famoso('coroa', -34, 185, 6.8, 17, 17, 0),
  famoso('piramide', 33.5, 190, 6.2, 16, 16, 1),
];

export const TORRES = ((): Torre[] => {
  const r = sorte(4021),
    l: Torre[] = [],
    PX = Q.x1 - Q.x0 + RUA_L,
    PZ = Q.z1 - Q.z0 + RUA_L,
    LX = Q.x1 - Q.x0,
    LZ = Q.z1 - Q.z0;
  for (let i = -1; i < 14; i++)
    for (let j = -1; j < 16; j++) {
      const x1 = Q.x1 - i * PX,
        z1 = Q.z1 - j * PZ,
        longe = onde(x1 - LX / 2, z1 - LZ / 2)[1] > 210,
        nx = longe ? 1 : 2,
        nz = longe && r() < 0.5 ? 1 : 2;
      for (let a = 0; a < nx; a++)
        for (let b = 0; b < nz; b++) {
          const lx = LX - 4.6,
            lz = LZ - 4.6,
            w = lx / nx - 0.3,
            d = lz / nz - 0.3,
            x = x1 - 2.3 - (lx * (a + 0.5)) / nx,
            z = z1 - 2.3 - (lz * (b + 0.5)) / nz,
            [u, D] = onde(x, z),
            k = r(),
            t = r(),
            e = r(),
            f = r();
          if (i < 1 && j < 1) continue; // o quarteirão do café e a calçada da frente
          if (D < (i < 0 ? 33 : 44) || D > 330 || Math.abs(u) > 47) continue;
          if (i <= 1 && j <= 1 && !(i === 1 && b === 1 && j === 1 && a === 1)) {
            if (!(j === 1 && b === 1 && i < 1) && !(i === 1 && a === 1 && j < 1)) continue;
          } // na primeira fila já estão os prédios baixos, com lojas
          const g = D < 75 ? -9 + k * 11 : D < 130 ? -4.5 + k * k * 11.5 : -1.5 + k * k * 9.5,
            h = Math.max(13, topo(D, g));
          if (FAMOSOS.some(p => Math.abs(p.x - x) < (p.w + w) / 2 && Math.abs(p.z - z) < (p.d + d) / 2)) continue;
          l.push({
            x,
            z,
            w: w - e,
            d: d - f,
            h,
            estilo: t < 0.3 ? 0 : t < 0.56 ? 1 : t < 0.78 ? 2 : 3,
            D,
            recuos: h > 26 && t < 0.85 ? 1 + ((e * 3) | 0) : 0,
            agua: D < 150 && f < 0.48,
            luz: e,
            faixa: f,
          });
        }
    }
  return l;
})();

// as quatro ruas do café seguem até longe; aqui ficam os postes delas: x, z
export const POSTES_LONGE: Par[] = (
  [
    [-1, 0, Q.z1 + RUA_L + 0.7],
    [-1, 0, Q.z0 + 0.7 - 1.4 - RUA_L],
    [0, -1, Q.x1 + 0.1 - 0.8],
    [0, -1, Q.x0 - RUA_L - 0.7],
  ] as Trio[]
).flatMap(([a, , c]) =>
  Array.from({ length: 11 }, (_, k): Par => {
    const s = 50 + k * 15;
    return a ? [-s, c] : [c, -s];
  }),
);
// luzes vermelhas no alto dos prédios: x, altura a partir da calçada, z
export const PONTA = {
  empire: 13.5,
  chrysler: 11,
  piramide: 2.6,
  vidro: 14,
  inclinado: 0.6,
  laje: 0.8,
  lapis: 0.8,
  verde: 2,
  coroa: 6,
};
export const BALIZAS: Trio[] = [
  ...FAMOSOS.map((p): Trio => [p.x, p.h + PONTA[p.nome] + 0.5, p.z]),
  ...TORRES.filter(t => t.D > 120 && t.h > topo(t.D, 2.2)).map((t): Trio => [t.x, t.h + 1.6, t.z]),
];
// telões: no alto dos prédios de perto, virados para quem olha. x, y, z, giro, largura, altura, pé
export const TELOES: [number, number, number, number, number, number, number][] = [
  [-25.6, 20.9, -23.6, Math.PI / 4, 9, 4.6, 1],
  [-22.4, 11.9, 0.8, Math.PI / 2, 4.2, 2.4, 0.8],
  [-0.55, 11.9, -20.4, 0, 4.4, 2.4, 0.8],
  [-30.75, 16.4, 4.3, Math.PI / 2, 3.4, 6.8, 0],
];
