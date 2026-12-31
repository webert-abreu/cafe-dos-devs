// As pessoas: modelos de proporção humana (Microsoft Rocketbox), com movimentos capturados de gente de verdade.
// Cada uma guarda o próprio esqueleto e a própria luz; malha, texturas e movimentos são compartilhados.
import * as THREE from 'three';
import { material, luzEm, novaLuz, type Luz3, type Uniforme } from './luz.js';
import { pincel } from './base.js';
import type { Assento } from './planta.js';
import type { Avatar, Emote, Trio, Usa } from './tipos.js';
import { pacote, textura } from './pacote.js';
import { geoXicara, livroAberto, notebook, enfeite, vapor } from './objetos.js';
import { ELENCO } from './regras.js';

type Lado = 'L' | 'R';
type Quatro = [number, number, number, number];
/** Um osso no arquivo: nome, pai (-1 é a raiz), posição, giro, escala e a posição de descanso ao contrário. */
interface Osso {
  n: string;
  p: number;
  t: Trio;
  q: Quatro;
  s: Trio;
  inv: number[];
}
interface CabecaDaPessoa {
  mx: number;
  ub: number;
  ue: number;
  bind: number[];
  base: number[];
  raiz: Omit<Osso, 'p' | 'inv'>;
  ossos: Osso[];
  partes: { nome: string; ini: number; n: number; corte: number }[];
}
interface CabecaDosMovimentos {
  ossos: string[];
  passada: number;
  clipes: Record<string, { fr: number; fps: number; q: number; p: number }>;
}
/** Um movimento gravado: giros de todos os ossos e a posição do quadril, quadro a quadro. */
interface Clipe {
  fr: number;
  fps: number;
  q: Int16Array;
  p: Float32Array;
  n: number;
  volta: boolean;
}
interface Movimentos {
  ossos: string[];
  nb: number;
  cima: Uint8Array;
  passada: number;
  clipes: Record<string, Clipe>;
}
interface Modelo {
  cab: CabecaDaPessoa;
  geo: THREE.BufferGeometry;
  mapas: THREE.Texture[];
  mov: Movimentos;
  laco: THREE.Matrix4;
  inversas: THREE.Matrix4[];
}
/** O corpo montado de uma pessoa, depois que o modelo chega. */
interface Corpo {
  g: THREE.Group;
  m: Modelo;
  malha: THREE.SkinnedMesh<THREE.BufferGeometry, THREE.ShaderMaterial[]>;
  bip: THREE.Bone;
  ossos: Record<string, THREE.Bone>;
  /** os ossos na ordem dos movimentos */
  lista: (THREE.Bone | undefined)[];
  /** giros e quadril de agora, e os de quando o movimento trocou (para misturar) */
  Q: Float32Array;
  P: Float32Array;
  de: Float32Array;
  dP: Float32Array;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  modelos = new Map<string, Promise<Modelo>>(),
  movimentos: Partial<Record<'f' | 'm', Promise<Movimentos>>> = {},
  UMA_VEZ = new Set(['acenar', 'rir', 'palmas']),
  DURA: Record<Emote, number> = { acenar: 4, rir: 6, palmas: 5, dancar: 9 };
export const BARISTA = 'Female_Adult_13';

async function carregaMovimentos(g: 'f' | 'm'): Promise<Movimentos> {
  const { cab, le } = await pacote<CabecaDosMovimentos>(`gente/anim_${g}.bin`),
    q = le('q', Int16Array),
    p = le('p', Float32Array),
    nb = cab.ossos.length;
  const cima = Uint8Array.from(cab.ossos, o => +/Spine1|Spine2|Neck|Head|Clavicle|Arm|Hand|Finger/.test(o));
  return {
    ossos: cab.ossos,
    nb,
    cima,
    passada: cab.passada,
    clipes: Object.fromEntries(
      Object.entries(cab.clipes).map(([k, c]) => [
        k,
        {
          ...c,
          q: q.subarray(c.q, c.q + c.fr * nb * 4),
          p: p.subarray(c.p, c.p + c.fr * 3),
          n: k === 'andar' ? c.fr - 1 : c.fr,
          volta: !UMA_VEZ.has(k),
        },
      ]),
    ),
  };
}
export function carrega(id: string): Promise<Modelo> {
  const ja = modelos.get(id);
  if (ja) return ja;
  const novo = (async (): Promise<Modelo> => {
    const g = id[0] === 'F' ? 'f' : 'm',
      [{ cab, le }, mov] = await Promise.all([
        pacote<CabecaDaPessoa>(`gente/${id}.bin`),
        (movimentos[g] ??= carregaMovimentos(g)),
      ]);
    const geo = new THREE.BufferGeometry(),
      at = (n: string, a: THREE.TypedArray, t: number, norm = false) =>
        geo.setAttribute(n, new THREE.BufferAttribute(a, t, norm)),
      cru = le('uv', Uint16Array),
      uv = new Float32Array(cru.length);
    for (let i = 0; i < cru.length; i++) uv[i] = cab.ub + (cru[i]! / 65535) * cab.ue;
    at('position', le('pos', Int16Array), 4, true);
    at('normal', le('nor', Int8Array), 4, true);
    at('uv', uv, 2);
    at('skinIndex', le('jo', Uint8Array), 4);
    at('skinWeight', le('we', Uint8Array), 4, true);
    geo.setIndex(new THREE.BufferAttribute(le('ind', Uint16Array), 1));
    cab.partes.forEach((p, i) => geo.addGroup(p.ini, p.n, i));
    const mapas = await Promise.all(cab.partes.map((_, i) => textura(le('img' + i, Uint8Array<ArrayBuffer>))));
    return {
      cab,
      geo,
      mapas,
      mov,
      laco: new THREE.Matrix4().fromArray(cab.bind).multiply(new THREE.Matrix4().makeScale(cab.mx, cab.mx, cab.mx)),
      inversas: cab.ossos.map(o => new THREE.Matrix4().fromArray(o.inv)),
    };
  })().catch(e => {
    modelos.delete(id);
    throw e;
  });
  modelos.set(id, novo);
  return novo;
}

let geoSombra: THREE.PlaneGeometry | undefined, texSombra: THREE.CanvasTexture | undefined;
function sombraDePe(): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  if (!texSombra || !geoSombra) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = pincel(c),
      d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    d.addColorStop(0, 'rgba(0,0,0,.78)');
    d.addColorStop(0.35, 'rgba(0,0,0,.42)');
    d.addColorStop(0.7, 'rgba(0,0,0,.12)');
    d.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = d;
    g.fillRect(0, 0, 64, 64);
    texSombra = new THREE.CanvasTexture(c);
    geoSombra = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  }
  const m = new THREE.Mesh(
    geoSombra,
    new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false }),
  );
  m.scale.set(0.95, 1, 0.8);
  m.position.y = 0.012;
  m.renderOrder = 1;
  return m;
}

