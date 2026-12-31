// O quarteirão do café, numa esquina de Nova York. O renderizador do cenário e o trânsito do jogo usam as mesmas medidas.
// O café fica sozinho no quarteirão, com uma rua de mão única de cada lado. Os carros giram: frente (+x), direita (-z), fundos (-x), esquerda (+z).
import type { Par, Trio } from './tipos.js';
export const CALCADA_Y = -0.16,
  MEIO_FIO = 0.12,
  DESCE = -4.3; // DESCE: quanto a rua fica mais baixa para quem está na biblioteca
export const QUADRA = { x0: -11.4, x1: 13.2, z0: -9.4, z1: 10.4 },
  RUA_L = 7,
  PASSEIO = 2.4;
export const FAIXAS: Par = [1.3, 3.7],
  VAGA = 5.95; // distância do meio-fio do café até o meio de cada faixa e da fila de carros parados
export const FORA = { x0: QUADRA.x0 - RUA_L, x1: QUADRA.x1 + RUA_L, z0: QUADRA.z0 - RUA_L, z1: QUADRA.z1 + RUA_L };
// postes de luz: x, z, força
export const POSTES: Trio[] = [
  [12.3, -6.6, 17],
  [-7.2, 9.55, 17],
  [-10.6, -4.6, 13],
  [-6.2, -17.2, 25],
  [4.6, -17.2, 25],
  [-19.2, -3.8, 25],
  [-19.2, 6.4, 25],
  [-19.3, -20.5, 20],
  [21.1, -3, 16],
  [-5, 18.2, 16],
];
// semáforos: onde fica a caixa de luz, para que lado ela olha e a mão que ela controla
/** Uma rua na direção x ou na direção z. */
export type Mao = 'x' | 'z';
export const SEMAFOROS: { x: number; z: number; y: number; r: number; mao: Mao; px: number; pz: number }[] = [
  { x: -19, z: -13.6, y: 4.9, r: Math.PI / 2, mao: 'x', px: -19, pz: -17.1 },
  { x: 16.2, z: -17, y: 4.9, r: 0, mao: 'z', px: 12.5, pz: -17 },
  { x: -14.2, z: 18, y: 4.9, r: Math.PI, mao: 'z', px: -10.8, pz: 18 },
];
export const BUEIROS: Par[] = [
  [-14.4, -20.6],
  [-15.6, 1.5],
  [3.2, -13.6],
];
