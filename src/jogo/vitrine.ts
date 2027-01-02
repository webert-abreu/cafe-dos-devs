// As fotos da página /anuncie e os quatro cantos de cada telão ou peça nelas, no sentido do relógio, a partir do alto à esquerda.
// As fotos de dentro do café foram tiradas no próprio jogo; os cantos vêm de CAFE.C.dentro.cantos().
import type { LugarDeDentro, LugarDeTelao } from './letreiros.js';
import type { Par } from './tipos.js';
export type Cantos = [Par, Par, Par, Par];
export type NomeDeFoto = 'cidade' | 'salao' | 'biblioteca';
export const FOTO: Par = [2000, 1050];
export const FOTOS: Record<NomeDeFoto, { src: string; alt: string }> = {
  cidade: { src: 'vitrine.jpg', alt: 'A cidade do jogo à noite, com telões acesos entre os prédios' },
  salao: { src: 'vitrine-salao.jpg', alt: 'O salão do café, com o balcão e a parede de tijolos' },
  biblioteca: { src: 'vitrine-biblioteca.jpg', alt: 'A biblioteca no segundo andar, com mesões de estudo' },
};
export const CANTOS: { foto: NomeDeFoto; lugar: LugarDeTelao | LugarDeDentro; cantos: Cantos }[] = (
  [
    [
      'cidade',
      'principal',
      [
        [887.7, 332.1],
        [1054.6, 332.1],
        [1052.1, 432.1],
        [892.9, 432.1],
      ],
    ],
    [
      'cidade',
      'lateral',
      [
        [568.5, 609.9],
        [660.1, 596.7],
        [670.3, 653.3],
        [582.2, 669.5],
      ],
    ],
    [
      'cidade',
      'lateral',
      [
        [1280.5, 598.3],
        [1373.8, 612.5],
        [1361.8, 672.6],
        [1272.1, 655.3],
      ],
    ],
    [
      'cidade',
      'vertical',
      [
        [364.8, 417.6],
        [450.6, 415.7],
        [495.8, 586.5],
        [419.5, 596],
      ],
    ],
    [
      'salao',
      'parede',
      [
        [1385.2, 168.7],
        [1509.1, 217.9],
        [1485.8, 406.9],
        [1364.7, 356],
      ],
    ],
    [
      'salao',
      'balcao',
      [
        [475.8, 515.6],
        [609.8, 581.5],
        [608.2, 629],
        [474.9, 562.7],
      ],
    ],
    [
      'biblioteca',
      'leitura',
      [
        [1426.4, 85.6],
        [1574.9, 149.6],
        [1559.7, 258.9],
        [1413.8, 193.4],
      ],
    ],
    [
      'biblioteca',
      'mesa',
      [
        [448.9, 603.9],
        [528.8, 617.7],
        [526.4, 647.2],
        [446.7, 633.3],
      ],
    ],
  ] as [NomeDeFoto, LugarDeTelao | LugarDeDentro, Cantos][]
).map(([foto, lugar, cantos]) => ({ foto, lugar, cantos }));
