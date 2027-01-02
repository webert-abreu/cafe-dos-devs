// O jogo: junta a cafeteria, as pessoas, a rede e a interface.
import { ASSENTOS, CANTOS, MESAS_L, MESOES, TAPETES, TRAJETO, ZONAS, alturaEm, tapeteEm, type Zona } from './planta.js';
import { livre, mede, noCaminho, rota, type Rota } from './caminho.js';
import { CARDAPIO, TEMAS, arrumaAvatar, pe, sorteiaAvatar } from './regras.js';
import { criaCena, type Alvo, type Cena } from './cena.js';
import { BARISTA, Pessoa } from './pessoas.js';
import { achaServidor, conecta, conta, guarda, vaiLogin, voltaDoLogin, type Conexao, type Servidor } from './rede.js';
import { SERVIDOR } from './endereco.js';
import { criaMusica, som, type Musica } from './musica.js';
import { criaRelogio, type Relogio } from './relogio.js';
import { criaTour, type Tour } from './tour.js';
import { fotoDe } from './cracha.js';
import { CONVITE, daPrevia, eDeDentro, type Letreiro, type Previa } from './letreiros.js';
import { avisa, criaPaineis, criador } from './interface.js';
import { $, comFoco, graos, h, ico, procura, recheia, type Filho, type Icone } from './base.js';
import type { Extra, Ganho, Jogo, Paineis, PainelSimples, Sessao } from './jogo.js';
import type { Manda } from './pedidos.js';
import type { Faixa } from './faixas.js';
import type {
  Avatar,
  Emote,
  Fala,
  FimDeFoco,
  FocoVisto,
  NomeDeRecado,
  Par,
  PerfilVisto,
  PessoaVista,
  Recado,
  RodaVista,
  Trio,
  Usa,
} from './tipos.js';

const PREVIA = daPrevia(new URLSearchParams(location.search).get('previa')); // uma empresa vendo o próprio anúncio na cidade
const PI = Math.PI,
  VEL = 2.35,
  toque = matchMedia('(pointer: coarse)').matches,
  digitando = (): boolean => {
    const e = document.activeElement;
    return e instanceof HTMLTextAreaElement || (e instanceof HTMLInputElement && e.type !== 'range');
  };
const suave = (a: number, b: number, k: number): number => {
  let d = (b - a) % (2 * PI);
  if (d > PI) d -= 2 * PI;
  if (d < -PI) d += 2 * PI;
  return a + d * k;
};
// ---------- o estado do jogo ----------
let C: Cena,
  relogio: Relogio,
  tour: Tour,
  musica: Musica,
  paineis: Paineis,
  net: Conexao | null = null,
  /** quem joga. Nulo até a cafeteria responder */
  eu: Alguem | null = null,
  meuPerfil: PerfilVisto | null = null,
  comLogin = false,
  caminho: { r: Rota; d: number; escada?: boolean } | null = null,
  depois: (() => void) | null = null,
  roda: RodaVista | null = null,
  proximaZona: Zona | null = null,
  travado = false,
  extras: Extra[] = [],
  fimDaSessao: FimDeFoco | null = null,
  querSentar: Pick<Sessao, 'min' | 'tema'> | null = null,
  aoCopiar: (() => void) | null = null,
  modo: 'entrada' | 'jogo' = 'entrada',
  desvio = 0,
  prev: Pessoa | null = null,
  avatar: Avatar = { p: 0 },
  provando = false,
  // a tela de entrada troca estas duas quando abre
  escolhe = (): void => {},
  pinta = (): void => {};
const gente = new Map<number, Alguem>();
const manda: Manda = (t, ...o) => net?.manda(t, ...o);
const J: Jogo = {
  get perfil() {
    if (!meuPerfil) throw new Error('O perfil só existe depois de entrar.');
    return meuPerfil;
  },
  get musica() {
    return musica;
  },
  get paineis() {
    return paineis;
  },
  solo: false,
  dono: false,
  servidor: null,
  tour: false,
  telaCheia: false,
  aoLicao: null,
  aoLink: null,
  manda,
  previa,
  casa: { min: 0, meta: 120 },
  placar: [],
  mural: [],
  bonus: null,
  toque,
  aoFechar() {
    previa(null);
  },
  chave: () => guarda.le('chave', ''),
  conta: () => (!J.solo && comLogin ? conta() : null),
  troca() {
    const sai = (): void => {
      guarda.poe('passe', '');
      location.reload();
    };
    if (!eu) return sai();
    aoCopiar = sai;
    manda('copia');
    setTimeout(sai, 1200);
  },
  sentado: () => !!eu && eu.s >= 0,
  focado: () => !!eu?.foco,
  // do painel direto para o relógio: marca presença, acha uma cadeira, senta e começa
  comeca({ min, tema, obj }) {
    const c = J.perfil.checkin;
    if (!c || c.tema !== tema || c.obj !== obj) J.manda('checkin', { tema, meta: c?.meta ?? min, obj });
    relogio.fimDescanso();
    if (!eu || eu.foco) return;
    if (eu.s >= 0) return manda('foco', { min, tema });
    const i = cadeiraLivre();
    if (i < 0) return avisa('A casa está cheia. Tente daqui a pouco.');
    sentaPerto(i);
    querSentar = { min, tema };
  },
  descansa: min => relogio.descansa(min),
  voltaDoDescanso() {
    relogio.fimDescanso();
    paineis.abre('estudar');
  },
  acabouDescanso() {
    avisa('Descanso feito. Bora para mais uma?');
    if (!paineis.aberto && !digitando()) paineis.abre('estudar');
  },
  passeia: () => tour.comeca(),
  retrato: it =>
    it.tipo === 'placa'
      ? h('div', { className: 'amostra nome ' + it.id }, h('b', {}, J.perfil.nome))
      : h('img', { alt: '', src: `enfeites/${it.id}.webp` }),
  contaAnuncio: (id, clique) => manda('anuncio', { id, c: clique ? 1 : 0 }),
  paginaAnuncie: () => (location.hostname.endsWith('.github.io') ? SERVIDOR + '/anuncie' : 'anuncie'),
};
const ondeCopia = (): string => {
  const c = comLogin ? conta() : null;
  return c ? 'copia@' + c.login : 'copia';
}; // uma cópia do progresso para cada conta usada neste navegador

const zonaDe = (id: Zona['id']): Zona => {
  const z = ZONAS.find(z => z.id === id);
  if (!z) throw new Error(`Falta ${id} na planta.`);
  return z;
};
const zonaRoda = zonaDe('roda'),
  escadaDe = (an: number): Zona => zonaDe(an ? 'descer' : 'subir'),
  /** o painel que a zona abre; a escada não abre nenhum */
  painelDe = (z: Zona): PainelSimples | null =>
    z.abre ?? (z.id === 'subir' || z.id === 'descer' || z.id === 'estante' ? null : z.id),
  abreZona = (z: Zona): void => {
    const p = painelDe(z);
    if (p) paineis.abre(p);
  };
const festa = (g: { an: number; x: number; z: number }, y: number, n?: number): void => {
  if (g.an === eu?.an) C.festa(g.x, y, g.z, n);
};

