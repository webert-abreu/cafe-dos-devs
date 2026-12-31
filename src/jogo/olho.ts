import type { Par, Trio } from './tipos.js';
// O ponto de vista do cenário. A imagem foi renderizada daqui, então o jogo precisa olhar exatamente do mesmo lugar.
export const OLHO = {
  giro: Math.PI / 4,
  inclina: 0.59,
  dist: 36,
  alvo: [0.1, 1, -0.1] as Trio,
  esq: -13.9,
  dir: 13.9,
  baixo: -9.1,
  cima: 8.9,
  perto: 12,
  longe: 420,
  densidade: 96,
};
// O mesmo olho com a janela bem mais aberta e menos pontos por metro: é o bairro em volta do café.
export const LARGO = { esq: -24, dir: 24, baixo: -13, cima: 20, densidade: 44 };
// E a cidade inteira, do asfalto ao céu: é o que aparece por fora do bairro quando a câmera se afasta.
export const HORIZONTE = { esq: -38, dir: 38, baixo: -13, cima: 46, densidade: 26 };
export interface Janela {
  esq: number;
  dir: number;
  baixo: number;
  cima: number;
  densidade: number;
}
const mede = (q: Janela): Par => [
  Math.round(((q.dir - q.esq) * q.densidade) / 16) * 16,
  Math.round(((q.cima - q.baixo) * q.densidade) / 16) * 16,
];
export const [LARGURA, ALTURA] = mede(OLHO),
  [LARGURA_B, ALTURA_B] = mede(LARGO),
  [LARGURA_H, ALTURA_H] = mede(HORIZONTE);
const c = Math.cos(OLHO.inclina),
  s = Math.sin(OLHO.inclina),
  sg = Math.sin(OLHO.giro),
  cg = Math.cos(OLHO.giro);
export const TRAS: Trio = [sg * c, s, cg * c],
  DIREITA: Trio = [cg, 0, -sg],
  ACIMA: Trio = [-sg * s, c, -cg * s];
export const POSICAO: Trio = [
  OLHO.alvo[0] + TRAS[0] * OLHO.dist,
  OLHO.alvo[1] + TRAS[1] * OLHO.dist,
  OLHO.alvo[2] + TRAS[2] * OLHO.dist,
];
