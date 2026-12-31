// Regras do jogo: níveis, recompensas, missões, loja e cardápio. Só números e funções puras.
import { ALBUM } from './album.js';
import type {
  Avatar,
  Campo,
  Contagem,
  Dia,
  Nivel,
  Par,
  Perfil,
  PerfilVisto,
  Premio,
  Tema,
  TipoEnfeite,
} from './tipos.js';

export const XP_MINUTO = 2,
  GRAO_MINUTO = 1,
  METAS = [15, 25, 50, 90],
  META_CASA = 120,
  SELOS = 7;

const base = (n: number): number => 40 * (n - 1) + 15 * (n - 1) * (n - 2); // xp total para chegar ao nível n
export function nivel(xp: number): Nivel {
  let n = 1;
  while (xp >= base(n + 1)) n++;
  return { n, de: base(n), ate: base(n + 1), titulo: titulo(n) };
}
export const TITULOS: [number, string][] = [
  [1, 'Grão verde'],
  [3, 'Torra clara'],
  [6, 'Torra média'],
  [10, 'Torra escura'],
  [15, 'Espresso duplo'],
  [20, 'Barista'],
  [30, 'Mestre de torra'],
];
const titulo = (n: number): string => TITULOS.findLast(t => n >= t[0])?.[1] ?? '';

export const TEMAS: Record<Tema, string> = {
  prog: 'Programação',
  ia: 'Inteligência artificial',
  livre: 'Outro assunto',
};

// ---------- missões do dia: uma de cada grupo, iguais para todo mundo ----------
export interface Missao {
  id: string;
  nome: string;
  campo: Campo;
  n: number;
}
const MISSOES: Missao[][] = [
  [
    { id: 'm25', nome: 'Estude 25 minutos', campo: 'min', n: 25 },
    { id: 'm40', nome: 'Estude 40 minutos', campo: 'min', n: 40 },
    { id: 'm15', nome: 'Estude 15 minutos', campo: 'min', n: 15 },
  ],
  [
    { id: 'lic', nome: 'Passe em uma lição', campo: 'lic', n: 1 },
    { id: 'rod', nome: 'Acerte 3 na Roda de Perguntas', campo: 'rod', n: 3 },
    { id: 'des', nome: 'Resolva o desafio de código', campo: 'des', n: 1 },
  ],
  [
    { id: 'dia', nome: 'Conte no mural o que aprendeu', campo: 'dia', n: 1 },
    { id: 'caf', nome: 'Peça alguma coisa no balcão', campo: 'caf', n: 1 },
    { id: 'fal', nome: 'Diga oi no chat', campo: 'fal', n: 1 },
  ],
];
export const PREMIO_MISSAO = 15;
export const numeroDoDia = (dia: Dia): number => Math.round(Date.parse(dia + 'T12:00:00Z') / 864e5);
export const missoesDe = (dia: Dia): Missao[] => {
  const n = numeroDoDia(dia);
  return MISSOES.map((g, i) => g[(n + i * 2) % g.length]!);
};

// ---------- embalo: quanto mais tempo seguido, mais cada minuto vale ----------
export const EMBALO: Par[] = [
  [0, 0],
  [5, 10],
  [10, 20],
  [20, 35],
  [40, 50],
]; // [a partir do minuto, +%]
export const ESPERA_EMBALO = 10; // minutos de pausa que o embalo aguenta
export const embalo = (min: number): number => EMBALO.findLast(e => min >= e[0])?.[1] ?? 0;
export const proximoEmbalo = (min: number): Par | null => EMBALO.find(e => e[0] > min) ?? null;
export function embaloEntre(a: number, b: number): number {
  if (b <= a) return embalo(a);
  let s = 0;
  EMBALO.forEach(([de, pct], i) => {
    const ate = EMBALO[i + 1]?.[0] ?? Infinity;
    s += Math.max(0, Math.min(b, ate) - Math.max(a, de)) * pct;
  });
  return s / (b - a);
}

// ---------- surpresas: aparecem enquanto você estuda e ficam guardadas até abrir ----------
export const MAX_SURPRESAS = 12,
  PRIMEIRA_SURPRESA: Par = [3, 6],
  PROXIMA_SURPRESA: Par = [6, 11],
  REPETIDA = 6;
export function sorteiaPremio(album: string[], r: () => number = Math.random): Premio {
  const k = r(),
    graos = (a: number, b: number): number => a + Math.floor(r() * (b - a + 1));
  if (k < 0.55) {
    const faltam = ALBUM.filter(c => !album.includes(c.id)),
      l = faltam.length && r() < 0.75 ? faltam : ALBUM,
      c = l[Math.floor(r() * l.length)]!,
      repetida = album.includes(c.id);
    return { tipo: 'carta', carta: c.id, repetida, graos: repetida ? REPETIDA : 0, xp: repetida ? 0 : 10 };
  }
  if (k < 0.86) return { tipo: 'graos', graos: graos(6, 18), xp: 0 };
  if (k < 0.96) return { tipo: 'xp', graos: 0, xp: 30 };
  return { tipo: 'dourado', graos: 60, xp: 0 };
}