// ---------- quem está na sala ----------
class Alguem {
  readonly id: number;
  readonly nome: string;
  readonly foto: number | undefined;
  av: Avatar;
  usa: Usa;
  n: number;
  an: number;
  x: number;
  z: number;
  r: number;
  /** o assento, ou -1 em pé */
  s: number;
  foco: FocoVisto | null;
  /** para onde as outras pessoas estão indo: x, z e direção */
  alvo: Trio | null = null;
  vel = 0;
  readonly p: Pessoa;
  private readonly el = h('div', { className: 'nome' });
  private readonly fala = h('p', { hidden: true });
  private readonly st = h('small');
  private readonly b = h('b');
  private cala = 0;
  constructor(d: PessoaVista) {
    this.id = d.id;
    this.nome = d.nome;
    this.foto = d.foto;
    this.av = d.av;
    this.usa = d.usa;
    this.n = d.n;
    this.an = d.an;
    this.x = d.x;
    this.z = d.z;
    this.r = d.r;
    this.s = d.s;
    this.foco = d.foco;
    this.p = new Pessoa(d.av, d.usa);
    C.cena.add(this.p.raiz);
    this.p.raiz.position.set(d.x, alturaEm(this.an, d.x, d.z), d.z);
    this.p.raiz.rotation.y = d.r;
    const lugar = ASSENTOS[d.s];
    if (lugar) {
      this.p.sentaEm(lugar);
      this.p.senta = 1;
    }
    if (d.xic) this.p.daXicara(d.xic);
    this.p.mostraEstudo(!!d.foco && !d.foco.pausa && d.s >= 0);
    this.el.append(this.fala, this.b);
    $('#nomes').append(this.el);
    this.rotulo();
  }
  rotulo(): void {
    this.b.replaceChildren(
      this.foto ? this.rosto(this.foto) : '',
      h('span', { className: 'quem' }, this.nome),
      h('em', {}, `${this.n}`),
      this.foco ? this.st : '',
    );
    this.el.className = 'nome ' + (this.usa?.placa ?? '');
    this.el.classList.toggle('eu', this === eu);
    if (this.foco) {
      this.st.className = this.foco.pausa ? 'pausa' : this.foco.tema;
      this.st.textContent = this.foco.pausa ? 'pausa' : { prog: 'código', ia: 'IA', livre: 'foco' }[this.foco.tema];
    }
  }
  private rosto(id: number): HTMLElement {
    const i = h('img', { className: 'rosto', alt: '', src: fotoDe(id, 48) });
    i.addEventListener('error', () => i.remove());
    return i;
  }
  veste(av: Avatar, usa: Usa): void {
    this.av = av;
    this.usa = usa;
    this.p.veste(av, usa);
    this.rotulo();
  }
  diz(t: string): void {
    this.fala.textContent = t;
    this.fala.hidden = true;
    void this.fala.offsetWidth;
    this.fala.hidden = false;
    clearTimeout(this.cala);
    this.cala = setTimeout(
      () => {
        this.fala.hidden = true;
      },
      Math.min(9000, 2800 + t.length * 60),
    );
  }
  anda(dt: number, t: number): void {
    if (this !== eu && this.alvo && this.s < 0) {
      const dx = this.alvo[0] - this.x,
        dz = this.alvo[1] - this.z,
        d = Math.hypot(dx, dz),
        v = d > 3 ? 1e3 : Math.min(d * 9, VEL * 1.25);
      if (d > 0.01) {
        const k = Math.min(1, (v * dt) / d);
        this.x += dx * k;
        this.z += dz * k;
      }
      this.vel += ((d > 0.03 ? Math.min(v, VEL) : 0) - this.vel) * Math.min(1, dt * 10);
      this.r = suave(this.r, this.alvo[2], Math.min(1, dt * 12));
    }
    const R = this.p.raiz,
      k = Math.min(1, dt * (this.s >= 0 ? 10 : 30)),
      aqui = this.an === eu?.an;
    R.visible = aqui;
    if (!aqui) {
      R.position.set(this.x, 0, this.z);
      this.el.style.visibility = 'hidden';
      return;
    }
    R.position.y += ((this.s >= 0 ? 0 : alturaEm(this.an, this.x, this.z)) - R.position.y) * Math.min(1, dt * 16);
    R.position.x += (this.x - R.position.x) * k;
    R.position.z += (this.z - R.position.z) * k;
    R.rotation.y = suave(R.rotation.y, this.r, Math.min(1, dt * 14));
    this.p.anima(dt, t, this.s >= 0 ? 0 : this.vel);
    const alto = this.s >= 0 ? 1.42 + this.p.alt() : 1.88,
      [x, y, ok] = C.naTela(R.position.x, alto + R.position.y, R.position.z);
    this.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    this.el.style.visibility = ok ? '' : 'hidden';
  }
  fim(): void {
    clearTimeout(this.cala);
    this.p.fim();
    this.el.remove();
  }
}

// ---------- andar ----------
let ultimoEnvio = 0,
  sujo = false;
function levanta(): void {
  const s = eu && ASSENTOS[eu.s];
  if (!eu || !s) return;
  eu.s = -1;
  [eu.x, eu.z] = s.sai;
  eu.p.sentaEm(null);
  manda('levantar');
  mudaAcoes();
}
// anda até um ponto; se for no outro andar, passa antes pela escada
function vaiPara(x: number, z: number, fim?: (() => void) | null, an = eu?.an ?? 0): void {
  if (!eu || travado || caminho?.escada) return;
  levanta();
  C.centra();
  if (an !== eu.an) return vaiEscada(() => vaiPara(x, z, fim, an));
  const r = rota(eu.x, eu.z, x, z, an);
  if (!r) return;
  caminho = { r, d: 0 };
  depois = fim ?? null;
}
function vaiEscada(fim?: () => void): void {
  if (!eu) return;
  const z = escadaDe(eu.an);
  vaiPara(z.x, z.z, () => {
    if (!eu) return;
    const para = eu.an ? 0 : 1;
    caminho = { r: mede([[eu.x, eu.z], ...TRAJETO[eu.an ? 1 : 0].sai]), d: 0, escada: true };
    depois = () => {
      void atravessa(para).then(ok => {
        if (ok) depois = fim ?? null;
      });
    };
  });
}
async function atravessa(an: 0 | 1): Promise<boolean> {
  const pano = $('#cortina'),
    poe = ([x, z]: Par): void => {
      if (!eu) return;
      eu.x = x;
      eu.z = z;
      eu.p.raiz.position.set(x, alturaEm(eu.an, x, z), z);
    };
  travado = true;
  pano.textContent = an ? 'Subindo…' : 'Descendo…';
  pano.classList.add('sim');
  const demora = setTimeout(() => pano.classList.add('lento'), 700);
  let ok = true;
  try {
    await Promise.all([C.prepara(an), new Promise(r => setTimeout(r, 280))]);
    const t = TRAJETO[an ? 0 : 1].chega;
    if (!eu) throw new Error('A conexão caiu no meio da escada.');
    eu.an = an;
    manda('escada');
    if (t[0]) poe(t[0]);
    caminho = { r: mede(t.map((p): Par => [...p])), d: 0, escada: true };
    C.mostra(an);
    hud();
    mudaAcoes();
    if (roda) $('#quiz').hidden = quizLonge();
  } catch (e) {
    ok = false;
    console.warn(e);
    const z = escadaDe(eu?.an ?? 0);
    poe([z.x, z.z]);
    avisa('Não consegui abrir o outro andar. Tente de novo.');
  }
  clearTimeout(demora);
  if (eu) C.segue(eu.x, eu.p.raiz.position.y, eu.z, 0, true);
  pano.classList.remove('sim', 'lento');
  travado = false;
  return ok;
}
function vaiZona(z: Zona): void {
  querSentar = null;
  if (z.id === 'subir' || z.id === 'descer') {
    if (z.an === eu?.an) vaiEscada();
    return;
  }
  const chega = (): void => {
    olha(z.alvo[0], z.alvo[2]);
    if (z.id !== 'roda' || !roda) abreZona(z);
  };
  vaiPara(z.x, z.z, chega, z.an);
}
const olha = (x: number, z: number): void => {
  if (!eu) return;
  eu.r = Math.atan2(x - eu.x, z - eu.z);
  sujo = true;
};
function sentaPerto(i: number): void {
  const a = ASSENTOS[i];
  if (!a) return;
  if ([...gente.values()].some(g => g.s === i)) return avisa('Esse lugar já está ocupado.');
  vaiPara(...a.sai, () => manda('sentar', { s: i }), a.an);
}
function cadeiraLivre(): number {
  if (!eu) return -1;
  const aqui = eu;
  const o = new Set([...gente.values()].map(g => g.s)),
    q = [...gente.values()].filter(g => g !== eu && g.foco).map(g => ASSENTOS[g.s]?.mesa);
  let m = -1,
    d = 1e9;
  ASSENTOS.forEach((a, i) => {
    if (o.has(i)) return;
    const k =
      Math.hypot(a.x - aqui.x, a.z - aqui.z) -
      (q.includes(a.mesa) ? 6 : 0) +
      (a.colo ? 3 : 0) +
      (a.an === aqui.an ? 0 : 60);
    if (k < d) {
      d = k;
      m = i;
    }
  });
  return m;
}
const teclas = new Set<string>();
function move(dt: number): void {
  if (!eu || travado || J.tour) return;
  let dx = 0,
    dz = 0;
  if (!digitando() && !caminho?.escada) {
    if (teclas.has('w') || teclas.has('arrowup')) dz--;
    if (teclas.has('s') || teclas.has('arrowdown')) dz++;
    if (teclas.has('a') || teclas.has('arrowleft')) dx--;
    if (teclas.has('d') || teclas.has('arrowright')) dx++;
  }
  let andou = false;
  if (dx || dz) {
    querSentar = null;
    if (eu.s >= 0) levanta();
    C.centra();
    caminho = depois = null;
    const y = C.cam.yaw,
      L = Math.hypot(dx, dz),
      vx = (dx * Math.cos(y) + dz * Math.sin(y)) / L,
      vz = (-dx * Math.sin(y) + dz * Math.cos(y)) / L,
      p = VEL * dt;
    const an = eu.an,
      pode = (x: number, z: number): boolean => livre(x, z, undefined, an);
    if (pode(eu.x + vx * p, eu.z + vz * p)) {
      eu.x += vx * p;
      eu.z += vz * p;
      andou = true;
    } else if (pode(eu.x + vx * p, eu.z)) {
      eu.x += vx * p;
      andou = Math.abs(vx) > 0.2;
    } else if (pode(eu.x, eu.z + vz * p)) {
      eu.z += vz * p;
      andou = Math.abs(vz) > 0.2;
    }
    eu.r = Math.atan2(vx, vz);
    sujo = true;
  } else if (caminho) {
    caminho.d += VEL * (caminho.escada ? 0.8 : 1) * dt;
    const [x, z, r] = noCaminho(caminho.r, caminho.d);
    eu.x = x;
    eu.z = z;
    eu.r = r;
    andou = sujo = true;
    if (caminho.d >= caminho.r.total) {
      caminho = null;
      const f = depois;
      depois = null;
      f?.();
    }
  }
  const quer = andou ? VEL : 0;
  eu.vel += (quer - eu.vel) * Math.min(1, dt * 14);
  const t = performance.now();
  if (sujo && t - ultimoEnvio > 95 && eu.s < 0) {
    ultimoEnvio = t;
    if (!andou) sujo = false;
    manda('p', { x: eu.x, z: eu.z, r: eu.r, a: andou ? 1 : 0 });
  }
}

