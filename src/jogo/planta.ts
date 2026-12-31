import type { PainelSimples } from './jogo.js';
// A planta da cafeteria. O servidor, a tela e o renderizador do cenário usam este mesmo arquivo.
// São dois andares: 0 é o salão, 1 é a biblioteca. "an" diz em qual andar a coisa está; quem não diz está no salão.
// x cresce para a direita, z cresce para a frente. "r" é para onde a pessoa olha: 0 = para a frente (+z).
// Mudou algo aqui? Os móveis estão desenhados na imagem do cenário: renderize de novo (veja CONTRIBUTING.md).
import type { Par, Trio } from './tipos.js';
const PI = Math.PI;
export interface Sala {
  nome: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  alto: number;
}
/** Uma coisa num lugar. Sem "an", ela está no salão. */
interface Lugar {
  an?: number;
  x: number;
  z: number;
}
interface Virado extends Lugar {
  r: number;
}
export const SALAS: [Sala, Sala] = [
  { nome: 'Salão', x0: -9.5, x1: 10.2, z0: -7.5, z1: 7.5, alto: 4.3 },
  { nome: 'Biblioteca', x0: -8, x1: 8, z0: -6, z1: 6, alto: 3.9 },
];
export const SALA = SALAS[0];
export const ENTRADA = { x: 1, z: 6.5, r: PI };
export const PORTA = { x0: 0.2, x1: 1.8 };

// O salão é organizado por um corredor da porta ao balcão (x de 0 a 2): bancos à esquerda, mesas de trabalho à direita.
// A biblioteca é a sala de leitura: quatro mesões em fileira.
export const MESOES: (Lugar & { w: number; d: number })[] = [
  { x: 6.3, z: 5.3 },
  { x: 6.3, z: 2.5 },
  ...[-3.2, -0.63, 1.94, 4.5].map(z => ({ an: 1, x: 5.6, z })),
].map(m => ({ w: 3.8, d: 1, ...m }));
// Mesa em L: tampo comprido em x e um braço para a frente, à direita.
export const MESAS_L: Lugar[] = [
  { x: 5.9, z: -1.6 },
  { an: 1, x: 0.6, z: 1 },
];
// Canto em L: banco estofado encostado em duas divisórias, com mesa e duas cadeiras. x e z são a quina de trás.
export const CANTOS: Lugar[] = [-7.7, -4.1].flatMap(x => [1.85, 4.72].map(z => ({ x, z })));
// Duas poltronas com uma mesinha no meio. "de" é o lado em que elas ficam.
export interface Dupla extends Lugar {
  de: 'x' | 'z';
}
export const DUPLAS: Dupla[] = [
  { x: -1.2, z: -1.2, de: 'z' },
  { x: 3.2, z: -1.2, de: 'z' },
  { an: 1, x: -4.7, z: -3.1, de: 'x' },
  { an: 1, x: -0.9, z: -3.1, de: 'x' },
  { an: 1, x: 0.7, z: 4.75, de: 'x' },
];
export const SOFAS: Virado[] = [
    { x: -6.3, z: -3.75, r: 0 },
    { x: -6.3, z: 0.5, r: PI },
    { x: -3.7, z: -1.62, r: -PI / 2 },
    { an: 1, x: -7.35, z: 2.8, r: PI / 2 },
  ],
  SOFA = { w: 2.74, d: 0.92 };
export const CENTRO = { x: -6.25, z: -1.62, raio: 0.62 };
export const CABINES = [-3.9, -2.3, -0.7].map(z => ({ an: 1, x: -7.67, z, w: 1.3, d: 0.66 }));
export const POLTRONA = { x: -8.05, z: -5.95, r: PI / 4 };
export const BALCAO = { x0: -3.2, x1: 3.4, z0: -5.25, z1: -4.5 };
export const PLANTAS: (Lugar & { id: string; e: number })[] = [
  { x: 9.75, z: -2.6, id: 'potted_plant_01', e: 1 },
  { x: 9.75, z: 1.05, id: 'potted_plant_01', e: 0.95 },
  { x: 9.75, z: 7, id: 'pachira', e: 1.15 },
  { x: -0.75, z: 7.05, id: 'potted_plant_01', e: 0.85 },
  { an: 1, x: 7.5, z: 5.55, id: 'pachira', e: 1 },
  { an: 1, x: 7.55, z: -4.35, id: 'potted_plant_01', e: 1 },
  { an: 1, x: -7.55, z: 5.5, id: 'potted_plant_01', e: 0.9 },
];
export const GLOBO = { x: 1.75, z: -2.35 },
  QUADRO2 = { x: -2.1, z: 5.35 };