const a = V(),
  b = V(),
  c = V(),
  eixo = V(),
  mira = V(),
  polo = V(),
  cot = V(),
  fimB = V(),
  v1 = V(),
  v2 = V(),
  q1 = new THREE.Quaternion(),
  q2 = new THREE.Quaternion(),
  q3 = new THREE.Quaternion(),
  gA = new THREE.Quaternion(),
  gB = new THREE.Quaternion(),
  T1 = V(),
  T2 = V(),
  T3 = V();
const suave = (k: number) => k * k * (3 - 2 * k),
  entre = (k: number, x: number, y: number) => Math.min(y, Math.max(x, k));

export class Pessoa {
  readonly raiz = new THREE.Group();
  readonly sombra = sombraDePe();
  readonly L: Uniforme<Luz3> = novaLuz();
  /** termina quando o modelo está na tela (ou falhou) */
  pronta: Promise<void> | null = null;
  /** mexe as mãos no balcão */
  trabalha = false;
  /** usa a luz que alguém escolheu, em vez da luz da sala */
  luzFixa = false;
  senta = 0;
  private readonly fixo: string | undefined;
  private id = '';
  private usa: Usa = {};
  private morta = false;
  private corpo: Corpo | null = null;
  private assento: Assento | null = null;
  private estuda = false;
  private e: Emote | null = null;
  private et = 0;
  private quando = 0;
  private fase = Math.random() * 100;
  private pose = Math.random() < 0.5 ? 'sentado' : 'respira';
  private note: THREE.Group | null = null;
  private noteQue: 'livro' | 'note' | null = null;
  private vira: ((k: number) => void) | null = null;
  private xic: THREE.Mesh | null = null;
  private louca: THREE.ShaderMaterial | null = null;
  private enf: THREE.Object3D | null = null;
  private enfId: string | null = null;
  private gole = 4 + Math.random() * 8;
  private digita = 0;
  private forca: Record<Lado, number> = { L: 0, R: 0 };
  private alvos: Record<Lado, THREE.Vector3> = { L: V(), R: V() };
  private nome = 'parado';
  private tc = Math.random() * 3;
  private mist = 1;
  private dura = 1;
  private ybase = 0;
  constructor(av: Partial<Avatar>, usa: Usa = {}, idFixo?: string) {
    this.fixo = idFixo;
    this.raiz.add(this.sombra);
    this.veste(av, usa);
  }
  veste(av: Partial<Avatar>, usa: Usa = {}): void {
    this.usa = usa;
    const id = this.fixo ?? ELENCO[av.p ?? 0]?.id ?? ELENCO[0]!.id;
    if (id !== this.id) {
      this.id = id;
      this.pronta = carrega(id)
        .then(m => {
          if (this.id === id && !this.morta) this.monta(m);
        })
        .catch(e => console.warn('personagem', id, e));
    }
    this.mostraEnfeite();
  }
  private monta(m: Modelo): void {
    this.tira();
    const base = new THREE.Group(),
      r = m.cab.raiz,
      bip = new THREE.Bone();
    const veste = (b: THREE.Bone, o: Omit<Osso, 'p' | 'inv'>) => {
      b.name = o.n;
      b.position.fromArray(o.t);
      b.quaternion.fromArray(o.q);
      b.scale.fromArray(o.s);
      return b;
    };
    veste(bip, r);
    const lista = m.cab.ossos.map(o => veste(new THREE.Bone(), o));
    m.cab.ossos.forEach((o, i) => (lista[o.p] ?? bip).add(lista[i]!));
    const ossos = Object.fromEntries([bip, ...lista].map(o => [o.name, o]));
    base.matrixAutoUpdate = false;
    base.matrix.fromArray(m.cab.base);
    base.add(bip);
    const g = new THREE.Group();
    g.scale.setScalar(0.01);
    g.add(base);
    const BRILHO: Record<string, number> = { body: 0.05, head: 0.16, opacity: 0.04 },
      mats = m.cab.partes.map((p, i) =>
        material({
          mapa: m.mapas[i],
          corte: p.corte,
          brilho: BRILHO[p.nome] ?? 0.2,
          lados: p.corte ? THREE.DoubleSide : THREE.FrontSide,
          L: this.L,
        }),
      );
    const malha = new THREE.SkinnedMesh(m.geo, mats);
    malha.frustumCulled = false;
    malha.bind(new THREE.Skeleton(lista, m.inversas), m.laco);
    g.add(malha);
    this.raiz.add(g);
    const nb = m.mov.nb;
    this.corpo = {
      g,
      m,
      malha,
      bip,
      ossos,
      lista: m.mov.ossos.map(n => ossos[n]),
      Q: new Float32Array(nb * 4),
      P: new Float32Array(3),
      de: new Float32Array(nb * 4),
      dP: new Float32Array(3),
    };
    this.mist = 1;
    this.anima(0, 0, 0);
  }
  private tira(): void {
    const c = this.corpo;
    if (!c) return;
    c.g.removeFromParent();
    c.malha.skeleton.dispose();
    c.malha.material.forEach(m => m.dispose());
    this.corpo = null;
  }