// ---------- mensagens da cafeteria ----------
let juntos: Ganho[] = [],
  juntaEm = 0;
const estudando = (): boolean => !!eu?.foco || !!fimDaSessao;
function mostraGanhos(): void {
  const l = juntos;
  juntos = [];
  const primeiro = l[0];
  if (!primeiro) return;
  const s = (k: 'xp' | 'graos'): number => l.reduce((a, m) => a + (m[k] || 0), 0),
    xp = s('xp'),
    g = s('graos');
  som.toca('moeda');
  avisa(
    l.length > 1 ? `${primeiro.por} e mais ${l.length - 1}` : primeiro.por,
    h('em', {}, xp ? `+${xp} XP` : ''),
    g ? graos('+' + g) : '',
  );
}
const M: { [K in NomeDeRecado]?: (m: Extract<Recado, { t: K }>) => void } = {
  bemvindo(m) {
    for (const g of gente.values()) g.fim();
    gente.clear();
    eu = null;
    if (m.chave) guarda.poe('chave', m.chave);
    guarda.poe('nome', m.eu.nome);
    guarda.poe('av', m.eu.av);
    C.retrato(null);
    prev?.fim();
    prev = null;
    document.body.classList.remove('carregando');
    meuPerfil = m.perfil;
    Object.assign(J, { casa: m.casa, placar: m.placar, mural: m.mural, bonus: null });
    travado = false;
    caminho = depois = null;
    if (C.andar !== m.eu.an) C.mostra(m.eu.an);
    C.centra();
    eu = new Alguem(m.eu);
    gente.set(eu.id, eu);
    eu.rotulo();
    for (const g of m.gente) if (g.id !== eu.id) gente.set(g.id, new Alguem(g));
    $('#linhas').replaceChildren();
    m.conversa.forEach(linha);
    $('#entrada').hidden = true;
    $('#hud').hidden = false;
    $('#rede').hidden = true;
    modo = 'jogo';
    J.dono = !!m.dono;
    C.cam.quer = 8.6;
    C.zoom(1);
    C.segue(m.eu.x, 0, m.eu.z, 0, true);
    C.chega();
    setTimeout(() => C.prepara(1).catch(() => {}), 4000);
    C.mural(J.mural);
    C.placar(J.placar, J.casa);
    mudaRoda(m.roda);
    hud();
    mudaAcoes();
    relogio.refaz();
    if (PREVIA) mostraPrevia(PREVIA);
    else if (!guarda.le('tour', 0)) {
      guarda.poe('tour', 1);
      tour.comeca();
    }
  },
  erro(m) {
    if (modo === 'jogo') {
      $('#rede').textContent = m.m + ' Recarregue para entrar de novo.';
      $('#rede').hidden = false;
      return;
    }
    escolhe();
    const e = $('#erro');
    e.textContent = m.m;
    e.hidden = false;
    $<HTMLButtonElement>('#entrar').disabled = false;
    if (m.codigo) guarda.poe('chave', '');
    if (m.login) {
      guarda.poe('passe', '');
      pinta();
    }
  },
  copia(m) {
    guarda.poe(ondeCopia(), m.c);
    if (m.n) guarda.poe('numeros', m.n);
    aoCopiar?.();
  },
  audiencia(m) {
    paineis.abre('audiencia', m.r);
  },
  apagado() {
    for (const k of ['chave', 'passe', ondeCopia(), 'nome', 'av', 'solo', 'passos', 'tour', 'tema', 'numeros'])
      localStorage.removeItem('cafe:' + k);
    location.reload();
  },
  entrou(m) {
    gente.get(m.p.id)?.fim();
    gente.set(m.p.id, new Alguem(m.p));
    som.toca('clique');
    hud();
  },
  saiu(m) {
    gente.get(m.id)?.fim();
    gente.delete(m.id);
    hud();
  },
  andar(m) {
    const g = gente.get(m.id);
    if (!g || g === eu) return;
    Object.assign(g, { an: m.an, x: m.x, z: m.z, alvo: null, vel: 0 });
    g.p.raiz.position.set(m.x, alturaEm(m.an, m.x, m.z), m.z);
  },
  surpresa() {
    if (!eu?.foco) som.toca('certo');
    hud();
  },
  premio(m) {
    som.toca(m.tipo === 'dourado' || (m.carta && !m.repetida) ? 'nivel' : 'moeda');
    if (eu) festa(eu, 1.6, 24);
    paineis.premio(m);
  },
  conquista() {},
  ps(m) {
    for (const [id, x, z, r] of m.l) {
      const g = gente.get(id);
      if (g && g !== eu) g.alvo = [x, z, r];
    }
  },
  sentou(m) {
    const g = gente.get(m.id);
    const a = ASSENTOS[m.s];
    if (!g || !a) return;
    Object.assign(g, { s: m.s, an: a.an, x: a.x, z: a.z, r: a.r, vel: 0, alvo: null });
    g.p.sentaEm(a);
    if (g === eu) {
      caminho = depois = null;
      mudaAcoes();
      hud();
      const q = querSentar;
      querSentar = null;
      if (q) manda('foco', q);
    }
  },
  levantou(m) {
    const g = gente.get(m.id);
    if (!g || g === eu) return;
    g.s = -1;
    g.x = m.x;
    g.z = m.z;
    g.alvo = null;
    g.p.sentaEm(null);
  },
  foco(m) {
    const g = gente.get(m.id);
    if (!g) return;
    const antes = g.foco;
    g.foco = m.foco;
    g.p.mostraEstudo(!!m.foco && !m.foco.pausa && g.s >= 0);
    g.rotulo();
    if (g === eu) {
      mudaAcoes();
      hud();
      if (m.foco && !antes) {
        extras = [];
        som.toca('sino');
      }
    }
  },
  fimfoco(m) {
    if (m.motivo === 'tempo') {
      som.toca('sino');
      if (eu) festa(eu, 1.6);
    }
    fimDaSessao = m;
  }, // o painel espera o perfil novo, que chega logo atrás
  colheita(m) {
    som.toca('nivel');
    if (eu) festa(eu, 1.6, 40);
    setTimeout(() => paineis.colheita(m), 60);
  },
  chat(m) {
    linha(m);
    const g = m.id === undefined ? undefined : gente.get(m.id);
    g?.diz(m.m);
    if (g && g !== eu) som.toca('clique');
  },
  aviso(m) {
    if (querSentar && /ocupado/.test(m.m)) {
      const q = querSentar;
      sentaPerto(cadeiraLivre());
      querSentar = q;
      return;
    }
    avisa(m.m);
  },
  emote(m) {
    gente.get(m.id)?.p.emote(m.e);
  },
  checkin(m) {
    const g = gente.get(m.id);
    if (!g) return;
    festa(g, 1.6, 22);
    if (g !== eu) avisa(`${g.nome} fez check-in: ${m.seq} ${m.seq === 1 ? 'dia' : 'dias'}`);
  },
  festa(m) {
    const g = gente.get(m.id);
    if (!g) return;
    g.n = m.n;
    g.rotulo();
    festa(g, 1.7, 34);
  },
  subiu(m) {
    if (estudando()) return void extras.push(m);
    som.toca('nivel');
    avisa(`Você chegou ao nível ${m.n}: ${m.titulo}`);
  },
  // prêmios que chegam juntos viram um aviso só; no meio do estudo eles esperam o fim da sessão
  ganhou(m) {
    if (estudando() && !paineis.aberto) return void extras.push(m);
    juntos.push(m);
    clearTimeout(juntaEm);
    juntaEm = setTimeout(mostraGanhos, 350);
  },
  perfil(m) {
    meuPerfil = m.p;
    hud();
    paineis.atualiza();
    const f = fimDaSessao;
    if (!f) return;
    fimDaSessao = null;
    const l = extras;
    extras = [];
    relogio.fecha();
    if (f.min >= 1) paineis.fimfoco(f, l);
    else {
      juntos.push(...l.filter((x): x is Ganho => x.t === 'ganhou'));
      if (juntos.length) mostraGanhos();
    }
  },
  casa(m) {
    J.casa = m.casa;
    J.placar = m.placar;
    C.placar(J.placar, J.casa);
    paineis.atualiza();
  },
  metacasa() {
    avisa('A cafeteria bateu a meta do dia! Tem fogos na cidade.');
    C.ceu.fogos(45);
    for (const m of [...MESOES, ...MESAS_L, ...CANTOS]) festa({ an: 0, ...m }, 1.8, 14);
  },
  cracha(m) {
    const g = gente.get(m.id);
    if (!g) return;
    paineis.abre('cracha', {
      d: m.d,
      acena() {
        if (g.s < 0 && g.an === eu?.an)
          vaiPara(g.x + 0.8, g.z + 0.3, () => {
            olha(g.x, g.z);
            manda('emote', { e: 'acenar' });
          });
        else manda('emote', { e: 'acenar' });
      },
    });
  },
  link(m) {
    J.aoLink?.(m.c);
  },
  mural(m) {
    J.mural = m.mural;
    C.mural(J.mural);
    paineis.atualiza();
  },
  licao(m) {
    J.aoLicao?.(m);
  },
  bonus(m) {
    J.bonus = m.bonus;
  },
  visual(m) {
    const g = gente.get(m.id);
    g?.veste(m.av, m.usa);
    if (g === eu) guarda.poe('av', m.av);
  },
  preparo(m) {
    barista.fila.push(m);
  },
  xic(m) {
    const g = gente.get(m.id);
    if (!g) return;
    g.p.daXicara(m.i);
    if (g === eu) avisa(`${CARDAPIO.find(c => c.id === m.i)?.nome ?? 'Bebida'} na mão!`);
  },
  roda: m => mudaRoda(m.r),
  votos(m) {
    for (const [id, t] of m.v) {
      const g = gente.get(id);
      if (!g) continue;
      if (t === m.certa) {
        festa(g, 1.6, 14);
        g.p.emote('dancar');
      }
    }
    const v = m.v.find(x => x[0] === eu?.id);
    if (v) som.toca(v[1] === m.certa ? 'certo' : 'errado');
  },
};
function linha(m: Fala): void {
  const l = $('#linhas'),
    p = h('p', { className: m.aviso ? 'a' : '' });
  if (m.aviso) {
    p.textContent = m.m;
    /* avisos seguidos viram um só */ const u = l.lastElementChild;
    if (u?.className === 'a') u.remove();
  } else p.append(h('b', {}, m.nome ?? ''), ' ' + m.m);
  l.append(p);
  while (l.childElementCount > 40) l.firstElementChild?.remove();
  l.scrollTop = 1e6;
}

