// Os painéis: check-in, cardápio, trilhas, lições, desafio, mural, placar, música, lojinha, perfil e ajuda.
import {
  BAUS,
  CARDAPIO,
  COLHEITA,
  CONQUISTAS,
  ELENCO,
  ESPERA_EMBALO,
  LOJA,
  METAS,
  META_CASA,
  MIN_BONUS,
  SELOS,
  TEMAS,
  embalo,
  numeroDoDia,
  sorteiaAvatar,
} from './regras.js';
import { ALBUM } from './album.js';
import { anel, peDe } from './pe.js';
import { LICOES, TRILHAS, embaralha, type Trilha } from './licoes.js';
import { desafioDe, inicio } from './desafios.js';
import { editor, roda } from './codigo.js';
import { guarda } from './rede.js';
import { som } from './musica.js';

import { $, comFoco, graos, h, ico, pincel, procura, recheia, type Filho } from './base.js';
import type { Aberturas, Extra, Jogo, Paineis, PainelSimples } from './jogo.js';
import type { Telao } from './ceu.js';
import type { Audiencia, Avatar, Cracha, Figurinha, FimDeFoco, Recados, Tema, TipoEnfeite } from './tipos.js';
import { cracha, foto, imagem, resumo } from './cracha.js';
import {
  ANUNCIOS,
  CONVITE,
  clara,
  desenhaAnuncio,
  eAnuncio,
  eDeDentro,
  endereco,
  site,
  valendo,
  type Letreiro,
  type LugarDeAnuncio,
} from './letreiros.js';
const cor: Record<Tema, string> = { prog: '#2b63c6', ia: '#7b3fc4', livre: '#d4481f' };

export function avisa(...x: Filho[]): void {
  const a = h('div', { className: 'aviso' }, x),
    c = $('#avisos');
  c.append(a);
  while (c.childElementCount > 4) c.firstElementChild?.remove();
  setTimeout(() => {
    a.classList.add('sai');
    setTimeout(() => a.remove(), 350);
  }, 3800);
}

// ---------- escolha do personagem ----------
export function criador(av: Avatar, aoMudar: () => void) {
  const cx = h('div', { className: 'criador', role: 'group', 'aria-label': 'Personagem' }),
    marca = (): void => bt.forEach((b, i) => b.setAttribute('aria-pressed', String(i === av.p))),
    muda = (p: number) => {
      av.p = p;
      marca();
      aoMudar();
    };
  const bt = ELENCO.map((e, i) =>
    h(
      'button',
      { type: 'button', onclick: () => muda(i) },
      h('img', { alt: '', src: `gente/${e.id}.webp`, width: 96, height: 96, loading: 'eager' }),
      h('span', {}, e.nome),
    ),
  );
  cx.append(...bt);
  marca();
  return {
    cx,
    sorteia() {
      let p = av.p;
      while (p === av.p) p = sorteiaAvatar().p;
      muda(p);
      bt[p]?.scrollIntoView({ block: 'nearest' });
    },
  };
}

