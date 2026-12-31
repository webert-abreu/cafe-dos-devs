// O relógio do alto da tela e a tela de foco. Ele tem quatro estados: livre (mostra a hora), foco, pausa e descanso.
import { ESPERA_EMBALO, TEMAS, embalo, proximoEmbalo } from './regras.js';
import { anel, giraAnel, peDe, ponteiros } from './pe.js';
import { $, h, ico, procura, type Desenho, type Icone } from './base.js';
import type { Jogo } from './jogo.js';
import type { FocoVisto } from './tipos.js';
import { guarda } from './rede.js';
import { parecido } from './texto.js';
import { som } from './musica.js';

/** Um item da listinha de passos. */
interface Passo {
  t: string;
  ok: boolean;
}
interface Sala {
  eu: () => { foco: FocoVisto | null } | null;
  agora: () => number;
  /** quantas pessoas estudam na sua mesa */
  mesa: () => number;
  /** quantas pessoas estudam na casa */
  estudando: () => number;
}
export type Relogio = ReturnType<typeof criaRelogio>;

const conta = (s: number): string => `${String((s / 60) | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`,
  svg = (html: Desenho): HTMLElement => h('span', { className: 'miolo', html });
export function criaRelogio(J: Jogo, { eu, agora, mesa, estudando }: Sala) {
  let estado: '' | 'livre' | 'foco' | 'pausa' | 'descanso' = '',
    antes = '',
    descanso: { ini: number; fim: number; sino: number } | null = null,
    cheia = false;
  const el = $('#timer'),
    tela = $('#foco');
  const bt = (i: Icone, nome: string, f: () => void, c = '') =>
      h('button', { className: c, title: nome, 'aria-label': nome, onclick: f }, ico(i)),
    bts = (i: Icone, nome: string, f: () => void, c = '') => h('button', { className: c, onclick: f }, ico(i), nome);

  // ---------- passos: uma listinha só sua, guardada neste navegador ----------
  const hoje = () => J.perfil.dia,
    passos = () => {
      const p = guarda.le<{ dia: string; l: Passo[] }>('passos', { dia: '', l: [] });
      if (p.dia !== hoje()) {
        p.dia = hoje();
        p.l = p.l.filter(x => !x.ok);
      }
      p.l = p.l.filter(x => parecido(x, { t: '' }));
      return p;
    };
  function lista(): HTMLElement {
    const p = passos(),
      salva = (): void => {
        guarda.poe('passos', p);
        troca.replaceWith(lista());
      },
      campo = h('input', {
        maxLength: 80,
        placeholder: 'Ex.: ler a documentação do fetch',
        'aria-label': 'Novo passo',
      });
    const troca: HTMLElement = h(
      'div',
      { className: 'passos' },
      h('h2', {}, 'Seus passos'),
      p.l.length
        ? h(
            'ul',
            {},
            p.l.map((x, i) =>
              h(
                'li',
                { className: x.ok ? 'sim' : '' },
                h(
                  'button',
                  {
                    className: 'caixinha',
                    role: 'checkbox',
                    'aria-checked': String(!!x.ok),
                    'aria-label': x.t,
                    onclick: () => {
                      x.ok = !x.ok;
                      if (x.ok) som.toca('certo');
                      salva();
                    },
                  },
                  x.ok ? ico('certo') : '',
                ),
                h('span', {}, x.t),
                h(
                  'button',
                  {
                    className: 'tira',
                    'aria-label': `Tirar ${x.t}`,
                    onclick: () => {
                      p.l.splice(i, 1);
                      salva();
                    },
                  },
                  ico('x'),
                ),
              ),
            ),
          )
        : h('p', {}, 'Quebre o assunto em pedaços pequenos. Riscar um da lista é meio caminho.'),
      p.l.length < 8 &&
        h(
          'form',
          {
            onsubmit: (e: SubmitEvent) => {
              e.preventDefault();
              const t = campo.value.trim();
              if (!t) return;
              p.l.push({ t, ok: false });
              salva();
              procura('.passos input', tela)?.focus();
            },
          },
          campo,
          h('button', { 'aria-label': 'Adicionar passo' }, ico('mais')),
        ),
    );
    return troca;
  }

  // ---------- monta cada estado ----------
  const parar = () => J.manda('parar'),
    pausar = () => J.manda('pausa'),
    voltar = () => J.manda('continua');
  function monta() {
    const p = peDe(J.perfil),
      f = eu()?.foco;
    el.className = estado;
    tela.className = estado;
    el.hidden = false;
    if (estado === 'livre')
      el.replaceChildren(
        h(
          'button',
          { className: 'dia', 'aria-label': 'Ver o seu dia', onclick: () => J.paineis.abre('hoje') },
          h('span', { className: 'visor' }, svg(ponteiros())),
          h('span', { className: 'texto' }, h('b'), h('small')),
        ),
      );
    else if (estado === 'descanso')
      el.replaceChildren(
        h(
          'span',
          { className: 'visor' },
          h('span', { html: anel(0, 13) }),
          h('span', { className: 'miolo' }, ico('xicara')),
        ),
        h('span', { className: 'texto' }, h('b'), h('small', {}, 'Descanso: beba água')),
        bts('foco', 'Voltar', () => J.voltaDoDescanso(), 'principal'),
        bt('x', 'Encerrar o descanso', fimDescanso),
      );
    else
      el.replaceChildren(
        h('span', { className: 'visor' }, h('span', { html: anel(0, 13) }), svg(p.svg)),
        h('span', { className: 'texto' }, h('b'), h('small')),
        estado === 'pausa' ? bts('foco', 'Voltar', voltar, 'principal') : bt('pausa', 'Pausar', pausar),
        bt('tela', 'Abrir a tela de foco', () => abre()),
        bt('para', 'Encerrar a sessão', parar),
      );
    if (cheia && estado === 'livre') fecha();
    if (cheia)
      tela.replaceChildren(
        h(
          'div',
          { className: 'centro' },
          h(
            'div',
            { className: 'grande' },
            h('span', { html: anel(0, 5) }),
            estado === 'descanso' ? h('span', { className: 'miolo' }, ico('xicara')) : svg(p.svg),
            h('b'),
          ),
          h('h1', {}, estado === 'descanso' ? 'Descanso' : J.perfil.checkin?.obj || (f ? TEMAS[f.tema] : '')),
          h('p', { className: 'linha' }),
          h(
            'div',
            { className: 'botoes' },
            estado === 'foco'
              ? bts('pausa', 'Pausar', pausar)
              : bts('foco', 'Voltar ao estudo', estado === 'pausa' ? voltar : () => J.voltaDoDescanso(), 'principal'),
            estado === 'descanso' ? bts('x', 'Encerrar', fimDescanso) : bts('para', 'Encerrar', parar),
            bts('livro', 'Trilhas', () => {
              fecha();
              J.paineis.abre('trilhas');
            }),
            bts('casa', 'Ver o café', () => fecha()),
          ),
        ),
        h('aside', {}, lista(), h('p', { className: 'rodape' })),
      );
  }
  function atualiza() {
    const pessoa = eu();
    if (!pessoa) return;
    const f = pessoa.foco,
      t = agora(),
      novo = f ? (f.pausa ? 'pausa' : 'foco') : descanso ? 'descanso' : 'livre';
    if (f && descanso) limpaDescanso();
    if (novo !== estado) {
      estado = novo;
      antes = '';
      monta();
      if (novo === 'livre') document.title = 'Café dos Devs';
    }
    if (novo === 'livre') {
      const d = new Date(),
        meta = J.perfil.checkin?.meta,
        min = J.perfil.hoje.min,
        ch = `${d.getHours()}:${d.getMinutes()}:${min}:${meta}`;
      if (ch === antes) return;
      antes = ch;
      $('.miolo', el).innerHTML = ponteiros(d);
      $('b', el).textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
      $('small', el).textContent = !meta
        ? 'Seu dia começa aqui'
        : min >= meta
          ? `Meta batida: ${min} min`
          : `Hoje: ${min} de ${meta} min`;
      return;
    }
    const marca = f ?? descanso;
    if (!marca) return;
    const ref = f?.pausa || t,
      resta = Math.max(0, Math.ceil((marca.fim - ref) / 1000)),
      volta = f?.pausa ? Math.max(1, Math.ceil(ESPERA_EMBALO - (t - f.pausa) / 60000)) : 0,
      ch = resta + ':' + volta;
    if (ch === antes) return;
    antes = ch;
    const k = (ref - marca.ini) / (marca.fim - marca.ini),
      rel = conta(resta),
      linhas: string[] = [];
    if (f) {
      const seguidos = (f.base || 0) + (ref - f.ini) / 60000,
        pct = embalo(seguidos),
        px = proximoEmbalo(seguidos),
        n = mesa();
      if (f.pausa) linhas.push(`Em pausa. Guardo seu lugar por mais ${volta} min`);
      else {
        linhas.push(
          pct ? `Embalo de +${pct}%` : 'Pegando embalo',
          px ? `+${px[1]}% em ${Math.max(1, Math.ceil(px[0] - seguidos))} min` : 'no máximo',
        );
        if (n) linhas.push('mesa +20%');
      }
      const pe = String(peDe(J.perfil).i);
      if (el.dataset.pe !== pe) {
        el.dataset.pe = pe;
        monta();
      } // o pé cresceu
      $('small', el).textContent = f.pausa ? (linhas[0] ?? '') : J.perfil.checkin?.obj || TEMAS[f.tema];
    }
    $('b', el).textContent = rel;
    giraAnel(el, k);
    document.title = `${rel} · ${f ? (f.pausa ? 'Em pausa' : 'Estudando') : 'Descanso'}`;
    if (cheia) {
      giraAnel(tela, k);
      $('.grande b', tela).textContent = rel;
      $('.linha', tela).textContent = f
        ? linhas.join(' · ')
        : 'Tire os olhos da tela um pouquinho. O sino avisa a hora de voltar.';
      const q = estudando(),
        m = J.musica.atual;
      $('.rodape', tela).textContent = [
        q > 1 && !J.solo ? `${q} pessoas estudando agora` : '',
        m ? `Tocando ${m.nome}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
    }
  }

  // ---------- descanso entre sessões ----------
  const limpaDescanso = () => {
    if (descanso) clearTimeout(descanso.sino);
    descanso = null;
  };
  function fimDescanso(): void {
    limpaDescanso();
    atualiza();
  }
  function descansa(min = 5) {
    limpaDescanso();
    const t = agora();
    descanso = {
      ini: t,
      fim: t + min * 60000,
      sino: setTimeout(() => {
        som.toca('sino');
        fimDescanso();
        J.acabouDescanso();
      }, min * 60000),
    };
    atualiza();
  }
  function abre() {
    cheia = true;
    J.telaCheia = true;
    tela.hidden = false;
    antes = '';
    monta();
    atualiza();
    procura('.botoes button', tela)?.focus({ preventScroll: true });
  }
  function fecha() {
    cheia = false;
    J.telaCheia = false;
    tela.hidden = true;
    tela.replaceChildren();
  }
  setInterval(() => {
    if (document.hidden) atualiza();
  }, 1000); // com a aba escondida, o título continua contando
  return {
    atualiza,
    descansa,
    fimDescanso,
    abre,
    fecha,
    get cheia() {
      return cheia;
    },
    refaz() {
      if (estado) {
        antes = '';
        monta();
        atualiza();
      }
    },
  };
}
