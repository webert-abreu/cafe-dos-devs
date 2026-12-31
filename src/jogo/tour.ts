// O passeio de chegada: a câmera visita cada canto e um cartão explica para que serve.
import { RELOGIO, ZONAS, type Zona } from './planta.js';
import { $, h, ico, recheia } from './base.js';
import type { Cena } from './cena.js';
import type { Jogo } from './jogo.js';
import type { Trio } from './tipos.js';
import { desenhaPe } from './pe.js';
import { VARIEDADES } from './regras.js';

/** Uma parada: título, texto, botão, para onde olhar e de que altura. */
interface Parada {
  t: string;
  d: string;
  b?: string;
  em?: Trio | undefined;
  alto?: number;
  pe?: boolean;
  fim?: boolean;
}
export type Tour = ReturnType<typeof criaTour>;

const zona = (id: Zona['id']): Trio | undefined => ZONAS.find(z => z.id === id)?.alvo;
const paradas = (J: Jogo): Parada[] => [
  {
    t: `Que bom ter você aqui, ${J.perfil.nome}!`,
    d: 'O café fica numa esquina de Nova York. Aqui a gente estuda programação e IA no próprio ritmo, com jazz e boa companhia. Vamos dar uma volta? São cinco paradas, menos de um minuto.',
    b: 'Mostrar o café',
  },
  {
    t: 'Sente e estude',
    d: 'Toque em Estudar, diga o que quer aprender e por quanto tempo. Seu personagem acha uma mesa sozinho e o relógio já começa.',
    em: [6.3, 1.2, 3.6],
    alto: 6.6,
  },
  {
    t: 'O relógio cuida do tempo',
    d: 'Ele conta a sessão, aceita pausa e toca o sino quando acaba. Pode trocar de aba para estudar: ele continua contando.',
    em: RELOGIO,
    alto: 5.2,
  },
  {
    t: 'Estudar faz crescer',
    d: 'Cada minuto rende grãos para gastar aqui no balcão e faz crescer o seu pé de café. Com 120 minutos ele amadurece e você colhe.',
    em: zona('cardapio'),
    alto: 6,
    pe: true,
  },
  {
    t: 'Sem ideia do que estudar?',
    d: 'A estante tem lições de um minuto sobre programação e IA, e um desafio de código novo por dia.',
    em: zona('trilhas'),
    alto: 5.6,
  },
  {
    t: J.solo ? 'Tem mais lá em cima' : 'A turma está por aqui',
    d: J.solo
      ? 'Suba a escada para a biblioteca: lá ficam o jogo de perguntas, suas conquistas e o álbum de figurinhas.'
      : 'Converse pelo chat, sente à mesma mesa para render mais e leia no mural o que aprenderam. Na biblioteca, lá em cima, tem jogo de perguntas.',
    em: zona('mural'),
    alto: 6.4,
  },
  { t: 'É isso. Bora começar?', d: 'Uma primeira sessão de 15 minutos já faz seu pé de café brotar.', fim: true },
];
export function criaTour(J: Jogo, C: Pick<Cena, 'mira' | 'centra'>, aoFim: (comecar: boolean) => void) {
  let i = -1,
    l: Parada[] = [];
  const el = $('#tour');
  function vai(n: number): void {
    const p = l[n];
    if (!p) return;
    i = n;
    C.mira(p.em ?? [-2, 1, -2], p.em ? (p.alto ?? 6) : 25);
    const pula = h('button', { className: 'link', onclick: () => fim() }, 'Pular');
    recheia(el, [
      p.pe &&
        h(
          'div',
          { className: 'fases', 'aria-hidden': 'true' },
          [1, 2, 3, 4, 5].map(k => h('span', { html: desenhaPe(k, VARIEDADES[0]!) })),
        ),
      h('h2', { tabIndex: -1 }, p.t),
      h('p', {}, p.d),
      h(
        'div',
        { className: 'pe' },
        p.fim
          ? h('button', { className: 'leve', onclick: () => fim() }, 'Só olhar por aí')
          : i
            ? h('button', { className: 'leve', 'aria-label': 'Voltar', onclick: () => vai(i - 1) }, 'Voltar')
            : pula,
        i > 0 &&
          !p.fim &&
          h(
            'span',
            { className: 'pontos', 'aria-label': `Parada ${i} de ${l.length - 2}` },
            l.slice(1, -1).map((_, k) => h('i', { className: k + 1 === i ? 'aqui' : '' })),
          ),
        h(
          'button',
          { className: 'principal', onclick: () => (p.fim ? fim(true) : vai(i + 1)) },
          p.fim ? [ico('foco'), 'Começar com 15 min'] : (p.b ?? 'Próximo'),
        ),
      ),
      i > 0 && !p.fim && pula,
    ]);
    $('h2', el).focus({ preventScroll: true });
  }
  function fim(comeca = false) {
    if (i < 0) return;
    i = -1;
    J.tour = false;
    el.hidden = true;
    el.replaceChildren();
    document.body.classList.remove('emtour');
    C.centra();
    aoFim(comeca);
  }
  return {
    comeca() {
      l = paradas(J);
      J.tour = true;
      el.hidden = false;
      document.body.classList.add('emtour');
      vai(0);
    },
    fim,
    get alvo(): Trio | null {
      return l[i]?.em ?? null;
    },
    tecla(k: string) {
      if (k === 'escape') fim();
      else if (k === 'arrowright' && i < l.length - 1) vai(i + 1);
      else if (k === 'arrowleft' && i > 0) vai(i - 1);
    },
  };
}