// ---------- painéis ----------
type Aba = Trilha['id'] | 'desafio';
/** Uma opção: valor, nome e cor. */
type Opcao<T> = readonly [T, string, string?];
export function criaPaineis(J: Jogo): Paineis {
  const p = $('#painel'),
    corpo = $('#corpo'),
    tit = $('#ptitulo');
  let aberto: string | null = null,
    antes: HTMLElement | null = null,
    aoSair: (() => void) | null = null;
  const larga = () => {
    const f = aoSair;
    aoSair = null;
    f?.();
  };
  $('#fechar').append(ico('x'));
  $('#fechar').onclick = () => fecha();
  function abre(id: string, titulo: string, filhos: Filho, largo = false): void {
    if (id !== aberto) larga();
    if (!aberto) antes = comFoco();
    aberto = id;
    tit.textContent = titulo;
    recheia(corpo, filhos);
    p.classList.toggle('largo', largo);
    p.hidden = false;
    document.body.classList.add('compainel');
    corpo.scrollTop = 0;
    tit.focus({ preventScroll: true });
  }
  function fecha() {
    if (!aberto) return;
    larga();
    aberto = null;
    p.hidden = true;
    document.body.classList.remove('compainel');
    if (antes?.isConnected && antes !== document.body) antes.focus({ preventScroll: true });
    else comFoco()?.blur();
    J.aoFechar();
  }
  const troca = (id: string, f: () => void) => {
    if (aberto === id) {
      const y = corpo.scrollTop;
      f();
      corpo.scrollTop = y;
    }
  };
  const escolhas = <T extends string>(nome: string, l: readonly Opcao<T>[], atual: T, muda: (v: T) => void) =>
    h(
      'div',
      { className: 'escolhas', role: 'group', 'aria-label': nome },
      l.map(([v, t, c]) =>
        h(
          'button',
          { type: 'button', 'aria-pressed': String(v === atual), style: c ? `--c:${c}` : '', onclick: () => muda(v) },
          t,
        ),
      ),
    );

  const cartao = () =>
    h(
      'div',
      { className: 'cartao' },
      h('h3', {}, 'Cartão fidelidade'),
      h(
        'div',
        { className: 'selos' },
        Array.from({ length: SELOS }, (_, i) => h('span', { className: i < J.perfil.selos ? 'sim' : '' }, ico('grao'))),
      ),
      h('small', {}, `Complete ${SELOS} check-ins e ganhe 50 grãos.`),
    );

  function cardapio() {
    abre('cardapio', 'Cardápio', [
      h('p', {}, `Cada bebida paga deixa seu estudo mais forte por ${MIN_BONUS} minutos.`),
      J.bonus &&
        h(
          'p',
          { className: 'dica' },
          `Bônus ativo: +${J.bonus.pct}% nos próximos ${Math.ceil(J.bonus.min)} minutos de estudo.`,
        ),
      h(
        'ul',
        { className: 'lista' },
        CARDAPIO.map(c =>
          h(
            'li',
            {},
            h('i', { className: 'copo', style: `--c:${c.louca};--k:${c.cor}` }),
            h('div', {}, h('b', {}, c.nome), h('small', {}, c.bonus ? `${c.nota} · +${c.bonus}%` : c.nota)),
            h(
              'button',
              {
                disabled: J.perfil.graos < c.preco,
                onclick: () => {
                  J.manda('pedir', { i: c.id });
                  fecha();
                },
              },
              c.preco ? graos(c.preco) : 'Grátis',
            ),
          ),
        ),
      ),
      h('small', {}, 'Você tem ', graos(J.perfil.graos), '. Estudar rende grãos.'),
    ]);
  }

  let aba: Aba = 'prog';
  const ABAS: Opcao<Aba>[] = [
    ['prog', 'Programação', cor.prog],
    ['ia', 'IA', cor.ia],
    ['desafio', 'Desafio do dia', cor.livre],
  ];
  function trilhas(qual?: Trilha['id']): void {
    if (qual) aba = qual;
    const L = J.perfil.licoes,
      t = TRILHAS.find(t => t.id === aba) ?? TRILHAS[0]!,
      d = desafioDe(numeroDoDia(J.perfil.dia));
    abre('trilhas', 'Trilhas de estudo', [
      escolhas('Trilha', ABAS, aba, v => (v === 'desafio' ? desafio() : trilhas(v))),
      h('p', {}, 'Leitura de um minuto e três perguntas. Refaça quando quiser para fechar as três.'),
      h(
        'ol',
        { className: 'licoes' },
        t.licoes.map((l, i) =>
          h(
            'li',
            {},
            h(
              'button',
              { onclick: () => licao(l.id) },
              h('b', {}, `${i + 1}`),
              h('span', {}, l.nome),
              h(
                'span',
                { className: 'graozinhos', 'aria-label': `${L[l.id] || 0} de 3` },
                [0, 1, 2].map(k => h('i', { className: k < (L[l.id] || 0) ? 'sim' : '' }, ico('grao'))),
              ),
            ),
          ),
        ),
      ),
      h('small', {}, `Desafio de hoje: ${d.nome}${J.perfil.hoje.des ? ' (resolvido)' : ''}`),
    ]);
  }
  function licao(id: string): void {
    const l = LICOES[id];
    if (!l) return;
    const sem = Date.now() >>> 0,
      qs = l.perguntas.map((q, i) => ({ ...q, o: embaralha([q.c, ...q.e], sem + i * 77) })),
      r: string[] = [];
    const volta = () => h('button', { className: 'link', onclick: () => trilhas(l.trilha) }, 'Voltar às trilhas');
    abre(
      'licao',
      l.nome,
      [
        h(
          'div',
          { className: 'leitura' },
          l.texto.map(t => h('p', {}, t)),
          l.codigo && h('pre', {}, l.codigo),
        ),
        h('button', { className: 'principal', onclick: () => pergunta(0) }, 'Responder 3 perguntas'),
        volta(),
      ],
      true,
    );
    function pergunta(i: number): void {
      const q = qs[i];
      if (!l || !q) return;
      const ops = h(
          'div',
          { className: 'opcoes' },
          q.o.map(o => {
            const bt: HTMLButtonElement = h(
              'button',
              {
                onclick: () => {
                  const ok = o === q.c;
                  r[i] = o;
                  som.toca(ok ? 'certo' : 'errado');
                  for (const b of ops.querySelectorAll('button')) {
                    b.disabled = true;
                    if (b.textContent === q.c) b.className = 'certa';
                  }
                  if (!ok) bt.className = 'errada';
                  fim.replaceChildren(
                    h('p', { className: 'explica' }, h('b', {}, ok ? 'Isso! ' : 'Quase. '), q.x),
                    h(
                      'button',
                      {
                        className: 'principal',
                        onclick: () => (i < 2 ? pergunta(i + 1) : J.manda('licao', { id, r })),
                      },
                      i < 2 ? 'Próxima' : 'Ver resultado',
                    ),
                  );
                  $('button', fim).focus();
                },
              },
              o,
            );
            return bt;
          }),
        ),
        fim = h('div', { className: 'fim' });
      abre(
        'licao',
        l.nome,
        [h('small', {}, `Pergunta ${i + 1} de 3`), h('h3', { className: 'grande' }, q.p), ops, fim],
        true,
      );
    }
    J.aoLicao = m => {
      if (aberto !== 'licao' || m.id !== id) return;
      const prox = TRILHAS.find(t => t.id === l.trilha)?.licoes ?? [],
        k = prox.findIndex(x => x.id === id),
        n = prox[k + 1];
      abre(
        'licao',
        l.nome,
        [
          h(
            'div',
            { className: 'placarzao' },
            m.certas.map(c => h('i', { className: c ? 'sim' : '' }, ico('grao'))),
          ),
          h(
            'h3',
            { className: 'grande' },
            ['Vale reler com calma', 'Um bom começo', 'Passou! Falta uma', 'Lição completa'][m.n] ?? '',
          ),
          h('p', {}, m.n === 3 ? 'Você fechou esta lição.' : 'Só paga o que melhorar, então tente de novo sem medo.'),
          h(
            'div',
            { className: 'botoes' },
            m.n < 3 &&
              h('button', { className: m.n < 2 ? 'principal' : 'leve', onclick: () => licao(id) }, 'Tentar de novo'),
            m.n >= 2 && n && h('button', { className: 'principal', onclick: () => licao(n.id) }, `Próxima: ${n.nome}`),
          ),
          volta(),
        ],
        true,
      );
    };
  }
  function desafio() {
    aba = 'desafio';
    const d = desafioDe(numeroDoDia(J.perfil.dia)),
      ch = 'codigo:' + d.id,
      feito = J.perfil.hoje.des,
      res = h('div', { className: 'testes', role: 'status' }),
      bt = h('button', { className: 'principal', onclick: vai }, 'Rodar testes'),
      ed = editor(guarda.le(ch, '') || inicio(d), vai);
    async function vai(): Promise<void> {
      bt.disabled = true;
      bt.textContent = 'Rodando…';
      guarda.poe(ch, ed.valor);
      const r = await roda(ed.valor, d);
      bt.disabled = false;
      bt.textContent = 'Rodar testes';
      const ok = r.testes?.every(t => t.ok);
      som.toca(ok ? 'nivel' : 'errado');
      recheia(res, [
        r.erro && h('p', { className: 'ruim' }, r.erro),
        ...(r.testes ?? []).map((t, i) =>
          h(
            'p',
            { className: t.ok ? 'bom' : 'ruim' },
            h('code', {}, `${d.fn}(${d.testes[i]?.[0].map(a => JSON.stringify(a)).join(', ') ?? ''})`),
            t.ok ? ' passou' : ` deveria dar ${JSON.stringify(d.testes[i]?.[1])}, veio ${t.veio}`,
          ),
        ),
        r.saida?.length ? h('pre', {}, r.saida.join('\n')) : null,
        ok &&
          h(
            'p',
            { className: 'explica' },
            h('b', {}, 'Todos os testes passaram! '),
            J.perfil.hoje.des ? 'O prêmio de hoje você já levou.' : 'Prêmio a caminho. Amanhã tem outro.',
          ),
      ]);
      if (ok && !J.perfil.hoje.des) J.manda('desafio', { id: d.id });
    }
    abre(
      'desafio',
      'Desafio do dia',
      [
        escolhas('Trilha', ABAS, 'desafio', v => {
          if (v !== 'desafio') trilhas(v);
        }),
        h('h3', { className: 'grande' }, d.nome, feito ? h('span', { className: 'ok' }, ico('certo')) : null),
        h('p', {}, d.pede),
        ed.cx,
        h(
          'div',
          { className: 'botoes' },
          h(
            'button',
            {
              className: 'leve',
              onclick: () => {
                ed.valor = inicio(d);
              },
            },
            'Recomeçar',
          ),
          bt,
        ),
        res,
        h('small', {}, 'JavaScript. Ctrl+Enter também roda. O código só é executado no seu navegador.'),
      ],
      true,
    );
  }

  function mural() {
    abre('mural', 'O que a turma aprendeu', [
      h('p', {}, 'Termine uma sessão de estudo para deixar o seu bilhete.'),
      J.mural.length
        ? h(
            'ul',
            { className: 'bilhetes' },
            [...J.mural].reverse().map((n, i) =>
              h(
                'li',
                { style: `--c:${['#ffe58a', '#ffc2b0', '#bfe6d2', '#cfe0ff'][i % 4] ?? ''}` },
                h('p', {}, n.m),
                h(
                  'footer',
                  {},
                  h('span', {}, `${n.nome} · ${n.min} min de ${TEMAS[n.tema].toLowerCase()}`),
                  h(
                    'button',
                    {
                      'aria-label': `Aplaudir ${n.nome}`,
                      disabled: n.nome === J.perfil.nome,
                      onclick: () => {
                        J.manda('aplaude', { id: n.id });
                        som.toca('clique');
                      },
                    },
                    ico('palmas'),
                    String(n.palmas),
                  ),
                ),
              ),
            ),
          )
        : h('p', { className: 'vazio' }, 'Nenhum bilhete ainda.'),
    ]);
  }
  function ranking() {
    abre('ranking', 'Placar da semana', [
      h('p', {}, 'Minutos de estudo desde segunda-feira.'),
      J.placar.length
        ? h(
            'ol',
            { className: 'placar' },
            J.placar.map(l =>
              h(
                'li',
                { className: l.nome === J.perfil.nome ? 'eu' : '' },
                h('span', { className: 'quem' }, foto(l, 64), h('b', {}, l.nome)),
                h('small', {}, `nível ${l.n}`),
                h('span', {}, `${l.min} min`),
              ),
            ),
          )
        : h('p', { className: 'vazio' }, 'Ninguém estudou nesta semana. Dá para ser o primeiro nome aqui.'),
      h('h3', {}, 'Seus baús da semana'),
      h('p', {}, `Você já estudou ${J.perfil.semana} minutos desde segunda.`),
      baus(),
      h('h3', {}, 'Meta da casa'),
      h(
        'p',
        {},
        `Juntos: ${J.casa.min} de ${META_CASA} minutos hoje. Quem estudar pelo menos 5 ganha 25 grãos quando a meta bater.`,
      ),
      h('div', { className: 'barra' }, h('i', { style: `width:${Math.min(100, (J.casa.min / META_CASA) * 100)}%` })),
    ]);
  }
  function vitrola() {
    const m = J.musica,
      f = m.atual,
      volume = h('input', {
        type: 'range',
        min: '0',
        max: '1',
        step: '0.01',
        value: String(m.est.volume),
        oninput: () => m.volume(volume.valueAsNumber),
      });
    abre('vitrola', 'Vitrola', [
      escolhas(
        'Estação',
        m.ESTACOES.map(e => [e.id, e.nome] as const),
        m.est.estacao,
        v => {
          m.estacao(v);
          setTimeout(() => troca('vitrola', vitrola), 60);
        },
      ),
      h('p', {}, m.ESTACOES.find(e => e.id === m.est.estacao)?.nota ?? ''),
      h('label', { className: 'campo' }, 'Volume', volume),
      f &&
        h(
          'div',
          { className: 'tocando' },
          ico('nota'),
          h(
            'div',
            {},
            h('b', {}, f.nome),
            h('small', {}, f.autor, ' · ', h('a', { href: f.fonte, target: '_blank', rel: 'noopener' }, f.licenca)),
          ),
        ),
      h(
        'small',
        {},
        'Gravações de verdade, instrumentais e livres para uso. A música é só sua: mudar aqui não muda para os outros.',
      ),
    ]);
  }
  function loja() {
    const g = (tipo: TipoEnfeite, nome: string) => [
      h('h3', {}, nome),
      h(
        'ul',
        { className: 'vitrine' },
        LOJA.filter(i => i.tipo === tipo).map(i => {
          const tem = J.perfil.itens.includes(i.id),
            usa = J.perfil.usa[i.tipo] === i.id;
          return h(
            'li',
            { className: usa ? 'usa' : '' },
            J.retrato(i),
            h('b', {}, i.nome),
            h('small', {}, i.nota),
            h(
              'button',
              {
                className: tem ? 'leve' : '',
                disabled: !tem && J.perfil.graos < i.preco,
                onclick: () => {
                  J.manda(tem ? 'usa' : 'compra', { i: i.id });
                  som.toca('moeda');
                },
              },
              tem ? (usa ? 'Tirar' : 'Usar') : graos(i.preco),
            ),
          );
        }),
      ),
    ];
    abre('loja', 'Lojinha', [
      h('p', {}, 'Você tem ', graos(J.perfil.graos), '. O enfeite fica ao seu lado quando você senta. Todo mundo vê.'),
      g('mesa', 'Para a sua mesa'),
      g('placa', 'Placa do nome'),
    ]);
  }
  function rodaPainel() {
    let t: Tema | 'tudo' = 'tudo';
    const tela = (): void =>
      abre('roda', 'Roda de Perguntas', [
        h(
          'p',
          {},
          'Cinco perguntas valendo para quem estiver por perto. Leia, ande até o tapete da resposta e espere o tempo acabar.',
        ),
        escolhas<Tema | 'tudo'>(
          'Assunto',
          [
            ['tudo', 'De tudo'],
            ['prog', 'Programação', cor.prog],
            ['ia', 'IA', cor.ia],
          ],
          t,
          v => {
            t = v;
            tela();
          },
        ),
        h(
          'button',
          {
            className: 'principal',
            onclick: () => {
              J.manda('roda', { tema: t });
              fecha();
            },
          },
          'Chamar a turma',
        ),
      ]);
    tela();
  }
  // ---------- conquistas, álbum e surpresas ----------
  const figurinha = (c: Figurinha, tem = true) =>
    h(
      'article',
      { className: 'figurinha ' + (tem ? c.tipo : 'falta') },
      h('b', {}, tem ? String(c.ano) : '?'),
      h('h4', {}, tem ? c.nome : 'Ainda não saiu'),
      tem && h('p', {}, c.texto),
    );
  let abaC: 'conquistas' | 'album' = 'conquistas';
  function conquistas(): void {
    const q = J.perfil,
      lista = CONQUISTAS.filter(c => !(J.solo && c.id === 'juntos') || q.conq?.includes(c.id)),
      abas = escolhas<'conquistas' | 'album'>(
        'Mostrar',
        [
          ['conquistas', `Conquistas ${q.conq?.length ?? 0}/${lista.length}`],
          ['album', `Álbum ${q.album?.length ?? 0}/${ALBUM.length}`],
        ],
        abaC,
        v => {
          abaC = v;
          conquistas();
        },
      );
    if (abaC === 'album')
      return abre(
        'conquistas',
        'Álbum de figurinhas',
        [
          abas,
          h('p', {}, 'Gente e momentos que fizeram a computação. As figurinhas saem nas surpresas do estudo.'),
          q.surp > 0 &&
            h('button', { className: 'principal', onclick: () => J.manda('abre') }, `Abrir surpresa (${q.surp})`),
          h(
            'div',
            { className: 'album' },
            ALBUM.map(c => figurinha(c, q.album?.includes(c.id))),
          ),
        ],
        true,
      );
    const l = lista
      .map(c => ({ c, ok: !!q.conq?.includes(c.id), v: Math.min(c.n, Math.floor(c.tem(q))) }))
      .sort((a, b) => Number(a.ok) - Number(b.ok) || b.v / b.c.n - a.v / a.c.n);
    abre('conquistas', 'Conquistas', [
      abas,
      h(
        'ul',
        { className: 'conq' },
        l.map(({ c, ok, v }) =>
          h(
            'li',
            { className: ok ? 'sim' : '' },
            h('i', {}, ico(ok ? 'certo' : 'palmas')),
            h(
              'div',
              {},
              h('b', {}, c.nome),
              h('small', {}, c.nota),
              !ok && h('span', { className: 'barra' }, h('i', { style: `width:${(v / c.n) * 100}%` })),
            ),
            h('span', {}, ok ? 'Feito' : [`${v}/${c.n}`, graos(c.graos)]),
          ),
        ),
      ),
    ]);
  }
  function premio(m: Recados['premio']): void {
    const c = m.carta && ALBUM.find(x => x.id === m.carta),
      rx =
        m.resta > 0 &&
        h('button', { className: 'principal', onclick: () => J.manda('abre') }, `Abrir a próxima (${m.resta})`),
      fim = h(
        'div',
        { className: 'botoes' },
        h('button', { className: rx ? 'leve' : 'principal', onclick: () => fecha() }, 'Fechar'),
        rx,
      );
    if (c)
      return abre('premio', m.repetida ? 'Figurinha repetida' : 'Figurinha nova!', [
        h('div', { className: 'revela' }, figurinha(c)),
        h(
          'p',
          {},
          m.repetida
            ? ['Essa você já tinha. Trocamos por ', graos(`+${m.graos}`), '.']
            : `Seu álbum tem ${J.perfil.album.length + (J.perfil.album.includes(c.id) ? 0 : 1)} de ${ALBUM.length}. Mais 10 XP para você.`,
        ),
        h(
          'button',
          {
            className: 'link',
            onclick: () => {
              abaC = 'album';
              conquistas();
            },
          },
          'Ver o álbum',
        ),
        fim,
      ]);
    abre('premio', m.tipo === 'dourado' ? 'O grão dourado!' : 'Surpresa!', [
      h(
        'div',
        { className: 'revela' },
        h(
          'div',
          { className: 'sorte ' + m.tipo },
          m.tipo === 'xp' ? h('b', {}, `+${m.xp} XP`) : [ico('grao'), h('b', {}, `+${m.graos}`)],
        ),
      ),
      h(
        'p',
        {},
        m.tipo === 'dourado'
          ? 'Esse é raro. Gaste bem, ou guarde para se exibir.'
          : m.tipo === 'xp'
            ? 'Uma ideia boa caiu no lugar certo.'
            : 'Um punhado de grãos fresquinhos.',
      ),
      fim,
    ]);
  }
  const baus = () =>
    h(
      'div',
      { className: 'baus' },
      BAUS.map(([min, g], i) => {
        const ok = J.perfil.baus > i;
        return h(
          'div',
          { className: ok ? 'sim' : '' },
          ico(ok ? 'certo' : 'presente'),
          h('b', {}, `${min} min`),
          h('small', {}, ok ? 'Aberto' : [graos(g), ' + surpresa']),
        );
      }),
    );

  // ---------- estudar: um painel só, do objetivo ao relógio ----------
  const NOMES: Record<number, string> = { 15: 'Rapidinho', 25: 'Clássico', 50: 'Mergulho', 90: 'Maratona' },
    DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
  function semana() {
    // de segunda a domingo; o calendário vem com os últimos 28 dias, terminando hoje
    const cal = J.perfil.calendario,
      hj = (new Date(J.perfil.dia + 'T12:00:00Z').getUTCDay() + 6) % 7;
    return h(
      'ul',
      { className: 'semana', 'aria-label': 'Sua semana' },
      DIAS.map((d, i) => {
        const c = cal[cal.length - 1 - hj + i],
          fez = c && (c.c || c.min > 0);
        return h(
          'li',
          { className: (fez ? 'sim ' : '') + (i === hj ? 'hoje' : ''), title: c ? `${c.min} min` : '' },
          h('i', {}, fez ? ico('certo') : ''),
          h('small', {}, d),
        );
      }),
    );
  }
  let tempo = 0;
  function estudar(quanto?: number): void {
    const c = J.perfil.checkin,
      s = {
        tema: c?.tema ?? guarda.le<Tema>('tema', 'prog'),
        min: quanto || tempo || (c?.meta ?? 25),
        obj: c?.obj ?? '',
      },
      campo = h('input', {
        id: 'obj',
        maxLength: 80,
        value: s.obj,
        placeholder: 'Ex.: entender async e await',
        autocomplete: 'off',
      });
    const comeca = () => {
      tempo = s.min;
      guarda.poe('tema', s.tema);
      const o = { ...s, obj: campo.value.trim() };
      fecha();
      J.comeca(o);
    };
    const tela = (): void => {
      const foco = comFoco()?.dataset.v,
        fim = new Date(Date.now() + s.min * 60000);
      abre(
        'estudar',
        'O que vamos estudar?',
        h(
          'form',
          {
            className: 'comeco',
            onsubmit: (e: SubmitEvent) => {
              e.preventDefault();
              comeca();
            },
          },
          h(
            'label',
            { className: 'campo', htmlFor: 'obj' },
            h('span', {}, 'Meu objetivo ', h('small', {}, 'se quiser')),
            campo,
          ),
          escolhas(
            'Assunto',
            (Object.keys(TEMAS) as Tema[]).map(k => [k, TEMAS[k], cor[k]] as const),
            s.tema,
            v => {
              s.tema = v;
              tela();
            },
          ),
          h(
            'div',
            { className: 'tempos', role: 'group', 'aria-label': 'Tempo' },
            METAS.map(m =>
              h(
                'button',
                {
                  type: 'button',
                  'data-v': String(m),
                  'aria-pressed': String(m === s.min),
                  onclick: () => {
                    s.min = m;
                    tela();
                  },
                },
                h('b', {}, String(m)),
                h('small', {}, NOMES[m] ?? ''),
              ),
            ),
          ),
          h(
            'button',
            { className: 'principal grandao' },
            ico('foco'),
            J.sentado() ? `Começar ${s.min} minutos` : `Sentar e começar`,
          ),
          h(
            'p',
            { className: 'nota' },
            `Termina às ${fim.getHours()}:${String(fim.getMinutes()).padStart(2, '0')}. Dá para pausar.`,
          ),
          semana(),
          !c &&
            h(
              'button',
              {
                type: 'button',
                className: 'link',
                onclick: () => {
                  J.manda('checkin', { tema: s.tema, meta: s.min, obj: campo.value });
                  fecha();
                },
              },
              'Hoje só quero marcar presença',
            ),
        ),
      );
      if (foco) procura(`[data-v="${foco}"]`, corpo)?.focus({ preventScroll: true });
    };
    tela();
  }
  // ---------- o seu dia: pé de café, semana, missões e baús no mesmo lugar ----------
  const cartaoPe = () => {
    const e = peDe(J.perfil),
      falta = e.px ? Math.max(1, Math.ceil(e.px[0] - e.min)) : 0;
    return h(
      'section',
      { className: 'cartaope' },
      h(
        'div',
        { className: 'visor' },
        h('span', { html: anel(e.k, 6) }),
        h('span', { className: 'miolo', html: e.svg }),
      ),
      h(
        'div',
        {},
        h('h3', {}, e.pronto ? 'Maduro! Pode colher' : e.nome),
        h(
          'p',
          {},
          e.pronto
            ? ['Rende ', graos(COLHEITA.graos), ' e uma surpresa.']
            : `Mais ${falta} min de estudo e vira ${e.px?.[1].toLowerCase() ?? ''}.`,
        ),
        h('small', {}, e.var.nome, e.n ? ` · ${e.n} ${e.n === 1 ? 'colheita' : 'colheitas'}` : ''),
        e.pronto && h('button', { className: 'principal', onclick: () => J.manda('colhe') }, 'Colher'),
      ),
    );
  };
  function hoje(): void {
    const q = J.perfil,
      meta = q.checkin?.meta,
      feitas = q.missoes.filter(m => m.feita).length;
    abre('hoje', 'Seu dia', [
      cartaoPe(),
      meta
        ? h(
            'div',
            { className: 'meta' },
            h(
              'p',
              {},
              h('b', {}, `${q.hoje.min} de ${meta} min`),
              q.hoje.min >= meta ? ' Meta batida!' : ' estudados hoje',
            ),
            h('div', { className: 'barra' }, h('i', { style: `width:${Math.min(100, (q.hoje.min / meta) * 100)}%` })),
          )
        : null,
      !J.focado() && h('button', { className: 'principal', onclick: () => estudar() }, ico('foco'), 'Estudar'),
      semana(),
      h(
        'small',
        {},
        q.seq
          ? `${q.seq} ${q.seq === 1 ? 'dia seguido' : 'dias seguidos'}. Uma falta por semana não quebra a sequência.`
          : 'Estude hoje e comece uma sequência.',
      ),
      h('h3', {}, `Missões de hoje: ${feitas} de 3`),
      h(
        'ul',
        { className: 'missoes' },
        q.missoes.map(m =>
          h(
            'li',
            { className: m.feita ? 'sim' : '' },
            h('i', {}, m.feita ? ico('certo') : ''),
            h('span', {}, m.nome),
            h('b', {}, m.feita ? '' : m.n > 1 ? `${m.tem}/${m.n}` : graos(15)),
          ),
        ),
      ),
      h('h3', {}, 'Baús da semana'),
      h('small', {}, `${q.semana} minutos desde segunda-feira.`),
      baus(),
      h(
        'div',
        { className: 'botoes' },
        h('button', { className: 'leve', onclick: conquistas }, 'Conquistas e álbum'),
        h('button', { className: 'leve', onclick: ranking }, 'Placar'),
      ),
    ]);
  }
  // ---------- fim da sessão ----------
  function fimfoco(m: FimDeFoco, extras: Extra[] = []): void {
    const t = h('textarea', {
        maxLength: 160,
        rows: 2,
        placeholder: 'Em uma frase, com as suas palavras',
        'aria-label': 'O que você aprendeu',
      }),
      q = J.perfil,
      tema = q.checkin?.tema ?? 'livre',
      subiu = extras.findLast(x => x.t === 'subiu'),
      l = extras.filter(x => x.t !== 'subiu');
    if (m.min < 1)
      return abre('fimfoco', 'Sessão encerrada', [
        h('p', {}, 'Foi rapidinho. Quando quiser, comece de novo.'),
        h('button', { className: 'principal', onclick: () => estudar() }, 'Estudar'),
      ]);
    const descanso = m.embalo >= 50 ? 10 : 5; // o descanso cabe na espera do embalo
    abre('fimfoco', m.cheio ? 'Sessão completa!' : 'Boa sessão!', [
      h(
        'div',
        { className: 'ganhos' },
        h('span', {}, h('b', {}, String(m.min)), 'minutos'),
        h('span', {}, h('b', {}, `+${m.xp + l.reduce((s, x) => s + x.xp, 0)}`), 'XP'),
        h('span', {}, h('b', {}, `+${m.graos + l.reduce((s, x) => s + x.graos, 0)}`), 'grãos'),
      ),
      subiu && h('p', { className: 'faixa' }, h('b', {}, `Nível ${subiu.n}!`), ` ${subiu.titulo}`),
      l.length > 0 &&
        h(
          'ul',
          { className: 'extras' },
          l.map(x => h('li', {}, ico('certo'), x.por)),
        ),
      m.junto && h('p', { className: 'dica' }, 'Teve bônus de mesa: vocês estudaram juntos.'),
      cartaoPe(),
      h(
        'label',
        { className: 'campo' },
        h('span', {}, 'O que você aprendeu? ', h('small', {}, 'vai para o mural e vale 10 XP')),
        t,
      ),
      h(
        'div',
        { className: 'botoes' },
        h(
          'button',
          {
            className: 'principal',
            onclick: () => {
              fecha();
              J.descansa(descanso);
            },
          },
          ico('xicara'),
          `Descansar ${descanso} min`,
        ),
        h(
          'button',
          {
            className: 'leve',
            onclick: () => {
              fecha();
              J.comeca({ min: 25, tema, obj: q.checkin?.obj ?? '' });
            },
          },
          'Mais 25 min',
        ),
      ),
      daPausa(),
      q.surp > 0 &&
        h(
          'button',
          { className: 'premio', onclick: () => J.manda('abre') },
          ico('presente'),
          q.surp > 1 ? `Abrir ${q.surp} surpresas` : 'Abrir a surpresa',
        ),
      h(
        'small',
        {},
        embalo(m.embalo)
          ? `Seu embalo de +${embalo(m.embalo)}% espera ${ESPERA_EMBALO} minutos pela próxima.`
          : `Volte em até ${ESPERA_EMBALO} minutos e o embalo continua de onde parou.`,
      ),
    ]);
    aoSair = () => {
      const v = t.value.trim();
      if (v.length >= 4) J.manda('diario', { m: v });
    }; // vale para qualquer botão, e também para o X
  }
  // ---------- anúncios ----------
  const cupomDe = (a: Letreiro) => {
    const estado = h('span', {}, 'copiar');
    return h(
      'button',
      {
        className: 'leve cupom',
        onclick: async () => {
          try {
            await navigator.clipboard.writeText(a.cupom ?? '');
            estado.textContent = 'copiado';
          } catch {}
        },
      },
      'Cupom ',
      h('b', {}, a.cupom),
      estado,
    );
  };
  const vaiPara = (a: Letreiro, lugar: LugarDeAnuncio) =>
    !eAnuncio(a)
      ? h('button', { className: 'principal', disabled: true }, a.site ? `Ir para ${a.site}` : 'Ir para o seu site')
      : h(
          'a',
          {
            className: 'principal',
            href: endereco(a, lugar),
            target: '_blank',
            rel: 'sponsored noopener',
            onclick: () => J.contaAnuncio(a.id, true),
          },
          `Ir para ${site(a)}`,
        );
  const aviso = (a: Letreiro): string =>
    a.previa
      ? 'Prévia. No anúncio publicado, o botão leva para o seu site.'
      : a.afiliado
        ? 'Publicidade com link de afiliado: o café pode ganhar comissão se você comprar. Seus dados do café não vão para o anunciante.'
        : 'Publicidade. O anunciante ajuda a manter o café gratuito. Seus dados do café não vão para o anunciante.';
  function anuncio({ lugar, anuncio: a }: Telao): void {
    if (!a || a === CONVITE) {
      if (a) J.contaAnuncio(CONVITE.id, true);
      return abre('anuncio', eDeDentro(lugar) ? 'Este pôster está livre' : 'Este telão está livre', [
        h(
          'p',
          {},
          eDeDentro(lugar)
            ? 'Sua empresa, sua comunidade ou seu projeto pode aparecer aqui dentro: neste pôster, na plaquinha do balcão, no quadro da biblioteca ou em uma mesa patrocinada.'
            : 'Sua empresa, sua comunidade ou seu projeto pode aparecer aqui, aceso no meio de Nova York, para quem estuda programação e IA.',
        ),
        h(
          'div',
          { className: 'botoes' },
          h('a', { className: 'principal', href: J.paginaAnuncie() }, 'Ver como fica a minha marca'),
          h('button', { className: 'leve', onclick: () => fecha() }, 'Voltar ao café'),
        ),
      ]);
    }
    const c = h('canvas', {
        className: 'arte',
        width: 640,
        height: 328,
        role: 'img',
        'aria-label': `${a.marca}: ${a.frase}`,
      }),
      pinta = (i: HTMLImageElement | null) => desenhaAnuncio(pincel(c), 640, 328, a, 9, i);
    pinta(null);
    if (a.logo) {
      const i = new Image();
      i.onload = () => pinta(i);
      i.src = a.logo;
    }
    abre('anuncio', a.marca, [
      c,
      h('p', {}, a.oferta || a.frase),
      a.cupom && cupomDe(a),
      h('div', { className: 'botoes' }, vaiPara(a, lugar)),
      h('small', {}, aviso(a)),
    ]);
  }
  // no fim da sessão, na hora do descanso; nunca durante o estudo
  function daPausa(): HTMLElement | null {
    const l = valendo('pausa'),
      a = l[Math.floor(Math.random() * l.length)];
    if (!a) return null;
    J.contaAnuncio(a.id);
    return h(
      'aside',
      { className: 'pausa', style: `--c:${a.cor}; --t:${clara(a.cor) ? '#1c100a' : '#fff'}` },
      h('small', {}, 'Publicidade'),
      h('b', {}, a.marca),
      h('p', {}, a.oferta || a.frase),
      h('div', {}, a.cupom && cupomDe(a), vaiPara(a, 'pausa')),
      a.afiliado && h('small', {}, 'Link de afiliado: o café pode ganhar comissão.'),
    );
  }
  // só quem é dono do café vê
  function audiencia(r: Audiencia): void {
    const soma = (k: 1 | 2) => r.dias.reduce((s, d) => s + d[k], 0),
      br = (d: string) => d.split('-').reverse().slice(0, 2).join('/'),
      teto = Math.max(1, ...r.dias.map(d => d[1])),
      horas = Math.round(soma(2) / 60),
      num = (v: number) => v.toLocaleString('pt-BR'),
      nomes: Record<string, string> = Object.fromEntries(
        [CONVITE, ...ANUNCIOS].map(a => [a.id, a === CONVITE ? 'Convite para anunciar' : a.marca]),
      ),
      pico = Math.max(...r.dias.map(d => d[1]));
    const texto = [
        `Café dos Devs, audiência desde ${br(r.desde)}`,
        `Pessoas neste mês: ${num(r.mes)}`,
        `Visitas em 30 dias: ${num(soma(1))} (uma por pessoa por dia)`,
        `Horas de estudo em 30 dias: ${num(horas)}`,
        ...r.anuncios.map(a => `${nomes[a.id] ?? a.id}: visto ${num(a.v)} vezes, ${num(a.c)} cliques`),
      ].join('\n'),
      b = h(
        'button',
        {
          className: 'leve',
          onclick: async () => {
            try {
              await navigator.clipboard.writeText(texto);
              b.textContent = 'Copiado';
            } catch {}
          },
        },
        'Copiar resumo',
      );
    abre(
      'audiencia',
      'Audiência do café',
      [
        h(
          'div',
          { className: 'ganhos' },
          h('span', {}, h('b', {}, num(r.mes)), 'pessoas no mês'),
          h('span', {}, h('b', {}, num(soma(1))), 'visitas em 30 dias'),
          h('span', {}, h('b', {}, num(horas)), 'horas de estudo'),
        ),
        h(
          'div',
          { className: 'colunas', role: 'img', 'aria-label': `Visitas por dia nos últimos 30 dias, no máximo ${pico}` },
          r.dias.map(([d, p]) =>
            h('i', {
              style: `height:${Math.max(3, (p / teto) * 100)}%`,
              className: p ? 'sim' : '',
              title: `${br(d)}: ${p} ${p === 1 ? 'pessoa' : 'pessoas'}`,
            }),
          ),
        ),
        h('div', { className: 'pes' }, h('span', {}, br(r.dias[0]?.[0] ?? '')), h('span', {}, 'hoje')),
        h('h3', {}, 'Anúncios em 30 dias'),
        r.anuncios.length
          ? h(
              'table',
              {},
              h(
                'thead',
                {},
                h(
                  'tr',
                  {},
                  ['Anúncio', 'Vistas', 'Cliques'].map(t => h('th', { scope: 'col' }, t)),
                ),
              ),
              h(
                'tbody',
                {},
                r.anuncios.map(a =>
                  h('tr', {}, h('td', {}, nomes[a.id] ?? a.id), h('td', {}, num(a.v)), h('td', {}, num(a.c))),
                ),
              ),
            )
          : h('p', {}, 'Ninguém viu um anúncio ainda.'),
        h(
          'div',
          { className: 'botoes' },
          b,
          h('a', { className: 'principal', href: J.paginaAnuncie(), target: '_blank' }, 'Página de anúncio'),
        ),
        h('small', {}, `Contando desde ${br(r.desde)}. São somas: nenhum nome fica guardado aqui.`),
      ],
      true,
    );
  }
  function colheita(m: Recados['colheita']): void {
    const v = peDe({ pe: { min: COLHEITA.min, n: m.n - 1 } });
    abre('colheita', 'Colheita feita!', [
      h('div', { className: 'revela' }, h('div', { className: 'colhido', html: v.svg })),
      h('p', {}, `Você colheu um ${v.var.nome}. `, graos(`+${COLHEITA.graos}`), ' e uma surpresa para abrir.'),
      h('p', {}, `Já tem semente nova no vaso: ${peDe({ pe: { min: 0, n: m.n } }).var.nome}.`),
      h(
        'div',
        { className: 'botoes' },
        h('button', { className: 'leve', onclick: () => fecha() }, 'Fechar'),
        J.perfil.surp > 0 &&
          h('button', { className: 'principal', onclick: () => J.manda('abre') }, 'Abrir a surpresa'),
      ),
    ]);
  }
  function perfil(): void {
    const q = J.perfil,
      copia = h(
        'button',
        {
          className: 'leve',
          onclick: async () => {
            try {
              await navigator.clipboard.writeText(J.chave());
              copia.textContent = 'Copiado';
            } catch {
              cod.hidden = false;
              cod.select();
            }
          },
        },
        'Copiar meu código',
      ),
      cod = h('input', { readOnly: true, value: J.chave(), hidden: true, 'aria-label': 'Meu código' });
    let certeza = false;
    const apaga = h(
      'button',
      {
        className: 'link',
        onclick: () => {
          if (!certeza) {
            certeza = true;
            apaga.textContent = 'Clique de novo para apagar tudo. Não tem volta.';
            return;
          }
          J.manda('apaga');
        },
      },
      'Apagar meus dados',
    );
    const frase = h('input', {
      id: 'frase',
      maxLength: 60,
      value: q.frase ?? '',
      placeholder: 'Ex.: aprendendo Rust, um erro por vez',
      autocomplete: 'off',
      onchange: () => J.manda('frase', { m: frase.value }),
      onkeydown: (e: KeyboardEvent) => {
        if (e.key === 'Enter') frase.blur();
      },
    });
    abre(
      'perfil',
      'Seu crachá',
      [
        cracha(meu()),
        h('button', { className: 'principal grandao', onclick: compartilhar }, ico('envia'), 'Compartilhar'),
        h(
          'small',
          {},
          `Faltam ${q.nivel.ate - q.xp} XP para o nível ${q.nivel.n + 1}. Uma falta por semana não quebra a sequência.`,
        ),
        h(
          'label',
          { className: 'campo', htmlFor: 'frase' },
          h('span', {}, 'Sua frase ', h('small', {}, 'aparece no crachá, para todo mundo')),
          frase,
        ),
        cartao(),
        h(
          'div',
          { className: 'botoes' },
          h('button', { className: 'leve', onclick: conquistas }, 'Conquistas e álbum'),
          h('button', { className: 'leve', onclick: visual }, 'Trocar personagem'),
          J.conta() ? h('button', { className: 'leve', onclick: J.troca }, 'Sair da conta') : copia,
        ),
        cod,
        J.dono && h('button', { className: 'leve', onclick: () => J.manda('audiencia') }, 'Audiência e anúncios'),
        h(
          'small',
          {},
          J.conta()
            ? 'Este perfil está ligado à sua conta do GitHub.'
            : J.solo
              ? 'Você está no modo solo: tudo fica salvo neste navegador.'
              : 'O código abre este perfil em outro computador. Guarde como uma senha.',
        ),
        apaga,
      ],
      true,
    );
  }
  const meu = (): Cracha => {
    const q = J.perfil;
    return {
      nome: q.nome,
      foto: J.conta()?.id,
      xp: q.xp,
      seq: q.seq,
      melhor: q.melhor,
      total: Math.floor(q.total),
      cal: q.calendario.map(d => (d.min >= 50 ? 3 : d.min >= 20 ? 2 : d.min ? 1 : 0) + (d.c ? 4 : 0)).join(''),
      conq: (q.conq ?? []).slice(-6),
      nc: q.conq?.length ?? 0,
      album: q.album?.length ?? 0,
      av: q.av.p,
      frase: q.frase ?? '',
      dia: q.dia,
      criado: q.criado,
    };
  };
  // a imagem é feita aqui no navegador; o link, quando há conta do GitHub, vem assinado pelo servidor
  async function compartilhar(): Promise<void> {
    const d = meu(),
      pre = h('div', { className: 'previa' }, h('p', {}, 'Preparando a imagem…')),
      bts = h('div', { className: 'botoes' });
    abre(
      'compartilhar',
      'Compartilhar seu crachá',
      [
        pre,
        bts,
        h(
          'small',
          {},
          d.foto
            ? 'Quem abrir o link vê o que está no crachá: seu usuário e sua foto do GitHub, a frase, o nível, os dias e o tempo de estudo. Seus objetivos, conversas e bilhetes não vão junto.'
            : 'A imagem mostra o que está no crachá. O link próprio existe para quem entra com o GitHub.',
        ),
        h('button', { className: 'link', onclick: perfil }, 'Voltar ao crachá'),
      ],
      true,
    );
    const casa = (J.servidor || location.href).replace(/[?#].*/, '').replace(/\/$/, ''),
      [c, img] = await Promise.all([
        d.foto
          ? new Promise<string | null>(r => {
              J.aoLink = r;
              J.manda('compartilha');
              setTimeout(() => r(null), 6000);
            })
          : null,
        imagem(d, casa.replace(/^https?:\/\//, '')),
      ]);
    if (aberto !== 'compartilhar') return;
    if (!img) {
      recheia(pre, h('p', {}, 'Este navegador não conseguiu montar a imagem.'));
      return;
    }
    const link = c ? `${casa}/perfil/${c}` : casa + '/',
      texto = `${resumo(d)} Vem estudar também:`,
      arq = new File([img], 'cracha-cafe-dos-devs.jpg', { type: 'image/jpeg' }),
      url = URL.createObjectURL(img),
      fora = (t: string, u: string) => h('a', { className: 'leve', href: u, target: '_blank', rel: 'noopener' }, t);
    const b = h(
        'button',
        {
          className: 'leve',
          onclick: async () => {
            try {
              await navigator.clipboard.writeText(link);
              b.textContent = 'Link copiado';
            } catch {
              campo.hidden = false;
              campo.select();
            }
          },
        },
        'Copiar link',
      ),
      campo = h('input', { readOnly: true, value: link, hidden: true, 'aria-label': 'Link do seu crachá' });
    pre.replaceChildren(h('img', { src: url, alt: 'Imagem do seu crachá', width: 1200, height: 630 }));
    aoSair = () => setTimeout(() => URL.revokeObjectURL(url), 1000);
    recheia(bts, [
      navigator.canShare?.({ files: [arq] }) &&
        h(
          'button',
          {
            className: 'principal',
            onclick: () =>
              navigator.share({ files: [arq], title: 'Café dos Devs', text: `${texto} ${link}` }).catch(() => {}),
          },
          ico('envia'),
          'Enviar',
        ),
      b,
      h('a', { className: 'leve', href: url, download: arq.name }, 'Baixar imagem'),
      fora('LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?' + new URLSearchParams({ url: link })),
      fora('WhatsApp', 'https://wa.me/?' + new URLSearchParams({ text: `${texto} ${link}` })),
      campo,
    ]);
  }
  // o crachá de outra pessoa
  function deOutro({ d, acena }: Aberturas['cracha'][0]): void {
    abre(
      'cracha',
      'Crachá',
      [
        cracha(d),
        h(
          'div',
          { className: 'botoes' },
          h(
            'button',
            {
              className: 'principal',
              onclick: () => {
                fecha();
                acena();
              },
            },
            ico('mao'),
            'Acenar',
          ),
          d.foto &&
            h(
              'a',
              { className: 'leve', href: `https://github.com/${d.nome}`, target: '_blank', rel: 'noopener' },
              ico('github'),
              'Ver no GitHub',
            ),
        ),
      ],
      true,
    );
  }
  function visual(): void {
    const av = { ...J.perfil.av },
      c = criador(av, () => J.previa(av));
    abre('visual', 'Trocar personagem', [
      c.cx,
      h(
        'div',
        { className: 'botoes' },
        h('button', { className: 'leve', onclick: () => c.sorteia() }, 'Sortear'),
        h(
          'button',
          {
            className: 'principal',
            onclick: () => {
              J.manda('avatar', { av });
              J.previa(null, true);
              fecha();
            },
          },
          'Salvar',
        ),
      ),
    ]);
  }
  function ajuda(): void {
    const t = J.toque;
    abre('ajuda', 'Como funciona', [
      h(
        'button',
        {
          className: 'principal',
          onclick: () => {
            fecha();
            J.passeia();
          },
        },
        'Fazer o tour do café',
      ),
      h(
        'ol',
        { className: 'ajuda' },
        [
          ['Toque em Estudar', 'Diga o assunto e o tempo. Você senta e o relógio começa.'],
          [
            'Estude do seu jeito',
            'Nas trilhas daqui, no seu editor ou em um livro. O relógio conta mesmo com a aba escondida.',
          ],
          [
            'Emende e descanse',
            `Seguir estudando faz cada minuto valer mais. O embalo aguenta ${ESPERA_EMBALO} minutos de descanso.`,
          ],
          ['Colha e gaste', 'O estudo faz seu pé de café crescer e rende grãos para bebidas, enfeites e placas.'],
        ].map(([a, b]) => h('li', {}, h('b', {}, a), h('span', {}, b))),
      ),
      h('h3', {}, 'Controles'),
      h(
        'dl',
        {},
        (t
          ? [
              ['Andar', 'toque no chão'],
              ['Usar', 'toque no lugar ou na cadeira'],
              ['Mover a tela', 'arraste com um dedo'],
              ['Zoom', 'dois dedos'],
              ['Ver a cidade', 'botão com o carro'],
              ['Biblioteca', 'suba pela escada no canto'],
            ]
          : [
              ['Andar', 'clique no chão ou W A S D'],
              ['Usar o que está perto', 'E ou clique'],
              ['Conversar', 'Enter'],
              ['Gestos', '1 a 4'],
              ['Mover a tela', 'segure e arraste'],
              ['Zoom', 'rodinha do mouse, + e −'],
              ['Voltar para você', 'C'],
              ['Ver a cidade', 'V'],
              ['Biblioteca', 'suba pela escada no canto'],
              ['Fechar painel', 'Esc'],
            ]
        ).map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]),
      ),
      h(
        'small',
        {},
        'Projeto de código aberto. ',
        h(
          'a',
          { href: 'https://github.com/webert-abreu/cafe-dos-devs', target: '_blank', rel: 'noopener' },
          'Veja no GitHub',
        ),
        '. ',
        h('a', { href: J.paginaAnuncie() }, 'Anuncie no café'),
        '.',
      ),
    ]);
  }

  const T: { [K in keyof Aberturas]: (...x: Aberturas[K]) => void } = {
    checkin: () => estudar(),
    hoje,
    cardapio,
    trilhas: () => (aba === 'desafio' ? desafio() : trilhas()),
    desafio,
    mural,
    ranking,
    vitrola,
    loja,
    roda: rodaPainel,
    conquistas,
    estudar: q => estudar(q),
    perfil,
    cracha: deOutro,
    ajuda,
    anuncio,
    audiencia,
  };
  return {
    abre: (id, ...x) => T[id](...x),
    fecha,
    fimfoco,
    premio,
    colheita,
    get aberto() {
      return aberto;
    },
    atualiza() {
      if (corpo.contains(document.activeElement) && document.activeElement?.id === 'frase') return;
      const vivos: PainelSimples[] = ['hoje', 'cardapio', 'mural', 'ranking', 'loja', 'perfil', 'conquistas'];
      for (const k of vivos) troca(k, T[k]);
    },
  };
}