  // ---------- movimentos ----------
  private toca(nome: string, mistura = 0.35) {
    if (this.nome === nome && !UMA_VEZ.has(nome)) return;
    const c = this.corpo;
    if (c) {
      c.de.set(c.Q);
      c.dP.set(c.P);
    }
    this.nome = nome;
    this.mist = 0;
    this.dura = mistura;
    this.tc = UMA_VEZ.has(nome) || nome === 'andar' ? 0 : Math.random() * 6;
  }
  private _quadro(corpo: Corpo, clipe: Clipe, t: number, peso: number, mascara?: Uint8Array) {
    const { nb } = corpo.m.mov,
      { Q, P } = corpo,
      N = clipe.n;
    let f = t * clipe.fps;
    f = clipe.volta ? f % N : Math.min(f, N - 1.001);
    const i = f | 0,
      j = clipe.volta ? (i + 1) % clipe.fr : Math.min(i + 1, N - 1),
      u = f - i,
      q = clipe.q,
      A = i * nb * 4,
      B = j * nb * 4;
    for (let k = 0; k < nb; k++) {
      if (mascara && !mascara[k]) continue;
      const o = k * 4;
      let x = q[A + o]!,
        y = q[A + o + 1]!,
        z = q[A + o + 2]!,
        w = q[A + o + 3]!,
        X = q[B + o]!,
        Y = q[B + o + 1]!,
        Z = q[B + o + 2]!,
        W = q[B + o + 3]!,
        s = x * X + y * Y + z * Z + w * W < 0 ? -u : u;
      const r = 1 - u;
      x = (x * r + X * s) / 32767;
      y = (y * r + Y * s) / 32767;
      z = (z * r + Z * s) / 32767;
      w = (w * r + W * s) / 32767;
      if (peso < 1) {
        const s2 = x * Q[o]! + y * Q[o + 1]! + z * Q[o + 2]! + w * Q[o + 3]! < 0 ? -peso : peso,
          r2 = 1 - peso;
        x = Q[o]! * r2 + x * s2;
        y = Q[o + 1]! * r2 + y * s2;
        z = Q[o + 2]! * r2 + z * s2;
        w = Q[o + 3]! * r2 + w * s2;
      }
      const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w || 1);
      Q[o] = x * l;
      Q[o + 1] = y * l;
      Q[o + 2] = z * l;
      Q[o + 3] = w * l;
    }
    if (!mascara)
      for (let e = 0; e < 3; e++) {
        const p = clipe.p[i * 3 + e]! * (1 - u) + clipe.p[j * 3 + e]! * u;
        P[e] = P[e]! * (1 - peso) + p * peso;
      }
  }
  emote(e: Emote): void {
    this.e = e;
    this.et = 0;
    if (this.assento) this.e = e === 'dancar' ? 'palmas' : e;
    else this.toca(e, 0.3);
  }

  // leva a mão até um ponto: ombro e cotovelo acompanham
  private _braco(corpo: Corpo, lado: Lado, alvo: THREE.Vector3, forca: number) {
    const s = corpo.ossos[`Bip01_${lado}_UpperArm`],
      e = corpo.ossos[`Bip01_${lado}_Forearm`],
      m = corpo.ossos[`Bip01_${lado}_Hand`];
    if (!s || !e || !m) return;
    gA.copy(s.quaternion);
    gB.copy(e.quaternion);
    a.setFromMatrixPosition(s.matrixWorld);
    b.setFromMatrixPosition(e.matrixWorld);
    c.setFromMatrixPosition(m.matrixWorld);
    const l1 = a.distanceTo(b),
      l2 = b.distanceTo(c);
    mira.copy(alvo).sub(a);
    const d = Math.min(mira.length(), (l1 + l2) * 0.985);
    mira.normalize();
    polo
      .set(lado === 'L' ? 0.55 : -0.55, -1, -0.15)
      .applyQuaternion(this.raiz.quaternion)
      .normalize();
    eixo.copy(polo).addScaledVector(mira, -polo.dot(mira)).normalize();
    const cos = entre((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1),
      sen = Math.sqrt(1 - cos * cos);
    cot
      .copy(a)
      .addScaledVector(mira, cos * l1)
      .addScaledVector(eixo, sen * l1);
    this._gira(s, a, b, cot);
    b.setFromMatrixPosition(e.matrixWorld);
    c.setFromMatrixPosition(m.matrixWorld);
    this._gira(e, b, c, fimB.copy(a).addScaledVector(mira, d));
    s.quaternion.copy(gA.slerp(s.quaternion, forca));
    e.quaternion.copy(gB.slerp(e.quaternion, forca));
    s.updateMatrixWorld(true);
  }
  private _gira(o: THREE.Bone, de: THREE.Vector3, ate: THREE.Vector3, alvo: THREE.Vector3) {
    q1.setFromUnitVectors(v1.copy(ate).sub(de).normalize(), v2.copy(alvo).sub(de).normalize());
    o.getWorldQuaternion(q2).premultiply(q1);
    o.parent?.getWorldQuaternion(q3).invert();
    o.quaternion.copy(q3.multiply(q2));
    o.updateMatrixWorld(true);
  }

  // ---------- lugar, notebook, xícara e enfeite ----------
  sentaEm(s: Assento | null): void {
    this.assento = s;
    this.e = null;
    if (!s) {
      this.mostraEstudo(false);
      this.toca('parado', 0.5);
    } else this.toca(this.jeito(s), 0.6);
    this.arruma();
    this.mostraEnfeite();
  }
  private jeito(s: Assento): string {
    return s.colo ? 'respira' : this.pose;
  } // no estofado, uma postura quieta: a outra se debruça e parece agoniada
  /** A altura do assento, para o nome ficar logo acima da cabeça. */
  alt(): number {
    return this.assento?.y ?? 0;
  }
  private lugar(s: Assento, que: 'note' | 'xic' | 'enf', v: THREE.Vector3): THREE.Vector3 {
    const y = s.colo ? 0.66 : s.mesaY;
    return que === 'note'
      ? s.colo
        ? v.set(0, 0.95, 0.4)
        : v.set(0, y, s.frente + 0.02)
      : que === 'xic'
        ? s.colo
          ? v.set(-0.2, 0.7, 0.34)
          : v.set(-0.27, y, s.frente - 0.02)
        : v.set(0.29, y, s.frente + 0.12);
  }
  private arruma(): void {
    const s = this.assento;
    if (this.note) {
      this.note.visible = !!s && this.estuda;
      if (s) this.lugar(s, 'note', this.note.position);
    }
    if (this.xic && s) this.lugar(s, 'xic', this.xic.position);
    if (this.enf && s) this.lugar(s, 'enf', this.enf.position);
  }
  // na mesa a pessoa usa o notebook; no sofá e na poltrona, lê um livro
  mostraEstudo(on: boolean): void {
    this.estuda = on;
    const que = this.assento?.colo ? 'livro' : 'note';
    if (on && this.noteQue !== que) {
      this.note?.removeFromParent();
      this.noteQue = que;
      if (que === 'livro') {
        const l = livroAberto(this.L);
        this.note = l.g;
        this.vira = l.vira;
      } else {
        this.note = notebook(this.L);
        this.vira = null;
      }
      this.raiz.add(this.note);
    }
    if (this.assento && this.nome !== this.jeito(this.assento)) this.toca(this.jeito(this.assento), 0.8);
    this.arruma();
  }
  daXicara(id: string | null): void {
    this.xic?.removeFromParent();
    this.xic = null;
    if (id) {
      this.xic = new THREE.Mesh(geoXicara(id), (this.louca ??= material({ cores: true, brilho: 0.9, L: this.L })));
      this.raiz.add(this.xic);
      this.gole = 1.5;
    }
    this.arruma();
  }
  private mostraEnfeite(): void {
    const id = (this.assento && !this.assento.colo && this.usa.mesa) || null;
    if (id === this.enfId) return;
    this.enfId = id;
    this.enf?.removeFromParent();
    this.enf = null;
    if (id)
      enfeite(id, this.L)
        .then(m => {
          if (this.enfId !== id || this.morta) return;
          this.enf = m;
          this.raiz.add(m);
          this.arruma();
        })
        .catch(() => {});
  }

  /** Um passo da animação. vel: a velocidade com que a pessoa anda. */
  anima(dt: number, t: number, vel: number): void {
    const c = this.corpo;
    if (!c) return;
    const s = this.assento,
      mv = c.m.mov,
      R = this.raiz;
    this.senta += ((s ? 1 : 0) - this.senta) * (1 - Math.exp(-7 * dt));
    c.g.position.y = this.ybase = s ? s.y * this.senta : this.ybase * Math.exp(-7 * dt);
    this.sombra.scale.set(s ? 1.15 : 0.95, 1, s ? 1.15 : 0.8);
    this.sombra.position.z = s ? 0.16 : 0.02;
    // qual movimento
    if (!s) {
      if (vel > 0.25) {
        this.e = null;
        this.toca('andar', 0.2);
      } else if (this.e) {
        this.et += dt;
        if (this.et > DURA[this.e]) this.e = null;
      }
      if (vel <= 0.25 && !this.e && this.nome !== 'parado') this.toca('parado', 0.35);
    } else if (this.e && (this.et += dt) > DURA[this.e]) this.e = null;
    const cl = mv.clipes[this.nome] ?? mv.clipes.parado;
    if (!cl) return;
    this.tc += dt * (this.nome === 'andar' ? entre(vel / (mv.passada || 1.3), 0.5, 2.2) : 1);
    this.mist = Math.min(1, this.mist + dt / this.dura);
    if (this.mist < 1) {
      c.Q.set(c.de);
      c.P.set(c.dP);
    }
    this._quadro(c, cl, this.tc, this.mist < 1 ? suave(this.mist) : 1);
    const gesto = s && this.e ? mv.clipes[this.e] : undefined;
    if (gesto && this.e)
      this._quadro(c, gesto, this.et, suave(Math.min(1, this.et / 0.4, (DURA[this.e] - this.et) / 0.5)), mv.cima);
    for (let i = 0, Q = c.Q; i < mv.nb; i++)
      c.lista[i]?.quaternion.set(Q[i * 4]!, Q[i * 4 + 1]!, Q[i * 4 + 2]!, Q[i * 4 + 3]!);
    c.bip.position.fromArray(c.P);
    // luz do canto onde a pessoa está
    if ((this.quando -= dt) < 0 && !this.luzFixa) {
      this.quando = 0.12;
      luzEm(R.position.x, 1.2, R.position.z, this.L.value);
      const y = this.L.value;
      this.sombra.material.opacity = entre(0.45 + (y[0].x + y[1].x) * 0.5, 0.5, 1);
    }
    this.maos(c, dt, t);
  }
  // as mãos: teclado, xícara na mesa, xícara na mão, trabalho no balcão
  private maos(corpo: Corpo, dt: number, t: number): void {
    const s = this.assento,
      R = this.raiz,
      quer: Record<Lado, number> = { L: 0, R: 0 },
      A = this.alvos;
    let bebe = 0;
    const mundo = (v: THREE.Vector3, x: number, y: number, z: number) => R.localToWorld(v.set(x, y, z));
    R.updateMatrixWorld(true);
    const le = !!s?.colo && this.estuda;
    if (le && !this.e && this.note) {
      // segura o livro pelos lados e de vez em quando vira a página
      const n = this.note.position,
        v = (t * 0.11 + this.fase) % 1,
        vira = v < 0.09 ? Math.sin((v / 0.09) * Math.PI) : 0;
      this.digita = 0;
      quer.L = quer.R = 1;
      mundo(A.L, n.x + 0.19, n.y - 0.015, n.z - 0.06);
      mundo(A.R, n.x - 0.19 + vira * 0.2, n.y - 0.015 + vira * 0.1, n.z - 0.06 - vira * 0.06);
      this.vira?.(v < 0.09 ? v / 0.09 : 0);
    }
    if (s && this.estuda && !le && !this.e && this.note) {
      const n = this.note.position,
        d = (this.digita = Math.sin(t * 0.7 + this.fase) + Math.sin(t * 1.9 + this.fase * 2) > -0.7 ? 1 : 0);
      for (const [l, x, f] of [
        ['L', 0.085, 0],
        ['R', -0.085, 2.1],
      ] as const) {
        quer[l] = 1;
        mundo(
          A[l],
          n.x + x + Math.sin(t * 5.3 + f) * 0.012 * d,
          n.y + 0.075 + Math.max(0, Math.sin(t * 13 + f)) * 0.012 * d,
          n.z - 0.13 + Math.sin(t * 4.1 + f) * 0.008 * d,
        );
      }
    }
    if (this.trabalha)
      for (const [l, x, f] of [
        ['L', 0.15, 0],
        ['R', -0.15, 2],
      ] as const) {
        quer[l] = 1;
        mundo(A[l], x + Math.sin(t * 1.7 + f) * 0.05, 1.1 + Math.sin(t * 2.1 + f) * 0.05, 0.42);
      }
    if (this.xic && !this.e) {
      this.gole -= dt;
      const g = 2.9,
        k = this.gole < 0 ? -this.gole : -1;
      if (k > g) this.gole = 9 + Math.random() * 14;
      bebe = k < 0 ? 0 : suave(entre(k / 0.8, 0, 1)) * (1 - suave(entre((k - 2) / 0.8, 0, 1)));
      const mao = s ? (k >= 0 ? entre(Math.min(k / 0.5, (g - k) / 0.5), 0, 1) : 0) : 1;
      if (s) this.lugar(s, 'xic', T1);
      else T1.set(-0.17, 1.1, 0.3);
      const cab = corpo.ossos.Bip01_Head;
      if (cab) T2.setFromMatrixPosition(cab.matrixWorld);
      R.worldToLocal(T2);
      T2.x -= 0.01;
      T2.y -= 0.005;
      T2.z += 0.17;
      T3.copy(T1).lerp(T2, bebe);
      T3.y += Math.sin(bebe * Math.PI) * 0.03;
      this.xic.position.copy(T3);
      this.xic.rotation.set(-bebe * 0.7, 0, 0);
      this.xic.visible = !(this.e && !s);
      if (mao > 0) {
        quer.R = Math.max(quer.R * (1 - mao), mao);
        mundo(T2, T3.x - 0.045, T3.y + 0.05, T3.z - 0.05);
        A.R.lerp(T2, this.estuda && s ? mao : 1);
      }
      if (Math.random() < dt * 1.3 && bebe < 0.1) {
        mundo(T2, T3.x, T3.y + 0.13, T3.z);
        vapor.solta?.(T2.x, T2.y, T2.z);
      }
    }
    for (const l of ['L', 'R'] as const) {
      this.forca[l] += (quer[l] - this.forca[l]) * (1 - Math.exp(-7 * dt));
      if (this.forca[l] > 0.02) this._braco(corpo, l, A[l], this.forca[l]);
    }
    if (s && this.estuda && this.digita && !this.e)
      for (const l of ['L', 'R'])
        for (let i = 1; i <= 4; i++)
          corpo.ossos[`Bip01_${l}_Finger${i}`]?.rotateZ(Math.max(0, Math.sin(t * (9 + i * 2.3) + i * 1.7)) * 0.28);
  }
  /** Tira a pessoa da cena e libera a memória. */
  fim(): void {
    this.morta = true;
    this.tira();
    this.raiz.removeFromParent();
    this.sombra.material.dispose();
    this.louca?.dispose();
  }
}
