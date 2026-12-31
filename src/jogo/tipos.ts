// Os tipos que o jogo, o servidor e os testes dividem.
import type { ALBUM } from './album.js';

export type Par = [number, number];
export type Trio = [number, number, number];
/** Um texto como 2027-01-31. */
export type Dia = string;
export type Tema = 'prog' | 'ia' | 'livre';
export type Emote = 'acenar' | 'rir' | 'palmas' | 'dancar';
export type TipoEnfeite = 'mesa' | 'placa';
export type Figurinha = (typeof ALBUM)[number];

// ---------- o que cada pessoa tem ----------
export interface Avatar {
  p: number;
}
export type Usa = Partial<Record<TipoEnfeite, string>>;
export interface Checkin {
  tema: Tema;
  meta: number;
  obj: string;
}
/** O que dá para contar num dia. */
export type Campo = 'min' | 'lic' | 'rod' | 'des' | 'dia' | 'caf' | 'fal';
export type DiaDeEstudo = Record<Campo, number> & { feitas: string[]; checkin?: Checkin };
export type Contagem = 'des' | 'rod' | 'dia' | 'subiu' | 'embalo' | 'junto';
export interface Perfil {
  nome: string;
  av: Avatar;
  xp: number;
  graos: number;
  dias: Record<Dia, DiaDeEstudo>;
  licoes: Record<string, number>;
  itens: string[];
  usa: Usa;
  seq: number;
  melhor: number;
  ultimo: Dia | '';
  folga: Dia | '';
  selos: number;
  total: number;
  criado: Dia;
  cont: Record<Contagem, number>;
  album: string[];
  provou: string[];
  conq: string[];
  surp: number;
  baus: { ini: Dia | ''; n: number };
  pe: { min: number; n: number };
  frase?: string;
  visto?: Dia;
  /** Quando a última cópia assinada saiu. */
  v?: number;
}
export interface Nivel {
  n: number;
  de: number;
  ate: number;
  titulo: string;
}
/** O perfil como a própria pessoa vê, já com as contas do dia. */
export interface PerfilVisto extends Omit<Perfil, 'dias' | 'baus'> {
  nivel: Nivel;
  hoje: DiaDeEstudo;
  dia: Dia;
  semana: number;
  baus: number;
  checkin: Checkin | null;
  missoes: { id: string; nome: string; n: number; tem: number; feita: boolean }[];
  calendario: { d: Dia; c: boolean; min: number }[];
}
/** O crachá, como os outros veem. */
export interface Cracha {
  nome: string;
  foto: number | undefined;
  xp: number;
  seq: number;
  melhor: number;
  total: number;
  cal: string;
  conq: string[];
  nc: number;
  album: number;
  av: number;
  frase: string;
  dia: Dia;
  criado: Dia;
}

// ---------- o que todo mundo na sala vê ----------
export interface FocoVisto {
  ini: number;
  fim: number;
  tema: Tema;
  base: number;
  /** Quando a pausa começou, ou 0. */
  pausa: number;
}
export interface PessoaVista {
  id: number;
  nome: string;
  foto: number | undefined;
  av: Avatar;
  usa: Usa;
  n: number;
  an: number;
  x: number;
  z: number;
  r: number;
  /** 1 andando, 0 parada. */
  a: number;
  /** O assento, ou -1 em pé. */
  s: number;
  foco: FocoVisto | null;
  xic: string | null;
}
export interface Casa {
  min: number;
  meta: number;
  ok: boolean;
}
export interface LinhaDoPlacar {
  nome: string;
  foto: number | undefined;
  av: number;
  n: number;
  min: number;
}
export interface Nota {
  id: string;
  nome: string;
  m: string;
  min: number;
  tema: Tema;
  dia: Dia;
  palmas: number;
}
export type FaseDaRoda = 'chamada' | 'pergunta' | 'resposta' | 'podio';
export interface Pontuacao {
  id: number;
  nome: string;
  pts: number;
  seg: number;
}
export interface RodaVista {
  fase: FaseDaRoda;
  i: number;
  n: number;
  ini: number;
  ate: number;
  por: string;
  p: { p: string; o: string[] } | null;
  certa: number;
  x: string;
  pontos: Pontuacao[];
}
export interface Bonus {
  pct: number;
  min: number;
}
export interface Premio {
  tipo: 'carta' | 'graos' | 'xp' | 'dourado';
  carta?: string;
  repetida?: boolean;
  graos: number;
  xp: number;
}
export interface Audiencia {
  desde: Dia;
  mes: number;
  /** dia, pessoas, minutos de estudo */
  dias: [Dia, number, number][];
  anuncios: { id: string; v: number; c: number }[];
}
export interface FimDeFoco {
  min: number;
  meta: number;
  cheio: boolean;
  xp: number;
  graos: number;
  junto: boolean;
  embalo: number;
  motivo: string;
}
export interface Fala {
  id?: number;
  nome?: string;
  aviso?: boolean;
  m: string;
}

// ---------- mensagens da casa para a tela ----------
export interface Recados {
  erro: { m: string; login?: boolean; codigo?: boolean };
  bemvindo: {
    id: number;
    chave?: string | undefined;
    agora: number;
    eu: PessoaVista;
    gente: PessoaVista[];
    conversa: Fala[];
    perfil: PerfilVisto;
    casa: Casa;
    placar: LinhaDoPlacar[];
    mural: Nota[];
    roda: RodaVista | null;
    dono?: boolean | undefined;
  };
  entrou: { p: PessoaVista };
  saiu: { id: number };
  /** id, x, z, direção, andando */
  ps: { l: [number, number, number, number, number][] };
  andar: { id: number; an: number; x: number; z: number };
  sentou: { id: number; s: number };
  levantou: { id: number; x: number; z: number };
  chat: Fala;
  emote: { id: number; e: Emote };
  checkin: { id: number; seq: number };
  foco: { id: number; foco: FocoVisto | null };
  fimfoco: FimDeFoco;
  perfil: { p: PerfilVisto };
  casa: { casa: Casa; placar: LinhaDoPlacar[] };
  metacasa: object;
  ganhou: { xp: number; graos: number; por: string };
  subiu: { n: number; titulo: string };
  festa: { id: number; n: number };
  surpresa: { n: number };
  premio: Premio & { resta: number };
  conquista: { id: string };
  colheita: { n: number };
  mural: { mural: Nota[] };
  licao: { id: string; certas: boolean[]; n: number };
  roda: { r: RodaVista | null };
  /** quem está em qual tapete */
  votos: { certa: number; v: Par[] };
  aviso: { m: string };
  preparo: { id: number; i: string };
  xic: { id: number; i: string };
  bonus: { bonus: Bonus | null };
  visual: { id: number; av: Avatar; usa: Usa };
  cracha: { id: number; d: Cracha };
  link: { c: string | null };
  /** c: cópia assinada do progresso; n: audiência fechada, que só o servidor lê */
  copia: { c: string; n?: string | undefined };
  audiencia: { r: Audiencia };
  apagado: object;
}
export type NomeDeRecado = keyof Recados;
export type Recado = { [K in NomeDeRecado]: { t: K } & Recados[K] }[NomeDeRecado];