// ---------- barista ----------
/** Para onde o barista vai: x, z, para que lado olha e quanto tempo fica. */
type Passada = [number, number, number, number];
const barista = {
  fila: [] as { id: number; i: string }[],
  x: -0.9,
  z: -5.75,
  vel: 0,
  alvo: null as Passada | null,
  passos: [] as Passada[],
  faz: 0,
  t: 0,
};
function animaBarista(p: Pessoa, dt: number, t: number): void {
  const b = barista,
    R = p.raiz;
  if (!b.alvo && b.fila.length) {
    b.fila.shift();
    b.passos = [
      [1.05, -5.72, 0, 1.6],
      [-0.5, -5.72, 0, 0.5],
    ];
    b.alvo = b.passos.shift() ?? null;
  }
  if (!b.alvo && (b.t -= dt) < 0) {
    b.t = 6 + Math.random() * 8;
    const fundo = Math.random() < 0.35;
    b.alvo = [-2.2 + Math.random() * 4.6, fundo ? -6.35 : -5.75, fundo ? PI : 0, 2];
    b.passos = [];
  }
  let v = 0;
  p.trabalha = false;
  if (b.alvo) {
    const dx = b.alvo[0] - b.x,
      dz = b.alvo[1] - b.z,
      d = Math.hypot(dx, dz);
    if (d > 0.04) {
      v = 1.25;
      const k = Math.min(1, (v * dt) / d);
      b.x += dx * k;
      b.z += dz * k;
      R.rotation.y = suave(R.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 8));
    } else {
      b.faz += dt;
      p.trabalha = b.alvo[3] > 1;
      R.rotation.y = suave(R.rotation.y, b.alvo[2], Math.min(1, dt * 7));
      if (b.faz > b.alvo[3]) {
        b.faz = 0;
        b.alvo = b.passos.shift() ?? null;
      }
    }
  }
  b.vel += (v - b.vel) * Math.min(1, dt * 9);
  R.position.set(b.x, 0, b.z);
  p.anima(dt, t, b.vel);
}

// ---------- anúncios ----------
// um telão ou uma peça do café conta como visto quando fica dois segundos na tela, em tamanho que dá para ler
let tTelao = 0;
const vistos = new Map<string, number>();
function contaTeloes(dt: number): void {
  if ((tTelao -= dt) > 0) return;
  tTelao = 1;
  if (J.solo || document.hidden || J.tour) return;
  const ids = new Set<string>(),
    olha = (a: Letreiro | null, em: Trio, alt: number, legivel: number): void => {
      if (!a) return;
      const [x, y, ok] = C.naTela(...em);
      if (ok && x > 0 && x < innerWidth && y > 0 && y < innerHeight && (alt * innerHeight) / C.cam.alto > legivel)
        ids.add(a.id);
    };
  if (C.cidade) for (const q of C.ceu.vistos()) olha(q.anuncio, q.em, q.alt, 34);
  for (const q of C.dentro.vistos()) olha(q.anuncio, q.em, q.alt, q.legivel);
  for (const id of ids) {
    const n = (vistos.get(id) ?? 0) + 1;
    vistos.set(id, n);
    if (n % 600 === 2) manda('anuncio', { id });
  }
}
function mostraPrevia(anuncio: Previa): void {
  document.body.classList.add('emprevia');
  C.ceu.anuncia(anuncio);
  C.dentro.anuncia(anuncio);
  C.rua();
  // o botão passeia pelos três cenários: cidade, salão e biblioteca
  const emPe = (): boolean => innerWidth < innerHeight; // no celular cabe uma peça por vez
  const vistas: { t: string; onde: string; vai: () => void | Promise<void> }[] = [
      { t: 'Ver na cidade', onde: 'em Nova York', vai: () => (C.mostra(0), C.rua()) },
      {
        t: 'Ver no salão',
        onde: 'no salão do café',
        vai: () => (emPe() ? C.mira([2.6, 2.7, -7], 6.2) : C.mira([0.6, 2, -6], 7)),
      },
      {
        t: 'Ver na biblioteca',
        onde: 'na biblioteca',
        vai: async () => {
          await C.prepara(1);
          C.mostra(1);
          if (emPe()) C.mira([4.4, 2, -5.6], 6);
          else C.mira([3, 1.6, -2.4], 8.5);
        },
      },
    ],
    onde = h('span', {}, 'em Nova York'),
    troca = h(
      'button',
      {
        className: 'leve',
        onclick: async () => {
          const v = vistas[(i = (i + 1) % vistas.length)]!;
          troca.disabled = true;
          try {
            await v.vai();
            onde.textContent = v.onde;
            troca.textContent = vistas[(i + 1) % vistas.length]!.t;
          } catch {
            i--;
          }
          troca.disabled = false;
        },
      },
      'Ver no salão',
    );
  let i = 0;
  document.body.append(
    h(
      'section',
      { id: 'previa' },
      h('p', {}, 'Prévia: ', h('b', {}, anuncio.marca), ' ', onde),
      h(
        'a',
        { className: 'principal', href: J.paginaAnuncie() + location.search.replace(/&?(teste|hora=\d+)/g, '') },
        'Quero anunciar',
      ),
      troca,
    ),
  );
}