export const LAREIRA = { z: -1.6, w: 2.3, d: 0.55 };
export const JANELA = { z0: 1.7, z1: 5, y0: 1.05, y1: 3.5 },
  JANELA2 = { z0: 1.1, z1: 4.5, y0: 0.95, y1: 3.3 };

// A escada: no salão ela sobe para a esquerda até uma porta; na biblioteca, chega por um vão no chão.
export const ESCADA = { x0: 5.9, x1: 9, z1: -6.25, patamar: 6.95, alto: 2.4, degraus: 11 };
export const POCO = { x0: 3.4, x1: 6.4, z1: -4.75 };
const SOBE: Par[] = [
    [9.6, -6.05],
    [9.6, -6.88],
    [9, -6.88],
    [6.95, -6.88],
    [6.45, -6.95],
    [6.45, -7.45],
  ],
  CHEGA: Par[] = [
    [6.1, -5.38],
    [3.4, -5.38],
    [2.8, -5.2],
  ],
  inverte = (l: Par[]): Par[] => [...l].reverse();
export const TRAJETO: [{ sai: Par[]; chega: Par[] }, { sai: Par[]; chega: Par[] }] = [
  { sai: SOBE, chega: CHEGA },
  { sai: inverte(CHEGA), chega: inverte(SOBE) },
];
const prende = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
export function alturaEm(an: number, x: number, z: number): number {
  // altura do piso: só muda em cima da escada
  if (an) return z < POCO.z1 && x > POCO.x0 ? -ESCADA.alto * prende((x - POCO.x0) / (POCO.x1 - POCO.x0), 0, 1) : 0;
  return z < ESCADA.z1 && x > ESCADA.x0 && x < ESCADA.x1
    ? ESCADA.alto * prende((ESCADA.x1 - x) / (ESCADA.x1 - ESCADA.patamar), 0, 1)
    : 0;
}

// O relógio de parede, entre a estante e o balcão: x, y, z.
export const RELOGIO: Trio = [-4.15, 3.05, SALA.z0 + 0.12];

// A Roda de Perguntas: quatro tapetes no chão da biblioteca. Você responde andando até um deles.
export const RODA = { an: 1, x: -3.6, z: 2.2, lado: 2.1 };
export const TAPETES = ['A', 'B', 'C', 'D'].map((letra, i) => ({
  an: 1,
  letra,
  cor: ['#a8322a', '#2c5f8f', '#b98324', '#3b7350'][i]!,
  x: RODA.x + (i % 2 ? 0.5 : -0.5) * RODA.lado,
  z: RODA.z + (i > 1 ? 0.5 : -0.5) * RODA.lado,
}));
export const tapeteEm = (x: number, z: number, an: number = RODA.an): number =>
  an !== RODA.an ? -1 : TAPETES.findIndex(t => Math.abs(x - t.x) < RODA.lado / 2 && Math.abs(z - t.z) < RODA.lado / 2);

// y: quanto o corpo sobe ao sentar. mesaY: altura do apoio do notebook e da xícara; colo: sem mesa na frente; mesa: quem divide a mesma mesa.
export interface Assento {
  an: number;
  x: number;
  z: number;
  r: number;
  tipo: 'cadeira' | 'conforto' | 'banqueta' | 'banco' | 'sofa' | 'poltrona';
  mesa: number;
  y: number;
  mesaY: number;
  frente: number;
  sai: Par;
  colo?: number;
}
export const ASSENTOS: Assento[] = [];
let mesa = 0;
const poe = (
  an: number | undefined,
  x: number,
  z: number,
  r: number,
  tipo: Assento['tipo'],
  o: Partial<Assento> = {},
): number =>
  ASSENTOS.push({
    an: an ?? 0,
    x,
    z,
    r,
    tipo,
    mesa,
    y: 0,
    mesaY: 0.77,
    frente: 0.52,
    sai: [x - Math.sin(r) * 0.66, z - Math.cos(r) * 0.66],
    ...o,
  });
