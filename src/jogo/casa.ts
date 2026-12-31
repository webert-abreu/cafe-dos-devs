// A sala: quem está, onde está, quanto estudou e o que ganhou.
// Não sabe nada de rede. No servidor ela conversa por WebSocket; no modo solo, roda dentro do navegador.
import { ASSENTOS, ENTRADA, RODA, SALAS, TRAJETO, tapeteEm } from './planta.js';
import {
  BAUS,
  CARDAPIO,
  COLHEITA,
  CONQUISTAS,
  ESPERA_EMBALO,
  MAX_SURPRESAS,
  PRIMEIRA_SURPRESA,
  PROXIMA_SURPRESA,
  GRAO_MINUTO,
  LOJA,
  META_CASA,
  METAS,
  MIN_BONUS,
  PREMIO_MISSAO,
  SELOS,
  XP_MINUTO,
  arrumaAvatar,
  embaloEntre,
  missoesDe,
  nivel,
  numeroDoDia,
  sorteiaPremio,
} from './regras.js';
import { LICOES, PERGUNTAS, type Pergunta } from './licoes.js';
import { desafioDe } from './desafios.js';
import { paraLista } from './cracha.js';
import { CONVITE, valendo } from './letreiros.js';
import { criaNumeros, type Cofre, type Numeros } from './numeros.js';
import { lePedido, type NomeDePedido, type Pedido, type Pedidos } from './pedidos.js';
import type {
  Bonus,
  Campo,
  Contagem,
  Cracha,
  Dia,
  DiaDeEstudo,
  FaseDaRoda,
  Fala,
  LinhaDoPlacar,
  Nota,
  Par,
  Perfil,
  PerfilVisto,
  PessoaVista,
  Pontuacao,
  Recado,
  RodaVista,
  Tema,
} from './tipos.js';

// ---------- o que fica guardado ----------
interface NotaGuardada extends Omit<Nota, 'palmas'> {
  pid: string;
  palmas: string[];
}
export interface Dados {
  pessoas: Record<string, Perfil>;
  mural: NotaGuardada[];
  casa: { dia: Dia | ''; min: number; ok: boolean };
  numeros: Numeros;
}
/** Campos que entraram no jogo depois: perfis antigos podem não ter. */
type Novos = 'cont' | 'album' | 'provou' | 'conq' | 'surp' | 'baus' | 'pe';
type PerfilAntigo = Omit<Perfil, Novos> & Partial<Pick<Perfil, Novos>>;

// ---------- freios: quantas vezes por segundo, e quantas de uma vez ----------
const VEL = {
  geral: [40, 90],
  chat: [0.8, 5],
  emote: [0.7, 3],
  pedir: [0.3, 3],
  licao: [0.3, 4],
  diario: [0.05, 2],
  roda: [0.1, 2],
  compra: [1, 4],
  avatar: [0.3, 3],
  aplaude: [1, 6],
  foco: [0.5, 5],
  escada: [0.5, 4],
  abre: [1, 4],
  checkin: [0.5, 3],
  copia: [0.2, 2],
  anuncio: [0.5, 8],
  ver: [1, 6],
  frase: [0.3, 4],
  desafio: [0.3, 3],
} satisfies Record<string, Par>;
type Freio = keyof typeof VEL;

// ---------- quem está na sala ----------
interface Sessao {
  tema: Tema;
  meta: number;
  ini: number;
  /** até quando os minutos já foram contados */
  visto: number;
  fim: number;
  base: number;
  pausa: number;
  min: number;
  xp: number;
  graos: number;
  ganhoXp: number;
  ganhoGraos: number;
  junto: boolean;
  alarme?: Relogio;
}
type Relogio = ReturnType<typeof setTimeout>;
/** A ponta de uma conexão, antes ou depois de a pessoa entrar. id 0: ainda não entrou. */
export interface Ligacao {
  id: number;
  manda(r: Recado): void;
  fecha?(codigo?: number): void;
  vel?: Partial<Record<Freio, { f: number; t: number }>>;
}
interface Estado {
  pid: string;
  p: Perfil;
  nome: string;
  an: number;
  x: number;
  z: number;
  r: number;
  a: number;
  s: number;
  /** minutos até a próxima surpresa */
  falta: number;
  embalo: { min: number; ate: number } | null;
  foco: Sessao | null;
  xic: string | null;
  bonus: Bonus | null;
  dono: boolean;
  viu: Map<string, number>;
  mexeu: boolean;
  ultimaSessao: { min: number; tema: Tema; contou: boolean } | null;
  copiando: Relogio | null;
  copiou: number;
  contou: number;
}
export type Pessoa = Ligacao & Estado;
interface Roda {
  fase: FaseDaRoda;
  ini: number;
  ate: number;
  por: string;
  i: number;
  pontos: Map<number, Pontuacao>;
  q: (Pergunta & { o: string[] })[];
}
export interface Lacre {
  fecha(pid: string, p: Perfil): string;
  abre(pid: string, copia: string | undefined): Perfil | null;
  cartao(lista: unknown[]): string;
}
export interface Opcoes {
  dados: Partial<Dados>;
  gravar?: () => void;
  identifica: (chave: string) => [id: string, chave: string, nova: boolean];
  login?: ((passe: string | undefined) => [id: string, nome: string] | null) | null;
  lacre?: Lacre | null;
  cofre?: Cofre | null;
  dono?: string;
  max?: number;
  fuso?: string;
  velocidade?: number;
}