// ---------- HUD ----------
let ultimoPasso = '';
function hud(): void {
  if (!meuPerfil || !eu) return;
  const p = meuPerfil,
    n = p.nivel;
  $('#nv').textContent = String(n.n);
  {
    const id = eu.foto,
      f = $<HTMLImageElement>('#rosto');
    f.hidden = !id;
    if (id && f.dataset.id !== String(id)) {
      f.dataset.id = String(id);
      f.onerror = () => {
        f.hidden = true;
        $('#eu').classList.remove('comfoto');
      };
      f.src = fotoDe(id);
      $('#eu').classList.add('comfoto');
    }
  }
  $('#meunome').textContent = p.nome;
  $('#titulo').textContent = n.titulo;
  $('#nv').style.setProperty('--k', ((p.xp - n.de) / (n.ate - n.de)) * 100 + '%');
  $('#perfil').title = `Nível ${n.n}, faltam ${n.ate - p.xp} XP`;
  $('#seq').replaceChildren(ico('fogo'), String(p.seq));
  $('#graos').replaceChildren(ico('grao'), String(p.graos));
  $('#gente').replaceChildren(
    ico('gente'),
    J.solo
      ? h('span', { className: 'so' }, 'Modo solo')
      : h('span', {}, String(gente.size), h('span', { className: 'so' }, ' aqui')),
  );
  $('#andar').textContent = eu.an ? 'Descer' : 'Subir';
  $('#btandar').title = escadaDe(eu.an).nome;
  $('#btandar').setAttribute('aria-label', escadaDe(eu.an).nome);
  $('#btandar').classList.toggle('cima', !eu.an);
  {
    const n = p.surp,
      b = $('#surpresa');
    b.hidden = !n || !!eu.foco;
    if (n) b.replaceChildren(ico('presente'), n > 1 ? `Abrir surpresa (${n})` : 'Abrir surpresa');
  }
  $('#missoes').replaceChildren(
    h('span', {}, 'Missões de hoje'),
    h(
      'span',
      { className: 'bolinhas', 'aria-label': `${p.missoes.filter(m => m.feita).length} de 3` },
      p.missoes.map(m => h('i', { className: m.feita ? 'sim' : '' })),
    ),
  );
  passo();
}
/** O cartão que diz o que fazer agora. */
interface Sugestao {
  id: string;
  t: string;
  d: string;
  b?: string;
  f?: () => void;
  zona?: Zona | null;
}
/** Missões de tempo: para elas o cartão já sugere estudar. */
const DE_TEMPO = ['m15', 'm25', 'm40'],
  ONDE: Record<string, PainelSimples> = { lic: 'trilhas', rod: 'roda', des: 'trilhas', caf: 'cardapio' };
function passo(): void {
  if (!meuPerfil || !eu) return;
  const p = meuPerfil,
    an = eu.an,
    z = (id: PainelSimples): Zona => ZONAS.find(q => painelDe(q) === id && q.an === an) ?? zonaDe(id);
  let s: Sugestao | null = null;
  proximaZona = null;
  const falta = p.missoes.find(m => !m.feita && !DE_TEMPO.includes(m.id));
  if (roda) s = null;
  else if (pe(p).pronto && !eu.foco)
    s = {
      id: 'pe',
      t: 'Seu café amadureceu',
      d: 'O pé está carregado. É só colher.',
      b: 'Colher',
      f: () => manda('colhe'),
    };
  else if (!p.checkin)
    s = {
      id: 'c',
      t: 'Pronto para estudar?',
      d: 'Escolha o assunto e o tempo. A mesa e o relógio são por conta da casa.',
      b: 'Estudar',
      f: () => paineis.abre('estudar'),
    };
  else if (eu.foco) s = null;
  else if (p.hoje.min < p.checkin.meta)
    s = {
      id: 's',
      t: p.hoje.min ? `Faltam ${p.checkin.meta - p.hoje.min} minutos` : 'Hora de começar',
      d: p.checkin.obj || `Meta de hoje: ${p.checkin.meta} min de ${TEMAS[p.checkin.tema].toLowerCase()}.`,
      b: p.hoje.min ? 'Continuar' : 'Estudar',
      f: () => paineis.abre('estudar'),
    };
  else if (falta) {
    const alvo = ONDE[falta.id],
      lugar = alvo ? z(alvo) : null;
    s = {
      id: falta.id,
      t: falta.nome,
      d: 'Missão de hoje, vale 15 grãos.',
      b: falta.id === 'fal' ? 'Abrir o chat' : falta.id === 'dia' ? 'Estudar mais um pouco' : 'Ir até lá',
      f:
        falta.id === 'fal'
          ? () => $('#fala').focus()
          : falta.id === 'dia'
            ? () => paineis.abre('estudar')
            : falta.id === 'des'
              ? () => vaiPara(z('trilhas').x, z('trilhas').z, () => paineis.abre('desafio'), z('trilhas').an)
              : () => {
                  if (lugar) vaiZona(lugar);
                },
      zona: lugar,
    };
  } else s = { id: 'ok', t: 'Dia completo', d: `Volte amanhã para fazer ${p.seq + 1} dias seguidos.` };
  proximaZona = s?.zona ?? null;
  const ch = JSON.stringify([s?.t, s?.d]);
  if (ch !== ultimoPasso) {
    ultimoPasso = ch;
    recheia($('#passo'), s && [h('b', {}, s.t), h('p', {}, s.d), s.b && s.f && h('button', { onclick: s.f }, s.b)]);
  }
  $('#missoes').hidden = !!roda || !!eu.foco;
}
function mudaAcoes(): void {
  if (!eu) return;
  const b = (i: Icone, t: string, f: () => void, c = '') =>
      h('button', { className: c, onclick: f, title: t, 'aria-label': t }, ico(i), h('span', { className: 'rot' }, t)),
    e = (i: Icone, t: string, k: Emote) =>
      h('button', { onclick: () => manda('emote', { e: k }), title: t, 'aria-label': t }, ico(i));
  recheia($('#acoes'), [
    !eu.foco && b('foco', 'Estudar', () => paineis.abre('estudar'), 'principal'),
    eu.foco && b('livro', 'Trilhas', () => paineis.abre('trilhas'), 'principal'),
    eu.s >= 0 ? b('cadeira', 'Levantar', levanta) : b('cadeira', 'Sentar', () => sentaPerto(cadeiraLivre())),
    e('mao', 'Acenar (1)', 'acenar'),
    e('riso', 'Rir (2)', 'rir'),
    e('palmas', 'Aplaudir (3)', 'palmas'),
    e('danca', 'Dançar (4)', 'dancar'),
  ]);
}
// quem está no outro andar recebe o convite, mas não as perguntas
const quizLonge = (): boolean => !!roda && roda.fase !== 'chamada' && eu?.an !== zonaRoda.an;
function mudaRoda(r: RodaVista | null): void {
  const antes = roda;
  roda = r;
  const q = $('#quiz'),
    rz = zonaRoda;
  if (!r) {
    q.hidden = true;
    C.acende('nada');
    if (antes) hud();
    return;
  }
  q.hidden = quizLonge();
  const longe = !eu || eu.an !== rz.an || Math.hypot(eu.x - rz.x, eu.z - rz.z) > 5;
  C.acende(r.fase === 'resposta' ? 'certa' : 'todos', r.certa);
  if (r.fase === 'pergunta' && !q.hidden) som.toca('clique');
  const tempo = h('div', { className: 'tempo' }, h('i'));
  let corpo: Filho[] = [];
  if (r.fase === 'chamada')
    corpo.push(
      h('h2', {}, r.por === J.perfil.nome ? 'Chamando a turma' : `${r.por} chamou uma Roda de Perguntas na biblioteca`),
      h('p', {}, 'Cinco perguntas. Responda andando até um dos tapetes coloridos.'),
      longe && h('button', { className: 'principal', onclick: () => vaiPara(rz.x, rz.z, null, rz.an) }, 'Quero jogar'),
    );
  if (r.p)
    corpo.push(
      h('small', {}, `Pergunta ${r.i + 1} de ${r.n}`),
      h('h2', {}, r.p.p),
      h(
        'div',
        { className: 'op' },
        r.p.o.map((o, i) => {
          const tp = TAPETES[i]!;
          return h(
            'button',
            {
              style: `--c:${tp.cor}`,
              className: r.fase === 'resposta' ? (i === r.certa ? 'certa' : 'fraca') : '',
              disabled: r.fase !== 'pergunta',
              onclick: () => vaiPara(tp.x + Math.random() * 0.8 - 0.4, tp.z + Math.random() * 0.8 - 0.4, null, rz.an),
            },
            h('b', {}, tp.letra),
            h('span', {}, o),
          );
        }),
      ),
      r.fase === 'resposta' && h('p', {}, r.x),
    );
  if (r.fase === 'podio') {
    corpo = [
      h('h2', {}, 'Fim da roda'),
      r.pontos.length
        ? h(
            'ol',
            {},
            r.pontos.map(p => h('li', {}, h('b', {}, p.nome), ` ${p.pts} pontos`)),
          )
        : h('p', {}, 'Ninguém pisou nos tapetes desta vez.'),
    ];
    if (r.pontos[0]) {
      const g = gente.get(r.pontos[0].id);
      if (g) festa(g, 1.7, 30);
    }
  }
  recheia(q, tempo, corpo);
  passo();
}
function animaRoda(): void {
  if (!roda || !eu || !net) return;
  const k = Math.max(0, Math.min(1, (roda.ate - net.agora()) / (roda.ate - roda.ini))),
    i = procura('#quiz .tempo i');
  if (i) i.style.width = k * 100 + '%';
  if (roda.fase === 'pergunta') {
    const t = eu.s >= 0 ? -1 : tapeteEm(eu.x, eu.z, eu.an);
    [...document.querySelectorAll('#quiz .op button')].forEach((b, n) => b.classList.toggle('aqui', n === t));
  }
}