// ---------- baús da semana ----------
export const BAUS: Par[] = [
  [60, 20],
  [150, 40],
  [300, 80],
]; // [minutos na semana, grãos]; cada baú também traz uma surpresa

// ---------- pé de café: cresce com os minutos de estudo e, maduro, dá uma colheita ----------
export const PE: [number, string][] = [
  [0, 'Semente'],
  [5, 'Broto'],
  [25, 'Mudinha'],
  [50, 'Pé jovem'],
  [80, 'Florido'],
  [120, 'Maduro'],
]; // [a partir do minuto, nome]
export const COLHEITA = { min: 120, graos: 60, xp: 20 };
export interface Variedade {
  nome: string;
  fruto: string;
  vaso: string;
}
export const VARIEDADES: Variedade[] = (
  [
    ['Catuaí Vermelho', '#e23b28', '#2b63c6'],
    ['Bourbon Amarelo', '#ffc629', '#0b6e4f'],
    ['Mundo Novo', '#c3202f', '#f08a24'],
    ['Geisha', '#f2603c', '#7b3fc4'],
    ['Arara', '#ffd23f', '#d4481f'],
    ['Laurina', '#d92c4a', '#1c8fa3'],
  ] as [string, string, string][]
).map(([nome, fruto, vaso]) => ({ nome, fruto, vaso }));
/** Em que ponto está o pé de café de alguém. */
export function pe(p?: Pick<Perfil, 'pe'> | null) {
  const min = p?.pe?.min ?? 0,
    n = p?.pe?.n ?? 0,
    i = PE.findLastIndex(e => min >= e[0]),
    px = PE[i + 1] ?? null;
  return {
    min,
    n,
    i,
    nome: PE[i]![1],
    px,
    k: Math.min(1, min / COLHEITA.min),
    pronto: min >= COLHEITA.min,
    var: VARIEDADES[n % VARIEDADES.length]!,
  };
}

// ---------- conquistas: "tem" olha o perfil e diz quanto já foi ----------
type Medido = Pick<Perfil | PerfilVisto, 'cont' | 'licoes' | 'melhor' | 'total' | 'provou' | 'pe' | 'album'>;
const c = (p: Medido, k: Contagem): number => p.cont[k],
  completas = (p: Medido): number => Object.values(p.licoes).filter(n => n === 3).length;
export interface Conquista {
  id: string;
  nome: string;
  nota: string;
  n: number;
  graos: number;
  tem: (p: Medido) => number;
}
export const CONQUISTAS: Conquista[] = [
  { id: 'gole', nome: 'Primeiro gole', nota: 'Faça um check-in', n: 1, graos: 10, tem: p => p.melhor },
  { id: 'degrau', nome: 'Primeiro degrau', nota: 'Suba até a biblioteca', n: 1, graos: 10, tem: p => c(p, 'subiu') },
  { id: 'hora', nome: 'Uma hora e um café', nota: 'Some 60 minutos de estudo', n: 60, graos: 30, tem: p => p.total },
  { id: 'embalo', nome: 'No embalo', nota: 'Chegue a 40 minutos seguidos', n: 40, graos: 60, tem: p => c(p, 'embalo') },
  { id: 'tres', nome: 'Cliente da casa', nota: 'Três dias seguidos de check-in', n: 3, graos: 30, tem: p => p.melhor },
  { id: 'sete', nome: 'Mesa cativa', nota: 'Sete dias seguidos', n: 7, graos: 80, tem: p => p.melhor },
  { id: 'trinta', nome: 'Dono da chave', nota: 'Trinta dias seguidos', n: 30, graos: 400, tem: p => p.melhor },
  { id: 'dez', nome: 'Dez horas de casa', nota: 'Some 600 minutos', n: 600, graos: 150, tem: p => p.total },
  { id: 'cinquenta', nome: 'Cinquenta horas', nota: 'Some 3000 minutos', n: 3000, graos: 500, tem: p => p.total },
  { id: 'licoes', nome: 'Rato de biblioteca', nota: 'Feche 5 lições', n: 5, graos: 50, tem: completas },
  { id: 'todas', nome: 'Leu tudo', nota: 'Feche as 16 lições', n: 16, graos: 200, tem: completas },
  { id: 'desafio', nome: 'Compilou!', nota: 'Resolva um desafio de código', n: 1, graos: 20, tem: p => c(p, 'des') },
  { id: 'desafios', nome: 'Mão na massa', nota: 'Resolva 7 desafios', n: 7, graos: 100, tem: p => c(p, 'des') },
  { id: 'roda', nome: 'Pé quente', nota: 'Acerte 10 perguntas na Roda', n: 10, graos: 40, tem: p => c(p, 'rod') },
  {
    id: 'mural',
    nome: 'Quem ensina aprende',
    nota: 'Deixe 5 bilhetes no mural',
    n: 5,
    graos: 50,
    tem: p => c(p, 'dia'),
  },
  {
    id: 'paladar',
    nome: 'Paladar apurado',
    nota: 'Prove as 6 bebidas da casa',
    n: 6,
    graos: 50,
    tem: p => p.provou.length,
  },
  {
    id: 'juntos',
    nome: 'Boa companhia',
    nota: 'Estude 60 minutos com alguém na mesa',
    n: 60,
    graos: 60,
    tem: p => c(p, 'junto'),
  },
  {
    id: 'colheita',
    nome: 'Primeira colheita',
    nota: 'Cuide de um pé de café até o fim',
    n: 1,
    graos: 30,
    tem: p => p.pe.n,
  },
  { id: 'fazenda', nome: 'Fazenda própria', nota: 'Colha as 6 variedades', n: 6, graos: 150, tem: p => p.pe.n },
  {
    id: 'album',
    nome: 'Álbum completo',
    nota: 'Junte as 24 figurinhas',
    n: 24,
    graos: 300,
    tem: p => p.album.length,
  },
];

