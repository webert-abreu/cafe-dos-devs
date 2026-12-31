// A foto da página /anuncie e os quatro cantos de cada telão nela, no sentido do relógio, a partir do alto à esquerda.
import type { LugarDeTelao } from './letreiros.js';
import type { Par } from './tipos.js';
export type Cantos = [Par, Par, Par, Par];
export const FOTO: Par = [2000, 1050];
export const CANTOS: { lugar: LugarDeTelao; cantos: Cantos }[] = [
  {
    lugar: 'principal',
    cantos: [
      [887.7, 332.1],
      [1054.6, 332.1],
      [1052.1, 432.1],
      [892.9, 432.1],
    ],
  },
  {
    lugar: 'lateral',
    cantos: [
      [568.5, 609.9],
      [660.1, 596.7],
      [670.3, 653.3],
      [582.2, 669.5],
    ],
  },
  {
    lugar: 'lateral',
    cantos: [
      [1280.5, 598.3],
      [1373.8, 612.5],
      [1361.8, 672.6],
      [1272.1, 655.3],
    ],
  },
  {
    lugar: 'vertical',
    cantos: [
      [364.8, 417.6],
      [450.6, 415.7],
      [495.8, 586.5],
      [419.5, 596],
    ],
  },
];
