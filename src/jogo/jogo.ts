// O que o jogo oferece às suas partes. Os painéis, o relógio e o passeio só conhecem o que está aqui.
import type { Telao } from './ceu.js';
import type { Enfeite } from './regras.js';
import type { Musica } from './musica.js';
import type { Manda } from './pedidos.js';
import type {
  Audiencia,
  Avatar,
  Bonus,
  Casa,
  Cracha,
  FimDeFoco,
  LinhaDoPlacar,
  Nota,
  PerfilVisto,
  Recado,
  Recados,
  Tema,
} from './tipos.js';

/** Uma sessão de estudo pedida pela pessoa. */
export interface Sessao {
  min: number;
  tema: Tema;
  obj: string;
}
/** Os avisos de prêmio que esperam o fim da sessão. */
export type Ganho = Extract<Recado, { t: 'ganhou' }>;
export type Extra = Ganho | Extract<Recado, { t: 'subiu' }>;

/** Os painéis que abrem sem precisar de mais nada. */
export type PainelSimples =
  | 'checkin'
  | 'hoje'
  | 'cardapio'
  | 'trilhas'
  | 'desafio'
  | 'mural'
  | 'ranking'
  | 'vitrola'
  | 'loja'
  | 'roda'
  | 'conquistas'
  | 'perfil'
  | 'ajuda';
/** Cada painel e o que ele precisa receber para abrir. */
export type Aberturas = Record<PainelSimples, []> & {
  estudar: [minutos?: number];
  cracha: [{ d: Cracha; acena: () => void }];
  anuncio: [Telao];
  audiencia: [Audiencia];
};
export interface Paineis {
  abre: <K extends keyof Aberturas>(id: K, ...x: Aberturas[K]) => void;
  fecha: () => void;
  fimfoco: (m: FimDeFoco, extras?: Extra[]) => void;
  premio: (m: Recados['premio']) => void;
  colheita: (m: Recados['colheita']) => void;
  atualiza: () => void;
  readonly aberto: string | null;
}

export interface Jogo {
  /** O perfil de quem joga. Só existe depois de entrar; antes disso, pedir por ele é erro de programação. */
  readonly perfil: PerfilVisto;
  casa: Omit<Casa, 'ok'>;
  placar: LinhaDoPlacar[];
  mural: Nota[];
  bonus: Bonus | null;
  readonly toque: boolean;
  /** sozinho, com a sala rodando neste navegador */
  solo: boolean;
  /** é a conta de quem cuida do café */
  dono: boolean;
  servidor: string | null;
  musica: Musica;
  paineis: Paineis;
  /** o passeio está na tela */
  tour: boolean;
  /** a tela de foco está aberta */
  telaCheia: boolean;
  /** o painel de lição ou de compartilhar esperando resposta */
  aoLicao: ((m: Recados['licao']) => void) | null;
  aoLink: ((c: string | null) => void) | null;
  manda: Manda;
  chave: () => string;
  conta: () => { login: string; id: number } | null;
  troca: () => void;
  sentado: () => boolean;
  focado: () => boolean;
  comeca: (s: Sessao) => void;
  descansa: (min: number) => void;
  voltaDoDescanso: () => void;
  acabouDescanso: () => void;
  passeia: () => void;
  aoFechar: () => void;
  previa: (av: Avatar | null, salvou?: boolean) => void;
  retrato: (it: Enfeite) => HTMLElement;
  contaAnuncio: (id: string, clique?: boolean) => void;
  paginaAnuncie: () => string;
}