for (const m of MESOES) {
  for (const s of [-1, 1])
    for (let i = -1; i <= 1; i++)
      poe(m.an, m.x + i * 1.2, m.z + s * 0.74, s > 0 ? PI : 0, 'cadeira', { sai: [m.x + i * 1.2, m.z + s * 1.25] });
  mesa++;
}
for (const m of MESAS_L) {
  for (const [x, z, r] of [
    [-1, -0.8, 0],
    [0, -0.8, 0],
    [1, -0.8, 0],
    [1.9, 1.3, -PI / 2],
    [-1, 0.8, PI],
    [-0.14, 0.8, PI],
    [0.3, 1.62, PI / 2],
  ] as Trio[])
    poe(m.an, m.x + x, m.z + z, r, 'conforto', { y: 0.02 });
  mesa++;
}
for (const c of CANTOS) {
  for (const [x, z, sx, sz] of [
    [1.42, 0.4, 2.8, 0.4],
    [2.08, 0.4, 2.8, 0.4],
  ] as [number, number, number, number][])
    poe(c.an, c.x + x, c.z + z, 0, 'banqueta', { y: 0.02, frente: 0.55, sai: [c.x + sx, c.z + sz] });
  poe(c.an, c.x + 0.4, c.z + 1.14, PI / 2, 'banqueta', { y: 0.02, frente: 0.55, sai: [c.x + 0.4, c.z + 2.05] });
  for (const x of [1.42, 2.1]) poe(c.an, c.x + x, c.z + 1.84, PI, 'conforto', { y: 0.02, frente: 0.5 });
  mesa++;
}
for (let i = 0; i < 4; i++)
  poe(0, 0.15 + i * 0.95, -4.02, PI, 'banco', { y: 0.24, mesaY: 1.1, frente: 0.55, sai: [0.15 + i * 0.95, -3.4] });
mesa++;
const macio = (an: number | undefined, x: number, z: number, r: number, tipo: Assento['tipo'], longe: number): number =>
  poe(an, x, z, r, tipo, { y: 0.02, colo: 1, sai: [x + Math.sin(r) * longe, z + Math.cos(r) * longe] });
SOFAS.forEach((s, k) => {
  if (k === 3) mesa++;
  for (let i = -1; i <= 1; i++)
    macio(
      s.an,
      s.x + Math.cos(s.r) * i * 0.78 + Math.sin(s.r) * 0.02,
      s.z - Math.sin(s.r) * i * 0.78 + Math.cos(s.r) * 0.02,
      s.r,
      'sofa',
      0.93,
    );
});
mesa++;
export const poltronasDe = (d: Dupla): { x: number; z: number; r: number }[] =>
  [-1, 1].map(s =>
    d.de === 'x' ? { x: d.x + s * 0.98, z: d.z, r: (-s * PI) / 2 } : { x: d.x, z: d.z + s * 0.98, r: s > 0 ? PI : 0 },
  );
for (const d of DUPLAS) {
  for (const p of poltronasDe(d))
    poe(d.an, p.x, p.z, p.r, 'poltrona', {
      y: 0.02,
      colo: 1,
      sai: d.de === 'x' ? [p.x, p.z + 0.72] : [p.x - 0.75, p.z],
    });
  mesa++;
}
macio(0, POLTRONA.x, POLTRONA.z, POLTRONA.r, 'poltrona', 0.85);
mesa++;
for (const c of CABINES) {
  poe(1, c.x + c.d / 2 + 0.3, c.z, -PI / 2, 'conforto', { y: 0.02, frente: 0.56 });
  mesa++;
}

