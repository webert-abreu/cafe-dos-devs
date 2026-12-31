// O porteiro: tudo o que chega de fora passa por aqui antes de tocar no jogo.
// Cada pedido tem um formato certo. O que não bate vira null e é jogado fora, sem dar erro em ninguém.
import { ASSENTOS } from './planta.js';
import { LICOES } from './licoes.js';
import { limpa, objeto, type Bruto } from './texto.js';
import type { Avatar, Emote, Tema } from './tipos.js';

type Vazio = Record<never, never>;

export interface Pedidos {
  oi: {
    nome: string;
    av: number;
    chave: string;
    codigo: boolean;
    passe?: string | undefined;
    copia?: string | undefined;
    numeros?: string | undefined;
  };
  vivo: Vazio;
  p: { x: number; z: number; r: number; a: boolean };
  escada: Vazio;
  sentar: { s: number };
  levantar: Vazio;
  chat: { m: string };
  emote: { e: Emote };
  checkin: { tema: Tema; meta: number; obj: string };
  foco: { tema: Tema; min: number };
  pausa: Vazio;
  continua: Vazio;
  parar: Vazio;
  colhe: Vazio;
  abre: Vazio;
  diario: { m: string };
  aplaude: { id: string };
  licao: { id: string; r: string[] };
  desafio: { id: string };
  roda: { tema: Tema | 'tudo' };
  pedir: { i: string };
  compra: { i: string };
  usa: { i: string };
  avatar: { av: number };
  ver: { id: number };
  frase: { m: string };
  compartilha: Vazio;
  anuncio: { id: string; c: boolean };
  audiencia: Vazio;
  copia: Vazio;
  apaga: Vazio;
}
/** O que a tela manda. É quase igual ao que o porteiro entrega: só o personagem vai como objeto, por compatibilidade. */
export type Envios = Omit<Pedidos, 'oi' | 'avatar' | 'p' | 'anuncio'> & {
  oi: Omit<Pedidos['oi'], 'av'> & { av: Avatar };
  avatar: { av: Avatar };
  p: { x: number; z: number; r: number; a: 0 | 1 };
  anuncio: { id: string; c?: 0 | 1 };
};
/** manda('chat', { m }) ou, quando não há nada para levar, só manda('parar'). */
export type Manda = <K extends keyof Envios>(t: K, ...o: object extends Envios[K] ? [] : [Envios[K]]) => void;
export type NomeDePedido = keyof Pedidos;
export type Pedido = { [K in NomeDePedido]: { t: K } & Pedidos[K] }[NomeDePedido];

const numero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v),
  inteiro = (v: unknown, a: number, b: number): v is number =>
    Number.isInteger(v) && (v as number) >= a && (v as number) <= b,
  codigo = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,40}$/.test(v),
  longo = (v: unknown, max: number): string | undefined => (typeof v === 'string' && v.length <= max ? v : undefined);
const TEMAS_OK: readonly unknown[] = ['prog', 'ia', 'livre'] satisfies Tema[],
  EMOTES: readonly unknown[] = ['acenar', 'rir', 'palmas', 'dancar'] satisfies Emote[];
export const temaDe = (v: unknown): Tema => (TEMAS_OK.includes(v) ? (v as Tema) : 'livre');
const avatarDe = (v: unknown): number => (objeto(v) && inteiro(v.p, 0, 99) ? v.p : 0);
const vazio = (): Vazio => ({}),
  porId = (m: Bruto): { id: string } | null => (codigo(m.id) ? { id: m.id } : null),
  porItem = (m: Bruto): { i: string } | null => (codigo(m.i) ? { i: m.i } : null);

const LEITORES: { [K in NomeDePedido]: (m: Bruto) => Pedidos[K] | null } = {
  oi: m => ({
    nome: limpa(m.nome, 16),
    av: avatarDe(m.av),
    chave: typeof m.chave === 'string' ? m.chave.trim().slice(0, 64) : '',
    codigo: !!m.codigo,
    passe: longo(m.passe, 3000),
    copia: longo(m.copia, 50000),
    numeros: longo(m.numeros, 12000),
  }),
  vivo: vazio,
  p: m => (numero(m.x) && numero(m.z) && numero(m.r) ? { x: m.x, z: m.z, r: m.r, a: !!m.a } : null),
  escada: vazio,
  sentar: m => (inteiro(m.s, 0, ASSENTOS.length - 1) ? { s: m.s } : null),
  levantar: vazio,
  chat: m => {
    const t = limpa(m.m, 200);
    return t ? { m: t } : null;
  },
  emote: m => (EMOTES.includes(m.e) ? { e: m.e as Emote } : null),
  checkin: m => ({ tema: temaDe(m.tema), meta: numero(m.meta) ? m.meta : 25, obj: limpa(m.obj, 80) }),
  foco: m => ({ tema: temaDe(m.tema), min: numero(m.min) ? m.min : 25 }),
  pausa: vazio,
  continua: vazio,
  parar: vazio,
  colhe: vazio,
  abre: vazio,
  diario: m => {
    const t = limpa(m.m, 160);
    return t.length >= 4 ? { m: t } : null;
  },
  aplaude: porId,
  licao: m =>
    codigo(m.id) && Object.hasOwn(LICOES, m.id) && Array.isArray(m.r) && m.r.length <= 10
      ? { id: m.id, r: m.r.map(v => (typeof v === 'string' ? v.slice(0, 400) : '')) }
      : null,
  desafio: porId,
  roda: m => ({ tema: m.tema === 'prog' || m.tema === 'ia' ? m.tema : 'tudo' }),
  pedir: porItem,
  compra: porItem,
  usa: porItem,
  avatar: m => ({ av: avatarDe(m.av) }),
  ver: m => (inteiro(m.id, 1, Number.MAX_SAFE_INTEGER) ? { id: m.id } : null),
  frase: m => ({ m: limpa(m.m, 60) }),
  compartilha: vazio,
  anuncio: m => (codigo(m.id) ? { id: m.id, c: !!m.c } : null),
  audiencia: vazio,
  copia: vazio,
  apaga: vazio,
};
/** Confere uma mensagem que veio de fora. Devolve o pedido já com os tipos certos, ou null. */
export function lePedido(v: unknown): Pedido | null {
  if (!objeto(v) || typeof v.t !== 'string' || !Object.hasOwn(LEITORES, v.t)) return null;
  const t = v.t as NomeDePedido,
    dados = LEITORES[t](v);
  return dados && ({ ...dados, t } as Pedido);
}