// ---------- entrada ----------
function previa(av: Avatar | null, salvou = false): void {
  if (modo === 'entrada') {
    prev?.veste(avatar, {});
    return;
  }
  if (!eu) return;
  if (av) {
    eu.p.veste(av, eu.usa);
    provando = true;
  } else if (provando) {
    provando = false;
    if (!salvou) eu.p.veste(eu.av, eu.usa);
  }
}
function telaEntrada(achado: Servidor | { espera: Promise<Servidor | null> }, recado: string): void {
  const espera = 'espera' in achado ? achado.espera : null,
    campoNome = $<HTMLInputElement>('#nome'),
    campoCodigo = $<HTMLInputElement>('#codigo'),
    entrar = $<HTMLButtonElement>('#entrar');
  let servidor = 'espera' in achado ? null : achado.url,
    pronto = !espera,
    querendo = false; // o servidor pode estar acordando enquanto a pessoa escolhe quem vai ser
  const salvo = guarda.le<Partial<Avatar> | null>('av', null);
  avatar = salvo ? arrumaAvatar(salvo.p) : sorteiaAvatar();
  campoNome.value = guarda.le('nome', '');
  escolhe = () => {
    // a tela de escolher o personagem: só na primeira vez, ou se algo impedir a entrada direta
    if (!$('#entrada').hidden || modo === 'jogo') return;
    document.body.classList.remove('carregando');
    prev = new Pessoa(avatar, {});
    C.retrato(prev);
    const c = criador(avatar, () => {
      previa(null);
      void prev?.pronta?.then(() => prev?.emote('acenar'));
    });
    $('#opcoes').replaceChildren(c.cx);
    $('#sortear').onclick = () => c.sorteia();
    $('#entrada').hidden = false;
    if (!toque) (comLogin ? entrar : campoNome).focus();
  };
  // com login, o nome vem do GitHub; sem login (rodando no seu computador ou sozinho), a pessoa escolhe
  comLogin = 'espera' in achado || achado.login;
  pinta = () => {
    const com = comLogin,
      c = com ? conta() : null;
    recheia(entrar, com && !c ? [ico('github'), 'Entrar com o GitHub'] : 'Entrar na cafeteria');
    $('#camponome').hidden = campoNome.disabled = com;
    $('#conta').hidden = !com;
    $('#conta').replaceChildren(
      ...(c
        ? [
            'Você entra como ',
            h('b', {}, c.login),
            '. ',
            h('button', { type: 'button', className: 'link', onclick: J.troca }, 'Usar outra conta'),
          ]
        : ['Seu nome aqui dentro é o seu usuário do GitHub. O jogo só lê o que já é público no seu perfil.']),
    );
    $('#sozinho').hidden = com;
    $('#tenho').textContent = com ? 'Jogar sozinho, sem conta' : 'Já tenho um código';
    $('#tenho').hidden = !com && (!!guarda.le('chave', '') || !$('#campocodigo').hidden);
  };
  pinta();
  if (recado) {
    $('#erro').textContent = recado;
    $('#erro').hidden = false;
  }
  $('#tenho').onclick = () => {
    if (comLogin) return sozinho();
    $('#campocodigo').hidden = false;
    $('#tenho').hidden = true;
    campoCodigo.focus();
  };
  const mostraEspera = setTimeout(() => {
      $('#acorda').hidden = pronto;
      if (!pronto && $('#entrada').hidden) {
        $('#carga p').textContent = 'A cafeteria está acordando, pode levar 1 minuto…';
        $('#semesperar').hidden = false;
      }
    }, 2500),
    acordou = (): void => {
      pronto = true;
      clearTimeout(mostraEspera);
      $('#acorda').hidden = $('#semesperar').hidden = true;
    };
  void espera?.then(s => {
    if (pronto) return;
    servidor = s?.url ?? null;
    comLogin = !!s?.login;
    acordou();
    pinta();
    if (!s) {
      $('#erro').textContent = 'A cafeteria não acordou agora. Dá para entrar sozinho e tentar de novo mais tarde.';
      $('#erro').hidden = false;
      entrar.textContent = 'Entrar sozinho';
      entrar.disabled = false;
      escolhe();
    } else if (querendo) entra();
  });
  function sozinho(): void {
    if (!$<HTMLFormElement>('#criar').reportValidity()) return;
    servidor = null;
    comLogin = false;
    acordou();
    som.abre();
    musica.liga();
    entra();
  }
  $('#semesperar').onclick = $('#sozinho').onclick = sozinho;
  $('#criar').onsubmit = e => {
    e.preventDefault();
    $('#erro').hidden = true;
    entrar.disabled = true;
    som.abre();
    musica.liga();
    if (pronto) return entra();
    querendo = true;
    entrar.textContent = 'Acordando a cafeteria…';
    $('#acorda').hidden = false;
  };
  function entra(): void {
    entrar.disabled = true;
    if (servidor && comLogin && !conta()) {
      guarda.poe('av', avatar);
      entrar.textContent = 'Abrindo o GitHub…';
      return vaiLogin(servidor);
    }
    entrar.textContent = 'Entrar na cafeteria';
    const cod = campoCodigo.value.trim();
    net?.fecha();
    J.servidor = servidor;
    net = conecta({
      servidor,
      oi: () => ({
        nome: (eu && guarda.le('nome', '')) || campoNome.value || conta()?.login || 'Dev',
        av: eu ? eu.av : avatar,
        passe: comLogin ? guarda.le('passe', '') : undefined,
        chave: cod && !eu ? cod : guarda.le('chave', ''),
        codigo: !!cod && !eu,
        copia: servidor && !(cod && !eu) ? (guarda.le<string | null>(ondeCopia(), null) ?? undefined) : undefined,
        numeros: servidor ? (guarda.le<string | null>('numeros', null) ?? undefined) : undefined,
      }),
      aoReceber: m => {
        try {
          (M[m.t] as ((m: Recado) => void) | undefined)?.(m); // cada recado cai na função com o mesmo nome
        } catch (x) {
          console.error(m.t, x);
        }
      },
      aoCair: n => {
        $('#rede').textContent = n > 2 ? 'Sem conexão com a cafeteria. Tentando de novo…' : 'Reconectando…';
        $('#rede').hidden = modo !== 'jogo';
        if (modo !== 'jogo') {
          $('#erro').textContent = 'Não consegui falar com a cafeteria. Tentando de novo…';
          $('#erro').hidden = false;
          escolhe();
        }
      },
    });
    J.solo = net.solo;
  }
  if (PREVIA) {
    comLogin = false;
    campoNome.value = 'Visitante';
    entra();
  } else if (!recado && salvo && (comLogin ? conta() : guarda.le('nome', ''))) {
    // o navegador só solta o som depois do primeiro toque
    const toca = (): void => {
      removeEventListener('pointerdown', toca);
      removeEventListener('keydown', toca);
      som.abre();
      if (!musica.tocando) musica.liga();
    };
    addEventListener('pointerdown', toca);
    addEventListener('keydown', toca);
    if (pronto) entra();
    else querendo = true;
  } else escolhe();
}