// Lugares com alguma coisa para fazer. "caixa" é a área clicável: x0,y0,z0,x1,y1,z1. "abre" é o painel, quando não tem o mesmo nome.
export type Caixa = [number, number, number, number, number, number];
type Escada = 'subir' | 'descer';
export interface Zona {
  id: PainelSimples | Escada | 'estante';
  abre?: PainelSimples;
  an: number;
  nome: string;
  x: number;
  z: number;
  alvo: Trio;
  caixa: Caixa | null;
  caixa2?: Caixa;
  raio?: number;
}
export const ZONAS: Zona[] = (
  [
    {
      id: 'checkin',
      nome: 'Começar a estudar',
      x: -2.5,
      z: -3.95,
      alvo: [-2.45, 1.75, -4.9],
      caixa: [-3.2, 0, -5.3, -1.6, 1.75, -4.4],
    },
    {
      id: 'cardapio',
      nome: 'Pedir um café',
      x: -0.95,
      z: -3.95,
      alvo: [-0.9, 1.75, -4.9],
      caixa: [-1.6, 0, -7.5, 3.4, 3.4, -4.4],
    },
    {
      id: 'trilhas',
      nome: 'Abrir as trilhas de estudo',
      x: -6.3,
      z: -6.45,
      alvo: [-6.3, 2.5, -7.2],
      caixa: [-9.5, 0, -7.5, -5.1, 4.2, -7],
    },
    {
      id: 'mural',
      nome: 'Ler o mural',
      x: 4.7,
      z: -6.3,
      alvo: [4.7, 2.85, -7.3],
      caixa: [3.7, 0.9, -7.5, 5.7, 2.8, -7.2],
    },
    {
      id: 'ranking',
      nome: 'Ver o placar da semana',
      x: 6.7,
      z: -5.5,
      alvo: [6.7, 2.2, -6.2],
      caixa: [5.9, 0.3, -6.5, 7.55, 1.85, -6.1],
    },
    {
      id: 'vitrola',
      nome: 'Escolher a música',
      x: -8.3,
      z: 0.65,
      alvo: [-9.1, 1.9, 0.65],
      caixa: [-9.5, 0, 0, -8.8, 1.8, 1.3],
    },
    {
      id: 'loja',
      nome: 'Entrar na lojinha',
      x: -8.15,
      z: 6.25,
      alvo: [-9.1, 2.5, 6.25],
      caixa: [-9.5, 0, 5.2, -8.7, 2.3, 7.3],
    },
    {
      id: 'subir',
      nome: 'Subir para a biblioteca',
      x: 9.6,
      z: -5.95,
      alvo: [8.6, 1.7, -6.6],
      caixa: [5.95, 1.6, -7.5, 9.1, 3.9, -6.3],
      caixa2: [7.6, 0, -7.5, 9.1, 1.9, -6.2],
    },
    {
      id: 'descer',
      an: 1,
      nome: 'Descer para o salão',
      x: 2.75,
      z: -5.1,
      alvo: [4.6, 1.15, -5.3],
      caixa: [3.3, -0.6, -6, 6.5, 1.1, -4.7],
    },
    {
      id: 'estante',
      abre: 'trilhas',
      an: 1,
      nome: 'Abrir as trilhas de estudo',
      x: -4.9,
      z: -5.05,
      alvo: [-4.9, 2.6, -5.6],
      caixa: [-8, 0, -6, -0.4, 3.8, -5.5],
    },
    {
      id: 'conquistas',
      an: 1,
      nome: 'Ver minhas conquistas',
      x: 1.2,
      z: -5,
      alvo: [1.2, 2.5, -5.6],
      caixa: [-0.3, 0, -6, 2.5, 3.8, -5.5],
    },
    {
      id: 'roda',
      an: 1,
      nome: 'Começar a Roda de Perguntas',
      x: RODA.x,
      z: RODA.z,
      alvo: [RODA.x, 1, RODA.z],
      caixa: null,
      raio: 2,
    },
  ] as (Omit<Zona, 'an'> & { an?: number })[]
).map(z => ({ an: 0, ...z }));