// ---------- balcão ----------
export interface Bebida {
  id: string;
  nome: string;
  preco: number;
  bonus?: number;
  cor: string;
  louca: string;
  nota: string;
}
export const CARDAPIO: Bebida[] = [
  { id: 'coado', nome: 'Café coado', preco: 0, cor: '#3a1d10', louca: '#f4f1ea', nota: 'por conta da casa' },
  { id: 'espresso', nome: 'Espresso', preco: 5, bonus: 10, cor: '#2a130a', louca: '#e8503a', nota: 'curto e direto' },
  {
    id: 'cappuccino',
    nome: 'Cappuccino',
    preco: 8,
    bonus: 15,
    cor: '#d9a978',
    louca: '#f4f1ea',
    nota: 'espuma alta e canela',
  },
  {
    id: 'gelado',
    nome: 'Café gelado',
    preco: 8,
    bonus: 15,
    cor: '#7a4a2c',
    louca: '#9fd8e8',
    nota: 'para dias de deploy',
  },
  { id: 'matcha', nome: 'Matcha', preco: 10, bonus: 20, cor: '#8fbf5a', louca: '#2f6d5c', nota: 'foco sem pressa' },
  {
    id: 'chocolate',
    nome: 'Chocolate quente',
    preco: 10,
    bonus: 20,
    cor: '#54291a',
    louca: '#f5b81f',
    nota: 'com marshmallow',
  },
];
export const MIN_BONUS = 30; // minutos de estudo que o bônus da bebida dura

// ---------- lojinha ----------
// mesa: um enfeite que fica ao seu lado quando você senta. placa: o acabamento do seu nome.
export interface Enfeite {
  id: string;
  tipo: TipoEnfeite;
  nome: string;
  preco: number;
  nota: string;
}
export const LOJA: Enfeite[] = [
  { id: 'suculenta', tipo: 'mesa', nome: 'Vasinho verde', preco: 40, nota: 'não reclama se você esquecer da água' },
  { id: 'pato', tipo: 'mesa', nome: 'Pato de borracha', preco: 60, nota: 'explique o bug para ele' },
  { id: 'vaso', tipo: 'mesa', nome: 'Vaso de latão', preco: 160, nota: 'achado em antiquário' },
  { id: 'busto', tipo: 'mesa', nome: 'Busto de mármore', preco: 500, nota: 'para quem já viu de tudo' },
  { id: 'nogueira', tipo: 'placa', nome: 'Placa de nogueira', preco: 80, nota: 'madeira escura, letra clara' },
  { id: 'esmalte', tipo: 'placa', nome: 'Placa esmaltada', preco: 140, nota: 'verde garrafa com filete' },
  { id: 'latao', tipo: 'placa', nome: 'Placa de latão', preco: 260, nota: 'polida toda manhã' },
];

// ---------- personagens ----------
type Par2 = [string, string];
export const ELENCO: { id: string; nome: string }[] = (
  [
    ['Female_Adult_01', 'Debbie'],
    ['Male_Adult_12', 'Marcus'],
    ['Female_Adult_04', 'Heather'],
    ['Male_Adult_04', 'Ray'],
    ['Female_Adult_11', 'Denise'],
    ['Male_Adult_10', 'Kenji'],
    ['Female_Adult_05', 'Joanne'],
    ['Male_Adult_03', 'Walter'],
    ['Female_Adult_12', 'Kim'],
    ['Male_Adult_09', 'Steve'],
    ['Female_Adult_08', 'Laura'],
    ['Male_Adult_13', 'Gary'],
    ['Female_Adult_02', 'Susan'],
    ['Male_Adult_06', 'Danny'],
  ] as Par2[]
).map(([id, nome]) => ({ id, nome }));
/** O personagem de número p, ou o primeiro se esse não existe. */
export const arrumaAvatar = (p: unknown): Avatar => ({ p: typeof p === 'number' && ELENCO[p] ? p : 0 });
export const sorteiaAvatar = (): Avatar => ({ p: Math.floor(Math.random() * ELENCO.length) });