// ---------- controles ----------
/** O nome que flutua sobre o que dá para usar. k: a tecla E funciona agora. */
interface Etiqueta {
  t: string;
  em: Trio;
  f?: () => void;
  k?: boolean;
}
const GESTOS: Record<string, Emote> = { 1: 'acenar', 2: 'rir', 3: 'palmas', 4: 'dancar' };
function controles(): () => void {
  const cv = $<HTMLCanvasElement>('#mundo'),
    dedos = new Map<number, Par>();
  let ini: Trio | null = null,
    abre: Trio | null = null,
    mx = -1,
    my = -1,
    arr: { x: number; y: number; t: number; vx: number; vy: number } | null = null;
  const usa = (q: Alvo<Alguem> | null): void => {
    if (!q) return;
    querSentar = null;
    if (caminho?.escada || travado) return;
    if (q.telao) return paineis.abre('anuncio', q.telao);
    if (q.zona) return vaiZona(q.zona);
    if (q.assento !== undefined) return sentaPerto(q.assento);
    if (q.pessoa) {
      if (q.pessoa === eu) return paineis.abre('perfil');
      return manda('ver', { id: q.pessoa.id });
    }
    if (q.chao) {
      vaiPara(...q.chao);
      C.marca(...q.chao);
    }
  };
  cv.addEventListener('pointerdown', e => {
    if (modo !== 'jogo' || J.tour) return;
    comFoco()?.blur();
    cv.setPointerCapture(e.pointerId);
    dedos.set(e.pointerId, [e.clientX, e.clientY]);
    ini = dedos.size === 1 ? [e.clientX, e.clientY, e.button] : null;
    abre = arr = null;
  });
  // um dedo ou o mouse apertado arrasta a tela; dois dedos arrastam e aproximam
  cv.addEventListener('pointermove', e => {
    mx = e.clientX;
    my = e.clientY;
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, [mx, my]);
    if (dedos.size === 2) {
      const [a, b] = [...dedos.values()] as [Par, Par],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]),
        x = (a[0] + b[0]) / 2,
        y = (a[1] + b[1]) / 2;
      if (abre) {
        C.arrasta(x - abre[1], y - abre[2]);
        C.zoom(abre[0] / d, x, y);
      }
      abre = [d, x, y];
      return;
    }
    if (ini && Math.hypot(mx - ini[0], my - ini[1]) > (e.pointerType === 'mouse' ? 6 : 12)) {
      arr = { x: ini[0], y: ini[1], t: e.timeStamp, vx: 0, vy: 0 };
      ini = null;
      cv.style.cursor = 'grabbing';
    }
    if (arr) {
      const dx = mx - arr.x,
        dy = my - arr.y,
        dt = Math.max(1, e.timeStamp - arr.t) / 1000,
        k = Math.min(1, dt * 18);
      C.arrasta(dx, dy);
      arr.vx += (dx / dt - arr.vx) * k;
      arr.vy += (dy / dt - arr.vy) * k;
      arr.x = mx;
      arr.y = my;
      arr.t = e.timeStamp;
    }
  });
  const solta = (e: PointerEvent): void => {
    dedos.delete(e.pointerId);
    if (arr) {
      if (e.timeStamp - arr.t < 60) C.lanca(arr.vx, arr.vy);
      arr = null;
      cv.style.cursor = 'grab';
    }
    abre = null;
    if (ini && !ini[2] && e.type === 'pointerup' && eu) usa(C.pega(e.clientX, e.clientY, [...gente.values()]));
    ini = null;
  };
  cv.addEventListener('pointerup', solta);
  cv.addEventListener('pointercancel', solta);
  cv.addEventListener('pointerleave', () => {
    mx = -1;
  });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      if (modo !== 'jogo' || J.tour) return;
      const d = e.deltaY * (e.deltaMode ? 33 : 1);
      C.zoom(Math.exp(Math.max(-140, Math.min(140, d)) * (e.ctrlKey ? 0.008 : 0.0016)), e.clientX, e.clientY);
    },
    { passive: false },
  );
  addEventListener('keydown', e => {
    if (modo !== 'jogo') return;
    const k = e.key.toLowerCase();
    if (J.tour) return tour.tecla(k);
    if (relogio.cheia) {
      if (k === 'escape') relogio.fecha();
      return;
    }
    if (k === 'escape') {
      if (paineis.aberto) paineis.fecha();
      else comFoco()?.blur();
      return;
    }
    if (digitando() || e.ctrlKey || e.metaKey || e.altKey) return;
    const botao = /^(BUTTON|A)$/.test(comFoco()?.tagName ?? '');
    if (k === 'enter' && !botao) {
      e.preventDefault();
      $('#fala').focus();
      return;
    }
    if (k.startsWith('arrow')) e.preventDefault();
    teclas.add(k);
    if (e.repeat) return;
    if (k === 'e') perto?.f?.();
    if (k === '+' || k === '=') C.zoom(0.8);
    if (k === '-') C.zoom(1.25);
    if (k === 'c') C.centra();
    if (k === 'v') $('#btrua').click();
    const em = GESTOS[k];
    if (em) manda('emote', { e: em });
  });
  addEventListener('keyup', e => teclas.delete(e.key.toLowerCase()));
  addEventListener('blur', () => teclas.clear());
  $('#falar').onsubmit = e => {
    e.preventDefault();
    const f = $<HTMLInputElement>('#fala');
    if (f.value.trim()) {
      manda('chat', { m: f.value });
      f.value = '';
    } else f.blur();
  };
  $('#falar button').append(ico('envia'));
  $('#perfil').onclick = () => paineis.abre('perfil');
  $('#missoes').onclick = $('#valores').onclick = () => paineis.abre('hoje');
  $('#btajuda').textContent = '?';
  $('#btajuda').onclick = () => paineis.abre('ajuda');
  $('#btmusica').onclick = () => paineis.abre('vitrola');
  $('#surpresa').onclick = () => manda('abre');
  const botoes: [string, Icone, () => void][] = [
    ['btmais', 'mais', () => C.zoom(0.75)],
    ['btmenos', 'menos', () => C.zoom(1.33)],
    ['btcentro', 'mira', () => C.centra()],
    [
      'btrua',
      'rua',
      () => {
        if (C.cam.rua) C.centra();
        else C.rua();
      },
    ],
    [
      'btandar',
      'escada',
      () => {
        if (eu) vaiEscada();
      },
    ],
  ];
  for (const [id, i, f] of botoes) {
    $('#' + id).append(ico(i));
    $('#' + id).onclick = f;
  }
  let perto: Etiqueta | null = null,
    sob: Etiqueta | null = null,
    ult = '',
    cont = 0;
  return () => {
    // o que dá para fazer aqui, e a etiqueta de quem está sob o mouse
    if (!eu) return;
    const aqui = eu;
    if (++cont % 6 === 0) {
      perto = null;
      if (eu.s < 0 && !caminho && !travado && !paineis.aberto && !roda && !J.tour) {
        let d = 1.15;
        for (const z of ZONAS) {
          if (z.an !== eu.an) continue;
          const q = Math.hypot(z.x - eu.x, z.z - eu.z);
          if (q < (z.raio ?? 1.15) && q < d + (z.raio ?? 0)) {
            d = q;
            perto = {
              t: z.nome,
              em: z.alvo,
              f: () => {
                if (z.id === 'subir' || z.id === 'descer') return vaiEscada();
                olha(z.alvo[0], z.alvo[2]);
                abreZona(z);
              },
            };
          }
        }
        if (!perto) {
          let i = -1,
            d2 = 0.75;
          const oc = new Set([...gente.values()].map(g => g.s));
          ASSENTOS.forEach((a, k) => {
            if (a.an !== aqui.an) return;
            const q = Math.min(
              Math.hypot(a.sai[0] - aqui.x, a.sai[1] - aqui.z),
              Math.hypot(a.x - aqui.x, a.z - aqui.z),
            );
            if (q < d2 && !oc.has(k)) {
              d2 = q;
              i = k;
            }
          });
          const a = ASSENTOS[i];
          if (a) perto = { t: 'Sentar', em: [a.x, a.y + 1, a.z], f: () => sentaPerto(i) };
        }
      }
    }
    let et: Etiqueta | null = perto && { ...perto, k: true };
    if (!toque && !J.tour && mx >= 0 && !dedos.size && cont % 4 === 0) {
      const q = C.pega(mx, my, [...gente.values()]),
        lugar = q?.assento === undefined ? undefined : ASSENTOS[q.assento];
      sob = q?.telao
        ? {
            t:
              !q.telao.anuncio || q.telao.anuncio === CONVITE
                ? eDeDentro(q.telao.lugar)
                  ? 'Anuncie aqui'
                  : 'Anuncie neste telão'
                : 'Publicidade: ' + q.telao.anuncio.marca,
            em: q.telao.em,
          }
        : q?.zona
          ? { t: q.zona.nome, em: q.zona.alvo }
          : lugar && ![...gente.values()].some(g => g.s === q?.assento)
            ? { t: 'Sentar aqui', em: [lugar.x, lugar.y + 0.9, lugar.z] }
            : null;
      cv.style.cursor = q && !q.chao ? 'pointer' : 'grab';
    }
    if (mx < 0 || J.tour) sob = null;
    if (sob) et = sob.t === perto?.t ? et : sob;
    const el = $('#etiqueta');
    el.hidden = !et || (!!roda && !sob);
    if (et) {
      const ch = et.t + (et.k ? 1 : 0);
      if (ch !== ult) {
        ult = ch;
        el.replaceChildren(et.k && !toque ? h('kbd', {}, 'E') : '', et.t);
      }
      const [x, y] = C.naTela(...et.em);
      // o que está sob o mouse pode ter o topo fora da tela; a etiqueta fica abaixo dos botões
      el.style.transform = `translate(${x}px,${et === sob ? Math.max(y, 112) : y}px) translate(-50%,-100%)`;
    }
  };
}
function mostraMusica(f: Faixa | null): void {
  $('#btmusica').replaceChildren(ico('nota'), h('span', {}, f ? f.nome : 'Sem música'));
  $('#btmusica').setAttribute('aria-label', f ? `Música: ${f.nome}` : 'Sem música');
}