export type Obstaculo =
  { an: number; x0: number; x1: number; z0: number; z1: number } | { an: number; x: number; z: number; raio: number };
const caixa = (an: number | undefined, x0: number, x1: number, z0: number, z1: number): Obstaculo => ({
    an: an ?? 0,
    x0,
    x1,
    z0,
    z1,
  }),
  roda = (an: number | undefined, x: number, z: number, raio: number): Obstaculo => ({ an: an ?? 0, x, z, raio });
export const OBSTACULOS: Obstaculo[] = [
  // salão
  caixa(0, BALCAO.x0, BALCAO.x1, SALA.z0, BALCAO.z1),
  caixa(0, SALA.x0, -5.05, SALA.z0, -7.05),
  caixa(0, SALA.x0, -9.05, SALA.z0, -4.2),
  caixa(0, ESCADA.x0 - 0.05, SALA.x1, SALA.z0, ESCADA.z1),
  caixa(0, SALA.x0, SALA.x0 + LAREIRA.d + 0.1, LAREIRA.z - LAREIRA.w / 2, LAREIRA.z + LAREIRA.w / 2),
  caixa(0, SALA.x0, -8.9, 0.02, 1.28),
  caixa(0, SALA.x0, -9.05, JANELA.z0 - 0.1, JANELA.z1 + 0.1),
  caixa(0, SALA.x0, -8.8, 5.2, 7.3),
  roda(0, CENTRO.x, CENTRO.z, CENTRO.raio),
  roda(0, -8.75, -4.75, 0.24),
  roda(0, -4.6, -7.2, 0.4),
  roda(0, -8.95, -3.45, 0.3),
  ...PLANTAS.map(p => roda(p.an, p.x, p.z, 0.32)),
  roda(0, 2.75, 6.95, 0.42),
  roda(0, POLTRONA.x, POLTRONA.z, 0.42),
  // biblioteca
  caixa(1, SALAS[1].x0, 2.5, SALAS[1].z0, -5.55),
  caixa(1, POCO.x0 - 0.05, SALAS[1].x1, SALAS[1].z0, POCO.z1 + 0.05),
  roda(1, QUADRO2.x, QUADRO2.z, 0.42),
  roda(1, GLOBO.x, GLOBO.z, 0.34),
  // móveis que se repetem
  ...MESOES.map(m => caixa(m.an, m.x - m.w / 2, m.x + m.w / 2, m.z - m.d / 2, m.z + m.d / 2)),
  ...MESAS_L.flatMap(m => [
    caixa(m.an, m.x - 1.5, m.x + 1.6, m.z - 0.5, m.z + 0.5),
    caixa(m.an, m.x + 0.6, m.x + 1.6, m.z, m.z + 2),
  ]),
  ...CANTOS.flatMap(c => [
    caixa(c.an, c.x, c.x + 2.45, c.z, c.z + 0.66),
    caixa(c.an, c.x, c.x + 0.66, c.z, c.z + 1.65),
    caixa(c.an, c.x + 0.8, c.x + 2.45, c.z + 0.8, c.z + 1.54),
  ]),
  ...SOFAS.map(s => {
    const deitado = Math.abs(Math.sin(s.r)) > 0.5,
      a = (deitado ? SOFA.d : SOFA.w) / 2,
      b = (deitado ? SOFA.w : SOFA.d) / 2;
    return caixa(s.an, s.x - a, s.x + a, s.z - b, s.z + b);
  }),
  ...DUPLAS.flatMap(d => [roda(d.an, d.x, d.z, 0.42), ...poltronasDe(d).map(p => roda(d.an, p.x, p.z, 0.42))]),
  ...CABINES.map(c => caixa(1, SALAS[1].x0, c.x + c.d / 2, c.z - c.w / 2, c.z + c.w / 2)),
  ...ASSENTOS.filter(a => ['cadeira', 'banco', 'conforto'].includes(a.tipo)).map(a =>
    roda(a.an, a.x, a.z, a.tipo === 'conforto' ? 0.27 : 0.19),
  ),
];