const num = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, Math.round(v * 1000) / 1000));
const solta = (t: unknown): void => (t as { unref?: () => void }).unref?.(); // no servidor, um relógio não segura o programa aberto
const somaDias = (dia: Dia, n: number): Dia =>
  new Date(Date.parse(dia + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const segundaDe = (dia: Dia): Dia => {
  const d = new Date(dia + 'T12:00:00Z').getUTCDay();
  return somaDias(dia, -((d + 6) % 7));
};
const entre = (a: number, b: number): number => a + Math.random() * (b - a);
function sorteia<T>(l: T[]): T[] {
  for (let i = l.length - 1; i > 0; i--) {
    const k = Math.floor(Math.random() * (i + 1));
    [l[i], l[k]] = [l[k]!, l[i]!];
  }
  return l;
}

/**
 * dados: { pessoas: {}, mural: [] }   gravar(): avisa que algo mudou
 * identifica(chave) devolve [idSecreto, chave]; no servidor o id é um hash, para o arquivo não guardar a chave.
 * login(passe), opcional: com ela só entra quem fez login; devolve [idSecreto, nome], ou null se o passe não vale.
 * lacre, opcional: fecha(id, perfil) assina uma cópia do progresso para a pessoa guardar; abre(id, cópia) confere e devolve.
 * cofre, opcional: fecha(texto) e abre(texto) guardam a audiência do café com quem está nele. Sem ele nada é contado.
 * dono: o id secreto de quem pode ver a audiência. É o número da conta, e não o nome: um nome abandonado no GitHub pode ser pego por outra pessoa.
 */
export function criaCasa({
  dados: guardados,
  gravar = () => {},
  identifica,
  login = null,
  lacre = null,
  cofre = null,
  dono = '',
  max = 40,
  fuso = 'America/Sao_Paulo',
  velocidade = 1,
}: Opcoes) {
  guardados.pessoas ??= {};
  guardados.mural ??= [];
  guardados.casa ??= { dia: '', min: 0, ok: false };
  guardados.numeros ??= {};
  const dados = guardados as Dados;
  // quem só passou uma vez, sem estudar nada, sai do arquivo depois de 60 dias
  const corte = somaDias(new Date().toISOString().slice(0, 10), -60);
  for (const [id, p] of Object.entries(dados.pessoas))
    if (!p.total && p.xp < 60 && (p.visto || '') < corte) delete dados.pessoas[id];
    else completa(p);
  const gente = new Map<number, Pessoa>(),
    conversa: Fala[] = [];
  let proximo = 1,
    roda: Roda | null = null,
    relogios: Relogio[] = [];
  const formato = new Intl.DateTimeFormat('sv-SE', { timeZone: fuso });
  const hoje = (): Dia => formato.format(new Date());
  const audiencia = cofre && criaNumeros(dados.numeros, hoje, cofre);
  const todos = (o: Recado): void => {
    for (const j of gente.values()) j.manda(o);
  };
  const depois = (f: () => void, ms: number): void => {
    const t = setTimeout(f, ms / velocidade);
    solta(t);
    relogios.push(t);
    if (relogios.length > 200) relogios = relogios.slice(-60);
  };

  // ---------- perfil ----------
  const diaDe = (p: Pick<Perfil, 'dias'>, dia: Dia = hoje()): DiaDeEstudo =>
    (p.dias[dia] ??= { min: 0, lic: 0, rod: 0, des: 0, dia: 0, caf: 0, fal: 0, feitas: [] });
  const novoPerfil = (): PerfilAntigo => ({
    nome: '',
    av: { p: 0 },
    xp: 0,
    graos: 0,
    dias: {},
    licoes: {},
    itens: [],
    usa: {},
    seq: 0,
    melhor: 0,
    ultimo: '',
    folga: '',
    selos: 0,
    total: 0,
    criado: hoje(),
  });
  // o que entrou no jogo depois: perfis antigos ganham os campos e o que dá para contar do histórico
  function completa(p: PerfilAntigo): Perfil {
    if (!p.cont) {
      const t = (k: Campo): number => Object.values(p.dias).reduce((s, d) => s + (d[k] || 0), 0);
      p.cont = { des: t('des'), rod: t('rod'), dia: t('dia'), subiu: 0, embalo: 0, junto: 0 };
    }
    p.cont = { ...{ des: 0, rod: 0, dia: 0, subiu: 0, embalo: 0, junto: 0 }, ...p.cont };
    p.album ??= [];
    p.provou ??= [];
    p.conq ??= [];
    p.surp ??= 0;
    p.baus ??= { ini: '', n: 0 };
    p.pe ??= { min: 0, n: 0 };
    return p as Perfil;
  }
  const daSemana = (p: Perfil): number => {
    const ini = segundaDe(hoje());
    return Object.entries(p.dias).reduce((s, [d, v]) => (d >= ini ? s + v.min : s), 0);
  };
  function placar(): LinhaDoPlacar[] {
    return Object.entries(dados.pessoas)
      .map(([id, p]) => ({
        nome: p.nome,
        foto: fotoDe(id),
        av: p.av.p,
        n: nivel(p.xp).n,
        min: Math.floor(daSemana(p)),
      }))
      .filter(p => p.min > 0)
      .sort((a, b) => b.min - a.min)
      .slice(0, 8);
  }
  const casaHoje = (): Dados['casa'] => {
    const d = hoje();
    if (dados.casa.dia !== d) dados.casa = { dia: d, min: 0, ok: false };
    return dados.casa;
  };
  const resumoCasa = () => ({ min: Math.floor(casaHoje().min), meta: META_CASA, ok: casaHoje().ok });
  function perfilPara(p: Perfil): PerfilVisto {
    const h = hoje(),
      d = diaDe(p, h),
      viva =
        p.ultimo === h || p.ultimo === somaDias(h, -1) || (p.ultimo === somaDias(h, -2) && p.folga !== segundaDe(h));
    const { dias, ...resto } = p;
    return {
      ...resto,
      nivel: nivel(p.xp),
      seq: viva ? p.seq : 0,
      hoje: { ...d, min: Math.floor(d.min) },
      dia: h,
      semana: Math.floor(daSemana(p)),
      baus: p.baus.ini === segundaDe(h) ? p.baus.n : 0,
      checkin: d.checkin ?? null,
      missoes: missoesDe(h).map(m => ({
        id: m.id,
        nome: m.nome,
        n: m.n,
        tem: Math.min(m.n, Math.floor(d[m.campo] || 0)),
        feita: d.feitas.includes(m.id),
      })),
      calendario: Array.from({ length: 28 }, (_, i) => {
        const q = somaDias(h, i - 27),
          v = dias[q];
        return { d: q, c: !!v?.checkin, min: Math.floor(v?.min || 0) };
      }),
    };
  }
  const mandaPerfil = (j: Pessoa): void => {
    premia(j);
    j.manda({ t: 'perfil', p: perfilPara(j.p) });
    copia(j);
  };
  // a cópia segue na hora quando importa e, no resto do tempo, no máximo a cada 15 segundos
  function copia(j: Pessoa, ja = false): void {
    if (!lacre || (j.copiando && !ja)) return;
    if (j.copiando) clearTimeout(j.copiando);
    j.copiando = null;
    const vai = (): void => {
      j.copiando = null;
      if (!gente.has(j.id)) return;
      j.copiou = Date.now();
      const n = ja || Date.now() - j.contou >= 300000;
      if (n) j.contou = Date.now();
      j.manda({ t: 'copia', c: lacre.fecha(j.pid, j.p), n: n ? audiencia?.copia() : undefined });
    };
    if (ja) return vai();
    j.copiando = setTimeout(vai, Math.max(1000, 15000 - (Date.now() - j.copiou)) / velocidade);
    solta(j.copiando);
  }
  // o que os outros enxergam
  const fotoDe = (pid: string): number | undefined => Number(/^gh(\d{1,15})$/.exec(pid)?.[1]) || undefined; // o número da conta do GitHub, que é público
  const crachaDe = (j: Pessoa): Cracha => {
    const p = perfilPara(j.p);
    return {
      nome: j.nome,
      foto: fotoDe(j.pid),
      xp: p.xp,
      seq: p.seq,
      melhor: p.melhor,
      total: Math.floor(p.total),
      cal: p.calendario.map(d => (d.min >= 50 ? 3 : d.min >= 20 ? 2 : d.min ? 1 : 0) + (d.c ? 4 : 0)).join(''),
      conq: p.conq.slice(-6),
      nc: p.conq.length,
      album: p.album.length,
      av: p.av.p,
      frase: p.frase ?? '',
      dia: p.dia,
      criado: p.criado,
    };
  };
  const publico = (j: Pessoa): PessoaVista => ({
    id: j.id,
    nome: j.nome,
    foto: fotoDe(j.pid),
    av: j.p.av,
    usa: j.p.usa,
    n: nivel(j.p.xp).n,
    an: j.an,
    x: j.x,
    z: j.z,
    r: j.r,
    a: j.a,
    s: j.s,
    foco: j.foco
      ? { ini: j.foco.ini, fim: j.foco.fim, tema: j.foco.tema, base: j.foco.base, pausa: j.foco.pausa }
      : null,
    xic: j.xic,
  });

  function ganha(j: Pessoa, { xp = 0, graos = 0, por = '' }: { xp?: number; graos?: number; por?: string }): void {
    const antes = nivel(j.p.xp).n;
    j.p.xp += xp;
    j.p.graos += graos;
    if (por) j.manda({ t: 'ganhou', xp, graos, por });
    const n = nivel(j.p.xp);
    if (n.n > antes) {
      j.manda({ t: 'subiu', n: n.n, titulo: n.titulo });
      todos({ t: 'festa', id: j.id, n: n.n });
    }
    gravar();
  }
  const surpresa = (j: Pessoa, n = 1): void => {
    const a = j.p.surp;
    j.p.surp = Math.min(MAX_SURPRESAS, a + n);
    if (j.p.surp > a) j.manda({ t: 'surpresa', n: j.p.surp });
  };
  function premia(j: Pessoa): void {
    // conquistas e baús da semana
    const p = j.p,
      ini = segundaDe(hoje());
    if (p.baus.ini !== ini) p.baus = { ini, n: 0 };
    for (let bau = BAUS[p.baus.n]; bau && daSemana(p) >= bau[0]; bau = BAUS[p.baus.n]) {
      const [min, graos] = bau;
      p.baus.n++;
      ganha(j, { graos, por: `Baú da semana: ${min} minutos` });
      surpresa(j);
    }
    for (const c of CONQUISTAS)
      if (!p.conq.includes(c.id) && c.tem(p) >= c.n) {
        p.conq.push(c.id);
        ganha(j, { xp: 15, graos: c.graos, por: `Conquista: ${c.nome}` });
        j.manda({ t: 'conquista', id: c.id });
      }
  }
  function confere(j: Pessoa): void {
    // missões completas viram prêmio na hora
    const d = diaDe(j.p);
    for (const m of missoesDe(hoje()))
      if (!d.feitas.includes(m.id) && (d[m.campo] || 0) >= m.n) {
        d.feitas.push(m.id);
        ganha(j, { xp: 20, graos: PREMIO_MISSAO, por: `Missão: ${m.nome}` });
        if (d.feitas.length === 3) {
          ganha(j, { xp: 30, graos: 20, por: 'As 3 missões do dia!' });
          surpresa(j);
        }
      }
    mandaPerfil(j);
    gravar();
  }
  const conta = (j: Pessoa, campo: Campo): void => {
    diaDe(j.p)[campo]++;
    if (campo in j.p.cont) j.p.cont[campo as Campo & Contagem]++;
    confere(j);
  };

  // ---------- estudo ----------
  // Cada minuto sentado e com o foco ligado vale ponto. Estudar com alguém na mesma mesa rende 20% a mais.
  function credita(j: Pessoa, agora: number = Date.now()): void {
    const f = j.foco;
    if (!f || f.pausa) return;
    const ate = Math.min(agora, f.fim),
      min = ((ate - f.visto) * velocidade) / 60000;
    if (min <= 0) return;
    f.visto = ate;
    const mesa = ASSENTOS[j.s]?.mesa,
      junto = [...gente.values()].some(o => o !== j && o.foco && !o.foco.pausa && ASSENTOS[o.s]?.mesa === mesa);
    const doce = Math.min(min, j.bonus?.min ?? 0);
    const k =
      1 +
      embaloEntre(f.base + f.min, f.base + f.min + min) / 100 +
      (junto ? 0.2 : 0) +
      (j.bonus && doce > 0 ? ((j.bonus.pct / 100) * doce) / min : 0);
    if (j.bonus) {
      j.bonus.min -= min;
      if (j.bonus.min <= 0) j.bonus = null;
    }
    f.min += min;
    f.junto ||= junto;
    f.xp += min * XP_MINUTO * k;
    f.graos += min * GRAO_MINUTO * k;
    j.p.total += min;
    audiencia?.estudou(min);
    j.p.pe.min += min;
    diaDe(j.p).min += min;
    const n = j.p.cont;
    if (junto) n.junto += min;
    n.embalo = Math.max(n.embalo, Math.round((f.base + f.min) * 100) / 100);
    j.falta -= min;
    let novas = 0;
    while (j.falta <= 0) {
      novas++;
      j.falta += entre(...PROXIMA_SURPRESA);
    }
    if (novas) surpresa(j, novas);
    const c = casaHoje();
    c.min += min;
    if (!c.ok && c.min >= META_CASA) {
      c.ok = true;
      todos({ t: 'metacasa' });
      for (const o of gente.values())
        if (diaDe(o.p).min >= 5) {
          ganha(o, { graos: 25, por: 'Meta da casa batida!' });
          if (o !== j) mandaPerfil(o);
        }
    }
    const xp = Math.floor(f.xp),
      graos = Math.floor(f.graos);
    if (xp || graos) {
      f.xp -= xp;
      f.graos -= graos;
      f.ganhoXp += xp;
      f.ganhoGraos += graos;
      ganha(j, { xp, graos });
    }
    confere(j);
  }
  function alarme(j: Pessoa, f: Sessao, motivo: string, ms: number): void {
    clearTimeout(f.alarme);
    f.alarme = setTimeout(() => encerra(j, motivo), ms);
    solta(f.alarme);
  }
  function encerra(j: Pessoa, motivo: string): void {
    const f = j.foco;
    if (!f) return;
    credita(j);
    j.foco = null;
    clearTimeout(f.alarme);
    const cheio = f.min >= f.meta - 0.02,
      extra = cheio ? Math.round(f.meta / 5) : 0;
    if (extra) ganha(j, { xp: extra, graos: extra });
    if (f.min >= 1)
      j.embalo = {
        min: Math.round((f.base + f.min) * 100) / 100,
        ate: Date.now() + (ESPERA_EMBALO * 60000) / velocidade,
      };
    j.ultimaSessao = { min: Math.round(f.min), tema: f.tema, contou: false };
    j.manda({
      t: 'fimfoco',
      min: Math.floor(f.min + 0.02),
      meta: f.meta,
      cheio,
      xp: f.ganhoXp + extra,
      graos: f.ganhoGraos + extra,
      junto: f.junto,
      embalo: Math.round((f.base + f.min) * 100) / 100,
      motivo,
    });
    todos({ t: 'foco', id: j.id, foco: null });
    todos({ t: 'casa', casa: resumoCasa(), placar: placar() });
    mandaPerfil(j);
    copia(j, true);
  }

  // ---------- Roda de Perguntas ----------
  const podioDe = (r: Roda): Pontuacao[] => [...r.pontos.values()].filter(p => p.pts).sort((a, b) => b.pts - a.pts);
  function estadoRoda(): RodaVista | null {
    if (!roda) return null;
    const q = roda.q[roda.i],
      fim = roda.fase === 'resposta';
    return {
      fase: roda.fase,
      i: roda.i,
      n: roda.q.length,
      ate: roda.ate,
      ini: roda.ini,
      por: roda.por,
      p: q ? { p: q.p, o: q.o } : null,
      certa: q && fim ? q.o.indexOf(q.c) : -1,
      x: q && fim ? q.x : '',
      pontos: [...roda.pontos.values()].sort((a, b) => b.pts - a.pts).slice(0, 6),
    };
  }
  function fase(r: Roda, nome: FaseDaRoda, ms: number, segue: () => void): void {
    r.fase = nome;
    r.ini = Date.now();
    r.ate = r.ini + ms / velocidade;
    todos({ t: 'roda', r: estadoRoda() });
    depois(segue, ms);
  }
  function comecaRoda(j: Pessoa, tema: Pedidos['roda']['tema']): void {
    if (roda) return;
    const r: Roda = {
      fase: 'chamada',
      ini: 0,
      ate: 0,
      por: j.nome,
      i: -1,
      pontos: new Map(),
      q: sorteia(PERGUNTAS.filter(q => tema === 'tudo' || q.tema === tema))
        .slice(0, 5)
        .map(q => ({ ...q, o: sorteia([q.c, ...q.e]) })),
    };
    roda = r;
    fase(r, 'chamada', 10000, () => pergunta(r));
  }
  function pergunta(r: Roda): void {
    r.i++;
    fase(r, 'pergunta', 15000, () => responde(r));
  }
  function responde(r: Roda): void {
    const q = r.q[r.i];
    if (!q) return podio(r);
    const certa = q.o.indexOf(q.c),
      votos: Par[] = [];
    for (const j of gente.values()) {
      const t = j.s >= 0 ? -1 : tapeteEm(j.x, j.z, j.an);
      if (t < 0) continue;
      votos.push([j.id, t]);
      const pt = r.pontos.get(j.id) ?? { id: j.id, nome: j.nome, pts: 0, seg: 0 };
      r.pontos.set(j.id, pt);
      if (t === certa) {
        pt.seg++;
        pt.pts += 100 + (pt.seg - 1) * 25;
        const d = diaDe(j.p);
        d.rod++;
        j.p.cont.rod++;
        const paga = d.rod <= 30;
        ganha(j, { xp: paga ? 8 : 0, graos: paga ? 3 : 0 });
        confere(j);
      } else pt.seg = 0;
    }
    fase(r, 'resposta', 6500, () => (r.i + 1 < r.q.length ? pergunta(r) : podio(r)));
    todos({ t: 'votos', certa, v: votos });
  }
  function podio(r: Roda): void {
    const [primeiro, segundo] = podioDe(r),
      j = primeiro && segundo && gente.get(primeiro.id);
    if (j) ganha(j, { xp: 15, graos: 10, por: 'Venceu a Roda de Perguntas!' });
    fase(r, 'podio', 8000, () => {
      roda = null;
      todos({ t: 'roda', r: null });
    });
  }

  // ---------- entrada, saída e mensagens ----------
  function pode(j: Ligacao, tipo: Freio): boolean {
    const [porSeg, cap] = VEL[tipo],
      t = Date.now(),
      v = ((j.vel ??= {})[tipo] ??= { f: cap, t });
    v.f = Math.min(cap, v.f + ((t - v.t) / 1000) * porSeg);
    v.t = t;
    if (v.f < 1) return false;
    v.f--;
    return true;
  }
  const aviso = (m: string): void => todos({ t: 'chat', aviso: true, m });
  const notas = (): Nota[] =>
    dados.mural
      .slice(-30)
      .map(n => ({ id: n.id, nome: n.nome, m: n.m, min: n.min, tema: n.tema, dia: n.dia, palmas: n.palmas.length }));

  function chega(j: Ligacao, m: Pedidos['oi']): void {
    const quem = login?.(m.passe) ?? null;
    if (login && !quem) return j.manda({ t: 'erro', m: 'Entre com a sua conta do GitHub.', login: true });
    const nome = quem ? quem[1] : m.nome;
    if (nome.length < 2 && !quem) return j.manda({ t: 'erro', m: 'Escolha um nome com pelo menos 2 letras.' });
    if (gente.size >= max) return j.manda({ t: 'erro', m: 'A cafeteria está lotada. Tente daqui a pouco.' });
    const [id, chave, nova] = quem ? [quem[0], '', false] : identifica(m.chave);
    let p = dados.pessoas[id];
    const guardada = lacre?.abre(id, m.copia);
    if (guardada && (guardada.v || 0) > (p?.v ?? (p ? Infinity : 0))) p = dados.pessoas[id] = completa(guardada);
    if (!p && m.codigo && !quem)
      return j.manda({ t: 'erro', m: 'Não achei esse código. Confira se copiou inteiro.', codigo: true });
    const antigo = [...gente.values()].find(o => o.pid === id);
    if (antigo) {
      antigo.manda({ t: 'erro', m: 'Você entrou em outra janela.' });
      sai(antigo);
      antigo.fecha?.();
    }
    p ??= dados.pessoas[id] = completa(novoPerfil());
    let n = nome,
      k = 2;
    while (
      !quem &&
      Object.entries(dados.pessoas).some(([i, o]) => i !== id && o.nome.toLowerCase() === n.toLowerCase())
    )
      n = `${nome.slice(0, 13)} ${k++}`;
    p.nome = n;
    p.av = arrumaAvatar(m.av);
    audiencia?.junta(m.numeros);
    audiencia?.chegou(p.visto);
    p.visto = hoje();
    for (const d of Object.keys(p.dias).sort().slice(0, -120)) delete p.dias[d];
    const novo: Omit<Pessoa, keyof Ligacao> = {
      pid: id,
      p,
      nome: n,
      an: 0,
      falta: entre(...PRIMEIRA_SURPRESA),
      embalo: null,
      x: ENTRADA.x + Math.random() * 0.8 - 0.4,
      z: ENTRADA.z,
      r: ENTRADA.r,
      a: 0,
      s: -1,
      foco: null,
      xic: null,
      bonus: null,
      dono: !!quem && !!dono && id === dono,
      viu: new Map(),
      mexeu: false,
      ultimaSessao: null,
      copiando: null,
      copiou: 0,
      contou: 0,
    };
    entra(Object.assign(j, novo, { id: proximo++ }), nova || chave ? chave : undefined);
  }
  function entra(j: Pessoa, chave: string | undefined): void {
    j.manda({
      t: 'bemvindo',
      id: j.id,
      chave,
      agora: Date.now(),
      eu: publico(j),
      gente: [...gente.values()].map(publico),
      conversa,
      perfil: perfilPara(j.p),
      casa: resumoCasa(),
      placar: placar(),
      mural: notas(),
      roda: estadoRoda(),
      dono: j.dono || undefined,
    });
    todos({ t: 'entrou', p: publico(j) });
    gente.set(j.id, j);
    aviso(`${j.nome} entrou na cafeteria`);
    copia(j, true);
    gravar();
  }
  function sai(l: Ligacao): void {
    const j = gente.get(l.id);
    if (!j || j !== l) return;
    encerra(j, 'saiu');
    if (j.copiando) clearTimeout(j.copiando);
    gente.delete(j.id);
    todos({ t: 'saiu', id: j.id });
    aviso(`${j.nome} foi embora`);
  }

  const ACOES: { [K in Exclude<NomeDePedido, 'oi'>]: (j: Pessoa, m: Pedidos[K]) => void } = {
    vivo() {},
    p(j, m) {
      if (j.s >= 0) return;
      const S = SALAS[j.an];
      if (!S) return;
      j.x = num(m.x, S.x0, S.x1);
      j.z = num(m.z, S.z0, S.z1);
      j.r = num(m.r, -10, 10);
      j.a = m.a ? 1 : 0;
      j.mexeu = true;
    },
    escada(j) {
      if (j.s >= 0 || !pode(j, 'escada')) return;
      const chega = TRAJETO[j.an]?.chega[0];
      if (!chega) return;
      [j.x, j.z] = chega;
      j.an = 1 - j.an;
      todos({ t: 'andar', id: j.id, an: j.an, x: j.x, z: j.z });
      if (j.an && !j.p.cont.subiu) {
        j.p.cont.subiu = 1;
        mandaPerfil(j);
      }
    },
    sentar(j, m) {
      const s = ASSENTOS[m.s];
      if (!s || j.s === m.s) return;
      if (s.an !== j.an) return j.manda({ t: 'aviso', m: 'Esse lugar fica no outro andar.' });
      if ([...gente.values()].some(o => o.s === m.s)) return j.manda({ t: 'aviso', m: 'Esse lugar já está ocupado.' });
      encerra(j, 'trocou');
      j.s = m.s;
      j.x = s.x;
      j.z = s.z;
      j.r = s.r;
      j.a = 0;
      todos({ t: 'sentou', id: j.id, s: j.s });
    },
    levantar(j) {
      if (j.s < 0) return;
      encerra(j, 'levantou');
      const s = ASSENTOS[j.s]!;
      j.s = -1;
      [j.x, j.z] = s.sai;
      todos({ t: 'levantou', id: j.id, x: j.x, z: j.z });
    },
    chat(j, m) {
      if (!pode(j, 'chat')) return j.manda({ t: 'aviso', m: 'Calma, espere um pouquinho para mandar outra.' });
      const o: Fala = { id: j.id, nome: j.nome, m: m.m };
      conversa.push(o);
      if (conversa.length > 40) conversa.shift();
      todos({ t: 'chat', ...o });
      if (!diaDe(j.p).fal) conta(j, 'fal');
    },
    emote(j, m) {
      if (pode(j, 'emote')) todos({ t: 'emote', id: j.id, e: m.e });
    },
    checkin(j, m) {
      if (!pode(j, 'checkin')) return;
      const h = hoje(),
        d = diaDe(j.p, h),
        meta = METAS.includes(m.meta) ? m.meta : 25,
        novo = !d.checkin;
      d.checkin = { tema: m.tema, meta, obj: m.obj };
      if (novo) {
        const p = j.p,
          sem = segundaDe(h); // uma falta por semana não quebra a sequência
        if (p.ultimo === somaDias(h, -1)) p.seq++;
        else if (p.ultimo === somaDias(h, -2) && p.folga !== sem) {
          p.seq++;
          p.folga = sem;
        } else p.seq = 1;
        p.ultimo = h;
        p.melhor = Math.max(p.melhor, p.seq);
        p.selos++;
        ganha(j, {
          xp: 10,
          graos: 10 + Math.min(10, p.seq),
          por: p.seq === 1 ? 'Check-in feito! Primeiro dia da sequência' : `Check-in feito! ${p.seq} dias seguidos`,
        });
        if (p.selos >= SELOS) {
          p.selos = 0;
          ganha(j, { graos: 50, por: 'Cartão fidelidade completo!' });
        }
        todos({ t: 'checkin', id: j.id, seq: p.seq });
      }
      mandaPerfil(j);
      copia(j, true);
      gravar();
    },
    foco(j, m) {
      if (j.s < 0 || j.foco || !pode(j, 'foco')) return;
      const min = METAS.includes(m.min) ? m.min : 25,
        t = Date.now();
      j.foco = {
        tema: m.tema,
        meta: min,
        ini: t,
        visto: t,
        fim: t + (min * 60000) / velocidade,
        base: j.embalo && t < j.embalo.ate ? j.embalo.min : 0,
        pausa: 0,
        min: 0,
        xp: 0,
        graos: 0,
        ganhoXp: 0,
        ganhoGraos: 0,
        junto: false,
      };
      alarme(j, j.foco, 'tempo', (min * 60000) / velocidade + 60);
      todos({ t: 'foco', id: j.id, foco: publico(j).foco });
    },
    // pausa: o relógio para e espera; se a pessoa não voltar a tempo, a sessão fecha com o que já foi feito
    pausa(j) {
      const f = j.foco;
      if (!f || f.pausa || !pode(j, 'foco')) return;
      credita(j);
      f.pausa = Date.now();
      alarme(j, f, 'pausa', (ESPERA_EMBALO * 60000) / velocidade);
      todos({ t: 'foco', id: j.id, foco: publico(j).foco });
    },
    continua(j) {
      const f = j.foco;
      if (!f?.pausa) return;
      const t = Date.now(),
        d = t - f.pausa;
      f.ini += d;
      f.fim += d;
      f.visto = t;
      f.pausa = 0;
      alarme(j, f, 'tempo', f.fim - t + 60);
      todos({ t: 'foco', id: j.id, foco: publico(j).foco });
    },
    colhe(j) {
      const q = j.p.pe;
      if (q.min < COLHEITA.min || !pode(j, 'abre')) return;
      q.min -= COLHEITA.min;
      q.n++;
      ganha(j, { xp: COLHEITA.xp, graos: COLHEITA.graos });
      surpresa(j);
      j.manda({ t: 'colheita', n: q.n });
      mandaPerfil(j);
      copia(j, true);
    },
    abre(j) {
      // abrir uma surpresa
      if (!j.p.surp || !pode(j, 'abre')) return;
      j.p.surp--;
      const o = sorteiaPremio(j.p.album);
      if (o.carta && !o.repetida) j.p.album.push(o.carta);
      ganha(j, { xp: o.xp, graos: o.graos });
      j.manda({ t: 'premio', ...o, resta: j.p.surp });
      mandaPerfil(j);
    },
    parar(j) {
      encerra(j, 'parou');
    },
    diario(j, m) {
      const u = j.ultimaSessao;
      if (!u || u.contou || !pode(j, 'diario')) return;
      u.contou = true;
      dados.mural.push({
        id: Date.now().toString(36) + j.id,
        pid: j.pid,
        nome: j.nome,
        m: m.m,
        min: u.min,
        tema: u.tema,
        dia: hoje(),
        palmas: [],
      });
      if (dados.mural.length > 200) dados.mural.splice(0, dados.mural.length - 200);
      todos({ t: 'mural', mural: notas() });
      ganha(j, { xp: 10, graos: 5, por: 'Você contou o que aprendeu' });
      conta(j, 'dia');
    },
    aplaude(j, m) {
      const n = dados.mural.find(o => o.id === m.id);
      if (!n || n.pid === j.pid || n.palmas.includes(j.pid) || !pode(j, 'aplaude')) return;
      n.palmas.push(j.pid);
      const dono = [...gente.values()].find(o => o.pid === n.pid);
      if (dono) {
        ganha(dono, { graos: 1, por: `${j.nome} aplaudiu sua nota` });
        mandaPerfil(dono);
      } else {
        const longe = dados.pessoas[n.pid];
        if (longe) longe.graos++;
      }
      todos({ t: 'mural', mural: notas() });
      gravar();
    },
    licao(j, m) {
      const l = LICOES[m.id];
      if (!l || !pode(j, 'licao')) return;
      const certas = l.perguntas.map((q, i) => q.c === m.r[i]),
        n = certas.filter(Boolean).length,
        antes = j.p.licoes[m.id] || 0,
        mais = Math.max(0, n - antes);
      if (mais) {
        j.p.licoes[m.id] = n;
        ganha(j, { xp: mais * 12, graos: mais * 5, por: n === 3 ? `Lição completa: ${l.nome}` : `Lição: ${n} de 3` });
        if (n === 3) surpresa(j);
      }
      j.manda({ t: 'licao', id: m.id, certas, n });
      if (n >= 2 && mais) conta(j, 'lic');
      else mandaPerfil(j);
    },
    desafio(j, m) {
      const d = diaDe(j.p);
      if (d.des || m.id !== desafioDe(numeroDoDia(hoje())).id || !pode(j, 'desafio')) return;
      ganha(j, { xp: 40, graos: 20, por: 'Desafio de código resolvido!' });
      conta(j, 'des');
    },
    roda(j, m) {
      if (roda || j.s >= 0 || j.an !== RODA.an || Math.hypot(j.x - RODA.x, j.z - RODA.z) > 5 || !pode(j, 'roda'))
        return;
      comecaRoda(j, m.tema);
    },
    pedir(j, m) {
      const it = CARDAPIO.find(c => c.id === m.i);
      if (!it || !pode(j, 'pedir')) return;
      if (j.p.graos < it.preco) return j.manda({ t: 'aviso', m: 'Faltam grãos. Estude um pouco e volte!' });
      j.p.graos -= it.preco;
      if (!j.p.provou.includes(it.id)) j.p.provou.push(it.id);
      if (it.bonus) j.bonus = { pct: it.bonus, min: MIN_BONUS };
      todos({ t: 'preparo', id: j.id, i: it.id });
      j.manda({ t: 'bonus', bonus: j.bonus });
      depois(() => {
        if (!gente.has(j.id)) return;
        j.xic = it.id;
        todos({ t: 'xic', id: j.id, i: it.id });
      }, 2600);
      conta(j, 'caf');
    },
    compra(j, m) {
      const it = LOJA.find(c => c.id === m.i);
      if (!it || j.p.itens.includes(it.id) || !pode(j, 'compra')) return;
      if (j.p.graos < it.preco) return j.manda({ t: 'aviso', m: `Faltam ${it.preco - j.p.graos} grãos.` });
      j.p.graos -= it.preco;
      j.p.itens.push(it.id);
      j.p.usa[it.tipo] = it.id;
      todos({ t: 'visual', id: j.id, av: j.p.av, usa: j.p.usa });
      mandaPerfil(j);
      gravar();
    },
    usa(j, m) {
      const it = LOJA.find(c => c.id === m.i);
      if (!it || !j.p.itens.includes(it.id) || !pode(j, 'compra')) return;
      if (j.p.usa[it.tipo] === it.id) delete j.p.usa[it.tipo];
      else j.p.usa[it.tipo] = it.id;
      todos({ t: 'visual', id: j.id, av: j.p.av, usa: j.p.usa });
      mandaPerfil(j);
      gravar();
    },
    avatar(j, m) {
      if (!pode(j, 'avatar')) return;
      j.p.av = arrumaAvatar(m.av);
      todos({ t: 'visual', id: j.id, av: j.p.av, usa: j.p.usa });
      mandaPerfil(j);
      gravar();
    },
    ver(j, m) {
      const o = gente.get(m.id);
      if (o && pode(j, 'ver')) j.manda({ t: 'cracha', id: o.id, d: crachaDe(o) });
    },
    frase(j, m) {
      if (!pode(j, 'frase')) return;
      j.p.frase = m.m;
      mandaPerfil(j);
      gravar();
    },
    compartilha(j) {
      if (pode(j, 'ver'))
        j.manda({ t: 'link', c: lacre && fotoDe(j.pid) ? lacre.cartao(paraLista(crachaDe(j))) : null });
    }, // o link leva os dados com ele, assinados
    // um anúncio visto conta de novo depois de 10 minutos; um clique, depois de 1
    anuncio(j, m) {
      const c = m.c;
      if (!audiencia || (m.id !== CONVITE.id && !valendo('', hoje()).some(a => a.id === m.id)) || !pode(j, 'anuncio'))
        return;
      const k = m.id + (c ? '!' : ''),
        t = Date.now();
      if (t - (j.viu.get(k) ?? -1e12) < (c ? 60000 : 595000)) return;
      j.viu.set(k, t);
      audiencia.anuncio(m.id, c);
      gravar();
    },
    audiencia(j) {
      if (j.dono && audiencia && pode(j, 'ver')) j.manda({ t: 'audiencia', r: audiencia.resumo() });
    },
    copia(j) {
      if (pode(j, 'copia')) copia(j, true);
    }, // a pessoa vai sair e quer levar tudo
    apaga(j) {
      encerra(j, 'saiu');
      delete dados.pessoas[j.pid];
      dados.mural = dados.mural.filter(n => n.pid !== j.pid);
      j.manda({ t: 'apagado' });
      gente.delete(j.id);
      todos({ t: 'saiu', id: j.id });
      todos({ t: 'mural', mural: notas() });
      j.id = 0;
      gravar();
    },
  };
  function recebe(j: Ligacao, bruto: unknown): void {
    if (!pode(j, 'geral')) return j.fecha?.(1008);
    const m = lePedido(bruto);
    if (!m) return;
    if (!j.id) {
      if (m.t === 'oi') chega(j, m);
      return;
    }
    const quem = gente.get(j.id); // quem já saiu, ou entrou por outra janela, não mexe em mais nada
    if (quem && quem === j && m.t !== 'oi') (ACOES[m.t] as (j: Pessoa, m: Pedido) => void)(quem, m);
  }
  const passos = setInterval(() => {
    const l: [number, number, number, number, number][] = [];
    for (const j of gente.values())
      if (j.mexeu) {
        l.push([j.id, j.x, j.z, j.r, j.a]);
        j.mexeu = false;
      }
    if (l.length) todos({ t: 'ps', l });
  }, 100);
  const minutos = setInterval(() => {
    let algum = false;
    for (const j of gente.values())
      if (j.foco) {
        credita(j);
        algum = true;
      }
    if (algum) todos({ t: 'casa', casa: resumoCasa(), placar: placar() });
  }, 20000 / velocidade);
  solta(passos);
  solta(minutos);
  return {
    recebe,
    sai,
    gente,
    fecha() {
      clearInterval(passos);
      clearInterval(minutos);
      for (const t of relogios) clearTimeout(t);
      for (const j of gente.values()) {
        encerra(j, 'fechou');
        copia(j, true);
      }
    },
  };
}