// ---------- laço ----------
async function comeca(): Promise<void> {
  const recado = voltaDoLogin();
  C = await criaCena($<HTMLCanvasElement>('#mundo'), k => {
    $('#carga i').style.width = k * 100 + '%';
  });
  const achado = await achaServidor();
  musica = criaMusica(() => net?.agora() ?? Date.now(), mostraMusica);
  paineis = criaPaineis(J);
  mostraMusica(null);
  relogio = criaRelogio(J, {
    eu: () => eu,
    agora: () => net?.agora() ?? Date.now(),
    estudando: () => [...gente.values()].filter(g => g.foco && !g.foco.pausa).length,
    mesa: () => {
      const m = eu ? ASSENTOS[eu.s]?.mesa : undefined;
      return [...gente.values()].filter(g => g !== eu && g.foco && !g.foco.pausa && ASSENTOS[g.s]?.mesa === m).length;
    },
  });
  tour = criaTour(J, C, comecar => {
    hud();
    if (comecar) paineis.abre('estudar', 15);
  });
  const atendente = new Pessoa({ p: 0 }, {}, BARISTA);
  C.cena.add(atendente.raiz);
  const etiqueta = controles();
  telaEntrada(achado, recado);
  let antes = performance.now(),
    hora = 0;
  const fixo = new URLSearchParams(location.search).get('hora');
  const quadro = (agora: number): void => {
    requestAnimationFrame(quadro);
    const dt = Math.min(0.05, (agora - antes) / 1000),
      t = agora / 1000;
    C.mede((agora - antes) / 1000);
    antes = agora;
    if ((hora -= dt) < 0) {
      hora = 20;
      const d = new Date();
      C.hora(fixo ? +fixo : d.getHours() + d.getMinutes() / 60);
    }
    if (J.telaCheia && eu) return relogio.atualiza(); // na tela de foco o café descansa, e o computador também
    animaBarista(atendente, dt, t);
    C.atualiza(dt, t);
    atendente.raiz.visible = modo === 'jogo' && !C.andar;
    if (modo === 'entrada') {
      if (prev) {
        prev.raiz.rotation.y = 0.18 + Math.sin(t * 0.5) * 0.3;
        prev.anima(dt, t, 0);
      }
    } else if (eu) {
      const lado = paineis.aberto && innerWidth > 820 ? $('#painel').offsetWidth / 2 : 0;
      desvio += (lado - desvio) * (1 - Math.exp(-7 * dt));
      C.cam.desvio = desvio;
      move(dt);
      for (const g of gente.values()) g.anda(dt, t);
      C.segue(eu.p.raiz.position.x, eu.p.raiz.position.y, eu.p.raiz.position.z, dt);
      $('#btcentro').hidden = !C.cam.solta;
      const lb = C.cam.rua ? 'Voltar ao café' : 'Ver a cidade',
        eb = $('#btrua span:not(.ico)');
      if (eb.textContent !== lb) eb.textContent = lb;
      $('#btrua').hidden = !C.cidade;
      etiqueta();
      relogio.atualiza();
      animaRoda();
      contaTeloes(dt);
      let a: Trio | null = null;
      if (J.tour) a = tour.alvo;
      else if (proximaZona && !caminho && !paineis.aberto) {
        if (proximaZona.an !== eu.an) {
          const e = escadaDe(eu.an).alvo;
          a = [e[0], e[1] + 0.2, e[2]];
        } else if (Math.hypot(proximaZona.x - eu.x, proximaZona.z - eu.z) > 1.3)
          a = [proximaZona.alvo[0], proximaZona.alvo[1] + 0.2, proximaZona.alvo[2]];
      }
      const pino = $('#pino');
      pino.hidden = !a;
      if (a) {
        const [x, y] = C.naTela(a[0], a[1], a[2]);
        pino.style.transform = `translate(${x}px,${y - 6 - Math.abs(Math.sin(t * 2.6)) * 7}px)`;
      }
    }
    C.desenha();
  };
  requestAnimationFrame(quadro);
  if (new URLSearchParams(location.search).has('teste'))
    Object.assign(globalThis, {
      CAFE: {
        C,
        J,
        gente,
        get eu() {
          return eu;
        },
        get net() {
          return net;
        },
        vaiPara,
        vaiZona,
        vaiEscada,
        sentaPerto,
        paineis,
        ZONAS,
        barista,
        relogio,
        tour,
      },
    });
}
comeca().catch(e => {
  console.error(e);
  $('#carga p').textContent =
    'Não deu para abrir a cafeteria. Seu navegador precisa de WebGL. Recarregue a página para tentar de novo.';
});
