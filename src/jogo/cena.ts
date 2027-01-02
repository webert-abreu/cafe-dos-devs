// A cena: três imagens, uma dentro da outra (o café nítido no meio, o bairro em volta e a cidade até o horizonte), calculadas com luz de verdade
// (pasta cenario/), em três camadas de luz que se somam
// conforme a hora, mais a distância de cada ponto. Assim só as pessoas e os carros são 3D ao vivo, e o jogo fica leve.
import * as THREE from 'three';
import { pincel } from './base.js';
import type { Pessoa } from './pessoas.js';
import type { Casa, LinhaDoPlacar, Nota, Par, Trio } from './tipos.js';
import { ASSENTOS, ESCADA, LAREIRA, POCO, RELOGIO, RODA, SALA, SALAS, TAPETES, ZONAS, type Zona } from './planta.js';
import {
  ACIMA,
  ALTURA,
  ALTURA_B,
  ALTURA_H,
  DIREITA,
  HORIZONTE,
  LARGO,
  LARGURA,
  LARGURA_B,
  LARGURA_H,
  OLHO,
  POSICAO,
  TRAS,
  type Janela,
} from './olho.js';
import {
  COR_DIA,
  EXPO,
  FILME,
  HORA,
  luzEm,
  material,
  mistura,
  novaLuz,
  poeSondas,
  usaSondas,
  type Grade,
} from './luz.js';
import { vapor } from './objetos.js';
import { BUEIROS, CALCADA_Y, DESCE } from './bairro.js';
import { criaTransito } from './transito.js';
import { criaCeu, type Telao } from './ceu.js';
import { criaQuadros } from './quadros.js';
import { TORRES } from './cidade.js';

/** De perto a longe: como a distância foi guardada na imagem. */
interface Alcance {
  d0: number;
  d1: number;
}
interface Info extends Alcance {
  /** quantos bytes tem o andar, para a barra de carregamento */
  bytes: number;
  sondas: Grade;
  /** vazio: o andar ainda não tem a imagem da rua */
  bairro: Alcance & { vazio?: boolean };
  horizonte: Alcance;
}
interface Andar {
  c: [THREE.Texture, THREE.Texture, THREE.Texture];
  p: THREE.DataTexture;
  b: [THREE.Texture, THREE.Texture];
  bp: THREE.DataTexture;
  h: [THREE.Texture, THREE.Texture];
  hp: THREE.DataTexture;
  info: Info;
}
type Figura = 'vapor' | 'fumaca' | `f${number}`;
/** Como uma partícula se move: velocidade, gravidade, duração, tamanho e quanto cresce. */
interface Solta {
  vx: number;
  vy: number;
  vz: number;
  g: number;
  vida: number;
  t: number;
  s: number;
  cresce: number;
}
interface Particula {
  sprite: THREE.Sprite;
  o: Solta;
}
/** Quem pode ser clicado na sala. */
interface Clicavel {
  an: number;
  x: number;
  z: number;
  s: number;
  p: { raiz: THREE.Object3D };
}
/** O que está embaixo do clique: uma coisa só de cada vez. */
export interface Alvo<G> {
  pessoa?: G;
  zona?: Zona;
  assento?: number;
  telao?: Telao;
  chao?: Par;
}
interface Camera {
  quer: number;
  alto: number;
  x: number;
  y: number;
  yaw: number;
  desvio: number;
  solta: boolean;
  mira: Trio | null;
  rua: boolean;
  lento: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
}
export type Cena = Awaited<ReturnType<typeof criaCena>>;

const PI = Math.PI,
  LETRA = 'Lexend, "Segoe UI", system-ui, sans-serif',
  MAO = '"Segoe Print", "Bradley Hand", "Marker Felt", "Comic Sans MS", cursive',
  V = new THREE.Vector3();
const letreiro = <A extends unknown[]>(
  w: number,
  h: number,
  desenha: (g: CanvasRenderingContext2D, w: number, h: number, ...a: A) => void,
) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = pincel(c),
    tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return {
    tex,
    pinta: (...a: A) => {
      g.clearRect(0, 0, w, h);
      g.save();
      desenha(g, w, h, ...a);
      g.restore();
      tex.needsUpdate = true;
    },
  };
};
const cabe = (g: CanvasRenderingContext2D, t: string, w: number) => {
  if (g.measureText(t).width <= w) return t;
  while (t && g.measureText(t + '…').width > w) t = t.slice(0, -1);
  return t.trimEnd() + '…';
};
function quebra(g: CanvasRenderingContext2D, t: string, w: number, max: number) {
  const l: string[] = [];
  let a = '';
  for (let p of t.split(/\s+/)) {
    p = cabe(g, p, w);
    const n = a ? a + ' ' + p : p;
    if (g.measureText(n).width <= w) a = n;
    else {
      l.push(a);
      a = p;
    }
  }
  l.push(a);
  if (l.length > max) {
    l.length = max;
    l[max - 1] = cabe(g, l[max - 1]! + ' …', w);
  }
  return l;
}

// ---------- arquivos do cenário ----------
async function baixa(avanca: (k: number) => void, an = 0): Promise<Andar> {
  const dir = an ? 'cenario/cima/' : 'cenario/',
    info = (await (await fetch(dir + 'cenario.json')).json()) as Info,
    total = info.bytes;
  let feito = 0;
  const pega = async (n: string) => {
    const r = await fetch(dir + n);
    if (!r.ok) throw new Error(n);
    if (!r.body) return r.arrayBuffer();
    const l = r.body.getReader(),
      p: BlobPart[] = [];
    for (;;) {
      const { done, value } = await l.read();
      if (done) break;
      p.push(value);
      feito += value.length;
      avanca(Math.min(1, feito / total));
    }
    return new Blob(p).arrayBuffer();
  };
  const luz = async (n: string) => {
    const t = new THREE.Texture(
      await createImageBitmap(new Blob([await pega(n + '.webp')], { type: 'image/webp' }), {
        colorSpaceConversion: 'none',
      }),
    );
    t.flipY = false;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true;
    return t;
  };
  const prof = async (f: string, W: number, H: number) => {
    const b = new Uint8Array(
        await new Response(
          new Blob([await pega(f)]).stream().pipeThrough(new DecompressionStream('deflate')),
        ).arrayBuffer(),
      ),
      n = W * H,
      a = new Uint16Array(n);
    for (let i = 0; i < n; i++) {
      const z = b[i]! | (b[n + i]! << 8),
        d = (z >> 1) ^ -(z & 1),
        x = i % W,
        e = x ? a[i - 1]! : 0,
        c = i >= W ? a[i - W]! : 0;
      a[i] = d + e + c - (x && i >= W ? a[i - W - 1]! : 0);
    }
    const t = new THREE.DataTexture(a, W, H, THREE.RedIntegerFormat, THREE.UnsignedShortType);
    t.internalFormat = 'R16UI';
    t.unpackAlignment = 2;
    t.needsUpdate = true;
    return t;
  };
  const [c0, c1, c2, p, b0, b1, bp, h0, h1, hp, s] = await Promise.all([
    luz('luz0'),
    luz('luz1'),
    luz('luz2'),
    prof('distancia.bin', LARGURA, ALTURA),
    luz('luz0-b'),
    luz('luz1-b'),
    prof('distancia-b.bin', LARGURA_B, ALTURA_B),
    luz('luz0-h'),
    luz('luz1-h'),
    prof('distancia-h.bin', LARGURA_H, ALTURA_H),
    pega('sondas.bin'),
  ]);
  poeSondas(an, info.sondas, new Float32Array(s));
  return { c: [c0, c1, c2], p, b: [b0, b1], bp, h: [h0, h1], hp, info };
}

export async function criaCena(canvas: HTMLCanvasElement, avanca: (k: number) => void = () => {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.autoClear = false;
  r.setClearColor('#0b0806');
  let arq = await baixa(avanca),
    andar = 0;
  usaSondas(0);
  const andares: Andar[] = [arq],
    pedidos: (Promise<void> | null)[] = [],
    grupos: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()],
    cena = new THREE.Scene();
  grupos[1].visible = false;
  cena.add(...grupos);
  const camera = new THREE.PerspectiveCamera();
  camera.matrixAutoUpdate = false;
  camera.matrix
    .makeBasis(new THREE.Vector3(...DIREITA), new THREE.Vector3(...ACIMA), new THREE.Vector3(...TRAS))
    .setPosition(...POSICAO);
  camera.matrixWorld.copy(camera.matrix);
  camera.matrixWorldInverse.copy(camera.matrix).invert();

  // ---------- fundo ----------
  const larg = OLHO.dir - OLHO.esq,
    alt = OLHO.cima - OLHO.baixo,
    largB = LARGO.dir - LARGO.esq,
    altB = LARGO.cima - LARGO.baixo,
    noite = { value: 1 },
    transito = criaTransito(cena, noite),
    ceu = criaCeu(transito.G, noite); // quanto da imagem maior fica fora da menor
  const largH = HORIZONTE.dir - HORIZONTE.esq,
    altH = HORIZONTE.cima - HORIZONTE.baixo,
    glsl = (...n: number[]) => n.map(v => v.toFixed(6)).join(', '),
    leva = (q: Janela, l: number, a: number): [string, string] => [
      glsl((OLHO.esq - q.esq) / l, (q.cima - OLHO.cima) / a),
      glsl(larg / l, alt / a),
    ],
    [paraB, vezesB] = leva(LARGO, largB, altB),
    [paraH, vezesH] = leva(HORIZONTE, largH, altH);
  const U = {
    c0: { value: arq.c[0] },
    c1: { value: arq.c[1] },
    c2: { value: arq.c[2] },
    prof: { value: arq.p },
    b0: { value: arq.b[0] },
    b1: { value: arq.b[1] },
    profB: { value: arq.bp },
    zB: { value: new THREE.Vector2() },
    h0: { value: arq.h[0] },
    h1: { value: arq.h[1] },
    profH: { value: arq.hp },
    zH: { value: new THREE.Vector2() },
    peso: { value: new THREE.Vector3(1, 0, 1) },
    dia: COR_DIA,
    expo: EXPO,
    corte: { value: new THREE.Vector4() },
    z: { value: new THREE.Vector4() },
    borra: { value: 0 },
  };
  const fundo = new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3),
    ),
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: U,
      depthFunc: THREE.AlwaysDepth,
      vertexShader:
        'uniform vec4 corte; out vec2 u; out vec2 q; void main(){ q=position.xy; u=corte.xy+(position.xy*.5+.5)*corte.zw; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: /* glsl */ `precision highp usampler2D; uniform sampler2D c0, c1, c2, b0, b1, h0, h1; uniform usampler2D prof, profB, profH; uniform vec3 peso, dia; uniform vec4 z; uniform vec2 zB, zH; uniform float borra; in vec2 u, q; layout(location = 0) out vec4 cor;
${FILME}
vec3 soma(vec2 p, float m) { vec3 a = textureLod(c0, p, m).rgb, b = textureLod(c1, p, m).rgb, c = textureLod(c2, p, m).rgb; return (a * a * peso.x + b * b * peso.y * dia + c * c * peso.z) * 4.; }
vec3 nitida(vec2 p) { vec3 a = texture(c0, p, -.6).rgb, b = texture(c1, p, -.6).rgb, c = texture(c2, p, -.6).rgb; return (a * a * peso.x + b * b * peso.y * dia + c * c * peso.z) * 4.; }
vec3 bairro(vec2 p) { vec3 a = texture(b0, p, -.6).rgb, b = texture(b1, p, -.6).rgb; return (a * a * peso.x + b * b * peso.y * dia) * 4.; }
vec3 cidade(vec2 p) { vec3 a = texture(h0, p, -.6).rgb, b = texture(h1, p, -.6).rgb; return (a * a * peso.x + b * b * peso.y * dia) * 4.; }
const vec2 M = vec2(${glsl(larg, alt)}), MB = vec2(${glsl(largB, altB)});
void main() { vec2 w = vec2(${paraB}) + u * vec2(${vezesB}), l = vec2(${paraH}) + u * vec2(${vezesH}), m = min(u, 1. - u) * M, mb = min(w, 1. - w) * MB; float dentro = min(m.x, m.y), noBairro = min(mb.x, mb.y); vec3 c; if (borra > 0.) { c = vec3(0.); for (int i = 0; i < 32; i++) { float a = float(i) * 2.4, k = sqrt((float(i) + .5) / 32.) * .012 * borra; c += soma(u + vec2(cos(a), sin(a) * 1.5) * k, 4.4); } c /= 32.; c *= .62; } else c = mix(mix(cidade(l), bairro(w), smoothstep(.05, 1.3, noBairro)), nitida(u), smoothstep(.05, 1.3, dentro));
  c *= 1. - .3 * smoothstep(.7, 1.7, length(q)); cor = vec4(filme(c), 1.); uint p; vec2 k; if (dentro > .05) { p = texelFetch(prof, ivec2(u * vec2(${LARGURA}., ${ALTURA}.)), 0).r; k = z.zw; } else if (noBairro > .05) { p = texelFetch(profB, ivec2(w * vec2(${LARGURA_B}., ${ALTURA_B}.)), 0).r; k = zB; } else { p = texelFetch(profH, ivec2(clamp(l, 0., .99999) * vec2(${LARGURA_H}., ${ALTURA_H}.)), 0).r; k = zH; } gl_FragDepth = p == 0u ? .999999 : clamp(.5 + .5 * (z.x + z.y * (k.x + float(p) * k.y)), 0., 1.); }`,
    }),
  );
  fundo.frustumCulled = false;
  fundo.renderOrder = -10;
  cena.add(fundo);

  // ---------- mural e placar, sempre em dia ----------
  const quadros: (() => void)[] = [],
    quadro = (w: number, h: number, x: number, y: number, z: number, d: { tex: THREE.Texture }, brilho = 0.1) => {
      const L = novaLuz(),
        m = material({ mapa: d.tex, brilho, L, lados: THREE.FrontSide });
      m.transparent = true;
      m.depthWrite = false;
      const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      o.position.set(x, y, z);
      o.renderOrder = 1;
      grupos[0].add(o);
      quadros.push(() => luzEm(x, y, z + 0.45, L.value, 1.15));
    };
  const mural = letreiro(1024, 712, (g, _w, _h, notas: Nota[] = []) => {
    const l = notas.slice(-6).reverse(),
      papel = ['#ffffff', '#ffe9a3', '#d5f0e1', '#ffd9cf', '#dbe7ff', '#f4f6f5'];
    g.fillStyle = '#ffffff';
    g.shadowColor = 'rgba(0,0,0,.55)';
    g.shadowBlur = 12;
    g.shadowOffsetY = 5;
    g.fillRect(292, 18, 440, 74);
    g.shadowColor = 'transparent';
    g.fillStyle = '#0b6e4f';
    g.font = `700 40px ${LETRA}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('O que aprendi hoje', 512, 57);
    if (!l.length) {
      g.save();
      g.translate(512, 350);
      g.rotate(-0.03);
      g.fillStyle = '#ffffff';
      g.shadowColor = 'rgba(0,0,0,.55)';
      g.shadowBlur = 16;
      g.shadowOffsetY = 7;
      g.fillRect(-210, -95, 420, 190);
      g.shadowColor = 'transparent';
      g.fillStyle = '#4a3322';
      g.font = `400 36px ${MAO}`;
      g.fillText('O primeiro bilhete', 0, -24);
      g.fillText('pode ser o seu', 0, 30);
      g.restore();
    }
    l.forEach((n, i) => {
      g.save();
      g.translate(182 + (i % 3) * 330, 268 + (i > 2 ? 278 : 0));
      g.rotate([-0.045, 0.03, -0.02, 0.035, -0.03, 0.025][i] ?? 0);
      g.fillStyle = papel[i] ?? '#ffffff';
      g.shadowColor = 'rgba(0,0,0,.6)';
      g.shadowBlur = 14;
      g.shadowOffsetY = 7;
      g.fillRect(-146, -122, 292, 244);
      g.shadowColor = 'transparent';
      g.fillStyle = '#8c2f22';
      g.beginPath();
      g.arc(0, -106, 9, 0, 7);
      g.fill();
      g.fillStyle = '#2f2219';
      g.textAlign = 'left';
      g.font = `400 27px ${MAO}`;
      quebra(g, n.m, 262, 4).forEach((t, k) => g.fillText(t, -131, -66 + k * 40));
      g.font = `600 24px ${LETRA}`;
      g.fillStyle = '#0b6e4f';
      g.fillText(cabe(g, n.nome, 250), -131, 98);
      g.restore();
    });
  });
  quadro(1.8, 1.25, 4.7, 1.81, SALA.z0 + 0.12, mural);
  const placar = letreiro(
    900,
    696,
    (g, w, _h, l: LinhaDoPlacar[] = [], casa: Omit<Casa, 'ok'> = { min: 0, meta: 120 }) => {
      g.textBaseline = 'middle';
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.font = `700 54px ${LETRA}`;
      g.fillText('Placar da semana', w / 2, 64);
      g.fillRect(w / 2 - 190, 104, 380, 3);
      g.font = `400 37px ${LETRA}`;
      if (!l.length) {
        g.fillStyle = '#c9bfa8';
        g.fillText('Ninguém estudou ainda.', w / 2, 250);
        g.fillText('Que tal estrear?', w / 2, 310);
      }
      l.slice(0, 6).forEach((p, i) => {
        const y = 160 + i * 66;
        g.fillStyle = i ? '#eef3f0' : '#8fe3b8';
        g.textAlign = 'left';
        g.fillText(`${i + 1}.  ${cabe(g, p.nome, 440)}`, 60, y);
        g.textAlign = 'right';
        g.fillText(`${p.min} min`, w - 60, y);
      });
      g.textAlign = 'left';
      g.fillStyle = '#c9bfa8';
      g.font = `400 30px ${LETRA}`;
      g.fillText(`Meta da casa hoje: ${Math.min(casa.min, casa.meta)} de ${casa.meta} min`, 60, 590);
      g.strokeStyle = '#c9bfa8';
      g.lineWidth = 3;
      g.strokeRect(60, 624, w - 120, 28);
      g.fillStyle = '#8fe3b8';
      g.fillRect(65, 629, (w - 130) * Math.min(1, casa.min / casa.meta), 18);
    },
  );
  quadro(1.44, 1.112, 6.7, 1.07, ESCADA.z1 + 0.075, placar, 0.05);
  // relógio de parede com a hora de verdade
  const parede = letreiro(512, 512, (g, w) => {
    const d = new Date(),
      m = d.getMinutes(),
      hh = (d.getHours() % 12) + m / 60,
      mao = (a: number, l: number, e: number, cor: string) => {
        g.save();
        g.rotate(a);
        g.strokeStyle = cor;
        g.lineWidth = e;
        g.beginPath();
        g.moveTo(0, l * 0.16);
        g.lineTo(0, -l);
        g.stroke();
        g.restore();
      };
    g.translate(w / 2, w / 2);
    g.lineCap = 'round';
    g.shadowColor = 'rgba(0,0,0,.6)';
    g.shadowBlur = 16;
    g.shadowOffsetY = 8;
    g.fillStyle = '#0b4a37';
    g.beginPath();
    g.arc(0, 0, 232, 0, 7);
    g.fill();
    g.shadowColor = 'transparent';
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(0, 0, 204, 0, 7);
    g.fill();
    g.fillStyle = '#14211c';
    g.font = `600 54px ${LETRA}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) {
      const a = (i * PI) / 6;
      g.fillText(String(i), Math.sin(a) * 158, 4 - Math.cos(a) * 158);
    }
    mao((hh * PI) / 6, 92, 20, '#14211c');
    mao((m * PI) / 30, 142, 13, '#14211c');
    g.fillStyle = '#e8472b';
    g.beginPath();
    g.arc(0, 0, 15, 0, 7);
    g.fill();
  });
  quadro(1.05, 1.05, RELOGIO[0], RELOGIO[1], RELOGIO[2], parede);
  // na foto da biblioteca sobra uma fresta entre a parede e o vão da escada, por onde a rua aparecia
  const filete = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 0.2), new THREE.MeshBasicMaterial({ color: '#2c170c' }));
  filete.position.set(5.25, -0.04, SALAS[1].z0 - 0.02);
  grupos[1]!.add(filete);
  const dentro = criaQuadros(grupos);
  let ultimos: [Nota[]?] = [],
    ultimoPlacar: [LinhaDoPlacar[]?, Omit<Casa, 'ok'>?] = [];
  const repinta = () => {
    mural.pinta(...ultimos);
    placar.pinta(...ultimoPlacar);
    parede.pinta();
  };
  repinta();
  document.fonts
    ?.load(`700 40px ${LETRA}`)
    .then(() => document.fonts.load(`400 40px ${LETRA}`))
    .then(repinta, () => {});

  // ---------- fogo ----------
  const fogoU = { t: { value: 0 }, forca: { value: 1 } },
    chamas: THREE.Mesh[] = [],
    chama = (w: number, h: number, x: number, y: number, z: number, f: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0),
        new THREE.ShaderMaterial({
          uniforms: { ...fogoU, f: { value: f } },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          vertexShader:
            'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: `varying vec2 u; uniform float t, f, forca; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q); return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+1.),q.x),q.y); }
      void main(){ vec2 p=u; float x=p.x*2.-1., T=t*1.5+f; float s=n(vec2(p.x*5.+f,p.y*3.5-T*2.2))*.6+n(vec2(p.x*11.,p.y*8.-T*4.))*.4; x+=(s-.5)*.55*p.y; float forma=1.-smoothstep(.15,.95,abs(x)*(1.+p.y*1.5)+p.y*.55); float c=smoothstep(.12,.75,forma*(s*.9+.62)-p.y*.42); c*=smoothstep(0.,.08,p.y); vec3 k=mix(vec3(.9,.16,.02),vec3(1.,.62,.18),c); k=mix(k,vec3(1.,.9,.6),smoothstep(.65,1.,c)); gl_FragColor=vec4(k*c*forca,1.); }`,
        }),
      );
      m.position.set(x, y, z);
      m.rotation.y = PI / 4;
      m.renderOrder = 2;
      grupos[0].add(m);
      chamas.push(m);
    };
  chama(0.62, 0.6, SALA.x0 + 0.34, 0.16, LAREIRA.z + 0.06, 0);
  chama(0.42, 0.42, SALA.x0 + 0.4, 0.15, LAREIRA.z - 0.24, 7);
  chama(0.36, 0.36, SALA.x0 + 0.42, 0.15, LAREIRA.z + 0.32, 13);

  // ---------- tapetes da Roda e marca do clique ----------
  // na imagem o piso conta como fundo; na biblioteca a rua passa atrás e abaixo dele, então o prédio, invisível, esconde os carros (o vão da escada fica aberto)
  {
    const S = SALAS[1],
      m = new THREE.MeshBasicMaterial({ colorWrite: false }),
      dentro = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.BackSide }),
      poe = (g: THREE.BufferGeometry, k: THREE.Material, x: number, y: number, z: number) => {
        const o = new THREE.Mesh(g, k);
        o.position.set(x, y, z);
        o.renderOrder = -5;
        grupos[1].add(o);
      };
    for (const [a, b, c, d] of [
      [S.x0, S.x1, POCO.z1, S.z1],
      [S.x0, POCO.x0, S.z0, POCO.z1],
      [POCO.x1, S.x1, S.z0, POCO.z1],
    ] as const)
      poe(new THREE.PlaneGeometry(b - a, d - c).rotateX(-PI / 2), m, (a + b) / 2, -0.08, (c + d) / 2);
    poe(
      new THREE.BoxGeometry(S.x1 - S.x0, -DESCE - 0.1, S.z1 - S.z0),
      dentro,
      (S.x0 + S.x1) / 2,
      DESCE / 2 - 0.05,
      (S.z0 + S.z1) / 2,
    );
  }
  const tapetes = TAPETES.map(t => {
    const m = new THREE.Mesh(
        new THREE.RingGeometry((RODA.lado / 2 - 0.13) * Math.SQRT2, (RODA.lado / 2 - 0.05) * Math.SQRT2, 4, 1)
          .rotateZ(PI / 4)
          .rotateX(-PI / 2),
        new THREE.MeshBasicMaterial({ color: '#ffd896', transparent: true, opacity: 0, depthWrite: false }),
      ),
      v = new THREE.Mesh(
        new THREE.PlaneGeometry(RODA.lado - 0.1, RODA.lado - 0.1).rotateX(-PI / 2),
        new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0, depthWrite: false }),
      );
    m.position.set(t.x, 0.02, t.z);
    v.position.set(t.x, 0.015, t.z);
    grupos[1].add(v, m);
    return { m, v };
  });
  const toque = new THREE.Mesh(
    new THREE.RingGeometry(0.2, 0.235, 40).rotateX(-PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }),
  );
  toque.position.y = 0.02;
  cena.add(toque);
  let tToque = 9;
  const marca = (x: number, z: number) => {
    toque.position.x = x;
    toque.position.z = z;
    tToque = 0;
  };

  // ---------- vapor e papel picado ----------
  const figuras: Record<string, THREE.SpriteMaterial> = {},
    figura = (n: Figura, f: (g: CanvasRenderingContext2D) => void, o = {}) => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      f(pincel(c));
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      figuras[n] = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, ...o });
    };
  figura('vapor', (g: CanvasRenderingContext2D) => {
    const d = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    d.addColorStop(0, 'rgba(255,240,220,.3)');
    d.addColorStop(1, 'rgba(255,240,220,0)');
    g.fillStyle = d;
    g.fillRect(0, 0, 64, 64);
  });
  figura('fumaca', (g: CanvasRenderingContext2D) => {
    const d = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    d.addColorStop(0, 'rgba(205,210,222,.13)');
    d.addColorStop(1, 'rgba(205,210,222,0)');
    g.fillStyle = d;
    g.fillRect(0, 0, 64, 64);
  });
  ['#ffd23f', '#ffffff', '#e8472b', '#2fae7c'].forEach((c, i) =>
    figura(`f${i}`, g => {
      g.fillStyle = c;
      g.translate(32, 32);
      g.rotate(i * 1.3 + 0.4);
      g.fillRect(-12, -20, 24, 40);
    }),
  );
  const soltas: Particula[] = [];
  let vez = 0;
  const solta = (tipo: Figura, x: number, y: number, z: number, o = {}) => {
    const mat = figuras[tipo];
    if (!mat) return;
    const inicio: Solta = { vx: 0, vy: 0.4, vz: 0, g: 0, vida: 1.4, t: 0, s: 0.22, cresce: 0, ...o };
    let p = soltas.length < 120 ? undefined : soltas[vez++ % 120];
    if (!p) {
      p = { sprite: new THREE.Sprite(mat), o: inicio };
      p.sprite.renderOrder = 3;
      cena.add(p.sprite);
      soltas.push(p);
    }
    p.o = inicio;
    p.sprite.material = mat;
    p.sprite.visible = true;
    p.sprite.position.set(x, y, z);
  };
  vapor.solta = (x, y, z) =>
    solta('vapor', x, y, z, { vx: Math.random() * 0.04 - 0.02, vy: 0.16, vida: 1.9, s: 0.07, cresce: 1.6 });
  const festa = (x: number, y: number, z: number, n = 26) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        k = 0.3 + Math.random() * 0.9;
      solta(`f${i % 4}`, x, y, z, {
        vx: Math.cos(a) * k,
        vz: Math.sin(a) * k,
        vy: 1.6 + Math.random() * 1.5,
        g: -3.4,
        vida: 1.5 + Math.random() * 0.7,
        s: 0.045 + Math.random() * 0.035,
      });
    }
  };

  // ---------- hora do dia: quanto vale cada camada de luz ----------
  let escuro = 1,
    fogo = 1;
  const HORAS: [number, number, string][] = [
      [0, 1, '#8fa6d8'],
      [5, 1, '#9db0dc'],
      [6.5, 0.55, '#ffc48f'],
      [8.5, 0.06, '#fff3e2'],
      [15.5, 0, '#fffaf2'],
      [17.6, 0.42, '#ffb877'],
      [18.8, 0.85, '#c79ad0'],
      [20, 1, '#8fa6d8'],
      [24, 1, '#8fa6d8'],
    ],
    C1 = new THREE.Color();
  function hora(h: number) {
    parede.pinta();
    let i = 1;
    while (i < HORAS.length - 1 && HORAS[i]![0] < h) i++;
    const [a, ea, ca] = HORAS[i - 1]!,
      [z, ez, cz] = HORAS[i]!,
      k = (h - a) / (z - a);
    escuro = ea + (ez - ea) * k;
    COR_DIA.value.setStyle(ca, THREE.LinearSRGBColorSpace).lerp(C1.setStyle(cz, THREE.LinearSRGBColorSpace), k);
    noite.value = escuro;
    HORA.value.set(0.72 + escuro * 0.28, 0.95 - escuro * 0.89, 0.8 + escuro * 0.2);
    EXPO.value = 1.42 + escuro * 0.22;
    mistura();
    if (!andar) quadros.forEach(f => f());
    dentro.ilumina();
  }

  // ---------- trocar de andar ----------
  const prepara = (an: number): Promise<void> =>
    (pedidos[an] ??= andares[an]
      ? Promise.resolve()
      : baixa(() => {}, an)
          .then(a => {
            andares[an] = a;
          })
          .catch(e => {
            pedidos[an] = null;
            throw e;
          }));
  function mostra(an: number) {
    const novo = andares[an];
    if (!novo) return;
    andar = an;
    arq = novo;
    U.c0.value = arq.c[0];
    U.c1.value = arq.c[1];
    U.c2.value = arq.c[2];
    U.prof.value = arq.p;
    U.b0.value = arq.b[0];
    U.b1.value = arq.b[1];
    U.profB.value = arq.bp;
    U.h0.value = arq.h[0];
    U.h1.value = arq.h[1];
    U.profH.value = arq.hp;
    transito.andar(an);
    transito.G.visible = !arq.info.bairro.vazio;
    cam.quer = limita(cam.quer);
    cam.alto = limita(cam.alto);
    usaSondas(an);
    if (!an) quadros.forEach(f => f());
    dentro.mostra(an);
    grupos.forEach((g, i) => {
      g.visible = i === an;
    });
    for (const p of soltas) p.sprite.visible = false;
    tToque = 9;
    recorta();
  }

  // ---------- câmera: um recorte da imagem que desliza. Segue a pessoa até alguém arrastar a tela ----------
  const cam: Camera = {
    quer: 9,
    alto: 9,
    x: 0,
    y: 0,
    yaw: OLHO.giro,
    desvio: 0,
    solta: false,
    mira: null,
    rua: false,
    lento: 0,
    vx: 0,
    vy: 0,
    ax: 0,
    ay: 0,
  };
  let L = 1,
    A = 1,
    escala = 1;
  const plano = (x: number, y: number, z: number): Par => {
    V.set(x - POSICAO[0], y - POSICAO[1], z - POSICAO[2]);
    const k = -OLHO.dist / (V.x * TRAS[0] + V.y * TRAS[1] + V.z * TRAS[2]);
    return [(V.x * DIREITA[0] + V.z * DIREITA[2]) * k, (V.x * ACIMA[0] + V.y * ACIMA[1] + V.z * ACIMA[2]) * k];
  };
  const quadroDe = (): Janela => (arq.info.bairro.vazio ? OLHO : HORIZONTE),
    maior = () => {
      const q = quadroDe();
      return Math.min((q.cima - q.baixo) * 0.97, ((q.dir - q.esq) * 0.97 * A) / L, L > A ? 41 : 56);
    },
    limita = (v: number) => Math.min(maior(), Math.max(3.2, v));
  function tamanho() {
    L = innerWidth;
    A = innerHeight;
    r.setPixelRatio(Math.min(devicePixelRatio, 1.5) * escala);
    r.setSize(L, A, false);
    cam.quer = limita(cam.quer);
    recorta();
  }
  function recorta() {
    cam.alto = Math.min(cam.alto, maior());
    const h = cam.alto / 2,
      w = (h * L) / A,
      dx = (cam.desvio / A) * cam.alto,
      q = quadroDe(),
      x = Math.min(q.dir - w, Math.max(q.esq + w, cam.x + dx)),
      y = Math.min(q.cima - h, Math.max(q.baixo + h, cam.y)),
      k = OLHO.perto / OLHO.dist,
      P = camera.projectionMatrix;
    P.makePerspective((x - w) * k, (x + w) * k, (y + h) * k, (y - h) * k, OLHO.perto, OLHO.longe);
    camera.projectionMatrixInverse.copy(P).invert();
    U.corte.value.set((x - w - OLHO.esq) / larg, (OLHO.cima - y + h) / alt, (2 * w) / larg, (-2 * h) / alt);
    U.z.value.set(-P.elements[10]!, P.elements[14]!, arq.info.d0, arq.info.d1);
    U.zB.value.set(arq.info.bairro.d0, arq.info.bairro.d1);
    U.zH.value.set(arq.info.horizonte.d0, arq.info.horizonte.d1);
  }
  function segue(x: number, y: number, z: number, dt: number, duro = false) {
    const antes = cam.alto,
      calma = cam.lento > 0;
    cam.lento -= dt;
    cam.alto += (cam.quer - cam.alto) * (duro ? 1 : 1 - Math.exp(-(calma ? 1.7 : 10) * dt));
    if (cam.rua) {
      const k = duro ? 1 : 1 - Math.exp(-2.4 * dt);
      cam.x += -cam.x * k;
      cam.y += (naCidade() - cam.y) * k;
    } else if (cam.mira) {
      const k = duro ? 1 : 1 - Math.exp(-3.2 * dt),
        [px, py] = plano(...cam.mira);
      cam.x += (px - cam.x) * k;
      cam.y += (py - cam.alto * (L > 820 ? 0.1 : 0.16) - cam.y) * k;
    } else if (cam.solta) {
      const f = Math.exp(-5 * dt),
        d = (antes - cam.alto) / 2;
      cam.x += cam.vx * dt + (cam.ax * d * L) / A;
      cam.y += cam.vy * dt + cam.ay * d;
      cam.vx *= f;
      cam.vy *= f;
      prende();
    } else {
      const k = duro ? 1 : 1 - Math.exp(-(calma ? 1.7 : 5) * dt),
        [px, py] = plano(x, y + 1, z);
      cam.x += (px - cam.x) * k;
      cam.y += (py - cam.y) * k;
    }
    recorta();
  }
  // arrastar: a imagem anda junto com o dedo, e continua um pouquinho quando ele solta
  const prende = () => {
    const h = cam.alto / 2,
      w = (h * L) / A,
      dx = (cam.desvio / A) * cam.alto;
    const q = quadroDe();
    cam.x = Math.min(q.dir - w - dx, Math.max(q.esq + w - dx, cam.x));
    cam.y = Math.min(q.cima - h, Math.max(q.baixo + h, cam.y));
  };
  const arrasta = (dx: number, dy: number) => {
      cam.solta = true;
      cam.mira = null;
      cam.rua = false;
      cam.vx = cam.vy = 0;
      cam.x -= (dx * cam.alto) / A;
      cam.y += (dy * cam.alto) / A;
      prende();
    },
    lanca = (vx: number, vy: number) => {
      const m = (v: number) => Math.max(-14, Math.min(14, (v * cam.alto) / A));
      cam.vx = -m(vx);
      cam.vy = m(vy);
    },
    centra = () => {
      cam.solta = false;
      cam.mira = null;
      if (cam.rua) {
        cam.rua = false;
        cam.quer = limita(8.6);
        cam.lento = 1.2;
      }
    };
  // olha para um ponto da casa, sem ninguém andar (usado no tour)
  const mira = (p: Trio, alto: number) => {
    cam.rua = false;
    cam.mira = p;
    cam.vx = cam.vy = 0;
    cam.quer = limita(alto);
  };
  // a vista da cidade: o café embaixo e os arranha-céus até o horizonte. Na chegada a câmera começa daqui e desce até a pessoa
  const naCidade = () => Math.min(HORIZONTE.cima, Math.max(38, cam.alto - 6)) - cam.alto / 2,
    rua = () => {
      cam.mira = null;
      cam.solta = false;
      cam.rua = true;
      cam.vx = cam.vy = 0;
      cam.lento = 1.5;
      cam.quer = maior();
    },
    chega = () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      cam.alto = maior();
      cam.x = 0;
      cam.y = naCidade();
      cam.lento = 3.4;
      recorta();
    };
  // com a câmera solta, o zoom puxa para onde o mouse está
  const zoom = (k: number, sx?: number, sy?: number) => {
    cam.quer = limita(cam.quer * k);
    cam.ax = sx == null ? 0 : (sx / L) * 2 - 1;
    cam.ay = sy == null ? 0 : 1 - (sy / A) * 2;
  };
  tamanho();
  addEventListener('resize', tamanho);
  // baixa a resolução se o computador não estiver dando conta; se baixar não ajudar (monitor de 30 Hz, por exemplo), volta ao que era
  let soma = 0,
    nq = 0,
    ruins = 0,
    antes: { fps: number; escala: number; pula: boolean } | null = null,
    desistiu = false;
  function mede(dt: number) {
    if (dt > 0.25 || desistiu) return;
    soma += dt;
    if (++nq < 90) return;
    const fps = nq / soma;
    soma = nq = 0;
    if (antes) {
      if (antes.pula) {
        antes.pula = false;
        return;
      }
      if (fps < antes.fps * 1.12) {
        escala = antes.escala;
        desistiu = true;
        tamanho();
        return;
      }
      antes = null;
    }
    if (fps < 42 && document.hasFocus()) {
      if (++ruins >= 2 && escala > 0.6) {
        ruins = 0;
        antes = { fps, escala, pula: true };
        escala = escala > 0.8 ? 0.8 : 0.6;
        tamanho();
      }
    } else ruins = 0;
  }

  // ---------- retrato da entrada: a pessoa de perto, com o café desfocado atrás ----------
  const palco = new THREE.Scene(),
    camR = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
  let modelo: Pessoa | null = null;
  const luzR = () => {
    const k = [0.5, 0.42, 0.76],
      q = [-0.8, 0.25, -0.3] as const;
    return (
      [
        [1.02, 0.8],
        [0.76, 0.52],
        [0.55, 0.3],
      ] as const
    ).map(
      ([a, b], i) =>
        new THREE.Vector4(a * 0.62, ...(k.map((v, e) => v * b * 0.95 + q[e]! * [0.42, 0.24, 0.1][i]!) as Trio)),
    );
  };
  function retrato(p: Pessoa | null) {
    if (modelo && modelo !== p) {
      modelo.raiz.removeFromParent();
      modelo.luzFixa = false;
    }
    modelo = p;
    U.borra.value = p ? 1 : 0;
    chamas.forEach(m => {
      m.visible = !p;
    });
    transito.G.visible = !p && !arq.info.bairro.vazio;
    if (p) {
      palco.add(p.raiz);
      p.raiz.position.set(0, 0, 0);
      p.sombra.visible = false;
      p.luzFixa = true;
      luzR().forEach((v, i) => p.L.value[i]!.copy(v));
      cam.quer = cam.alto = Math.min(maior(), 6.4);
      [cam.x, cam.y] = plano(-6.6, 1.4, -4.4);
      recorta();
    }
  }
  function desenha() {
    r.clear();
    r.render(cena, camera);
    if (modelo) {
      const largo = L > 820;
      camR.aspect = L / A;
      camR.position.set(0, 1.42, largo ? 4.3 : 5.9);
      camR.lookAt(0, largo ? 1.02 : 1.08, 0);
      camR.setViewOffset(L, A, largo ? L * 0.16 : 0, largo ? 0 : A * 0.165, L, A);
      r.clearDepth();
      r.render(palco, camR);
    }
  }

  // ---------- clique ----------
  const raio = new THREE.Raycaster(),
    ponto = new THREE.Vector2(),
    caixas = ZONAS.flatMap(z =>
      [z.caixa, z.caixa2]
        .filter(c => c != null)
        .map(([a, b, c, d, e, f]) => ({
          z,
          b: new THREE.Box3(new THREE.Vector3(a, b, c), new THREE.Vector3(d, e, f)),
        })),
    ),
    Q = new THREE.Vector3(),
    bola = new THREE.Sphere();
  function pega<G extends Clicavel>(x: number, y: number, gente: Iterable<G> = []): Alvo<G> | null {
    raio.setFromCamera(ponto.set((x / L) * 2 - 1, 1 - (y / A) * 2), camera);
    const o = raio.ray.origin;
    let m: Alvo<G> | null = null,
      d = 1e9;
    const tenta = (p: THREE.Vector3 | null, o2: Alvo<G>) => {
      if (!p) return;
      const q = p.distanceTo(o);
      if (q < d) {
        d = q;
        m = o2;
      }
    };
    for (const g of gente)
      if (g.an === andar)
        for (const h of g.s >= 0 ? [0.6, 1.1] : [0.45, 1, 1.5]) {
          bola.set(V.set(g.x, h + g.p.raiz.position.y, g.z), 0.3);
          tenta(raio.ray.intersectSphere(bola, Q), { pessoa: g });
        }
    // os anúncios ficam dentro da área clicável do balcão, então valem mais do que ela
    const peca = dentro.acha(raio);
    if (peca) tenta(peca.ponto, { telao: peca.telao });
    else for (const c of caixas) if (c.z.an === andar) tenta(raio.ray.intersectBox(c.b, Q), { zona: c.z });
    ASSENTOS.forEach((a, i) => {
      if (a.an !== andar) return;
      bola.set(V.set(a.x, a.y + 0.55, a.z), 0.36);
      tenta(raio.ray.intersectSphere(bola, Q), { assento: i });
    });
    if (transito.G.visible) {
      const q = ceu.acha(raio);
      if (q) tenta(q.ponto, { telao: q.telao });
    }
    const t = -o.y / raio.ray.direction.y;
    if (t > 0 && t < d) m = { chao: [o.x + raio.ray.direction.x * t, o.z + raio.ray.direction.z * t] };
    return m;
  }
  const naTela = (x: number, y: number, z: number): [number, number, boolean] => {
    V.set(x, y, z).project(camera);
    return [((V.x + 1) / 2) * L, ((1 - V.y) / 2) * A, V.z < 1];
  };

  let tv = 0,
    tb = 0,
    tc = 0;
  const telhados = TORRES.filter(t => t.D < 130 && t.h > 15);
  let brilho = [0, 0, 0, 0],
    erro = -1;
  function atualiza(dt: number, t: number) {
    fogo +=
      (0.92 + Math.sin(t * 9.1) * 0.05 + Math.sin(t * 15.7 + 1) * 0.04 + (Math.random() - 0.5) * 0.1 - fogo) *
      Math.min(1, dt * 14);
    U.peso.value.set(HORA.value.x, HORA.value.y, HORA.value.z * fogo);
    fogoU.t.value = t;
    fogoU.forca.value = 0.75 + escuro * 0.25;
    for (const p of soltas) {
      const o = p.o,
        q = p.sprite;
      if (!q.visible) continue;
      o.t += dt;
      if (o.t > o.vida) {
        q.visible = false;
        continue;
      }
      o.vy += o.g * dt;
      q.position.x += o.vx * dt;
      q.position.y += o.vy * dt;
      if (o.g && q.position.y < 0.03) q.position.y = 0.03;
      q.position.z += o.vz * dt;
      const k = o.t / o.vida;
      q.scale.setScalar(Math.max(0.001, o.s * (1 + o.cresce * k) * Math.min(1, (1 - k) * 3, k * 9)));
    }
    if ((tv -= dt) < 0 && !andar) {
      tv = 0.5;
      solta('vapor', 1.05 + Math.random() * 0.3 - 0.15, 1.5, -4.75, { vy: 0.25, vida: 2, s: 0.16, cresce: 1.6 });
    }
    if ((tb -= dt) < 0 && transito.G.visible) {
      tb = 0.3;
      const [x, z] = BUEIROS[(Math.random() * BUEIROS.length) | 0]!;
      solta('fumaca', x + Math.random() * 0.3 - 0.15, CALCADA_Y + (andar ? DESCE : 0) + 0.1, z, {
        vx: 0.12,
        vy: 0.55 + Math.random() * 0.25,
        vida: 3.6,
        s: 0.7,
        cresce: 2.6,
      });
    }
    transito.atualiza(dt);
    dentro.atualiza(dt);
    if (transito.G.visible) ceu.atualiza(dt, t, r.domElement.height / cam.alto);
    if ((tc -= dt) < 0 && transito.G.visible && cam.alto > 16) {
      tc = 0.35;
      const q = telhados[(Math.random() * telhados.length) | 0]!;
      solta(
        'fumaca',
        q.x + (Math.random() - 0.5) * q.w * 0.4,
        CALCADA_Y + (andar ? DESCE : 0) + q.h + 0.6,
        q.z + (Math.random() - 0.5) * q.d * 0.4,
        { vx: 0.35, vy: 0.8 + Math.random() * 0.5, vida: 6, s: 1.5, cresce: 2.8 },
      );
    }
    tToque += dt;
    toque.material.opacity = Math.max(0, 0.8 - tToque * 1.7);
    toque.scale.setScalar(1 + tToque * 0.8);
    tapetes.forEach((q, i) => {
      const a = brilho[i] ?? 0;
      q.m.material.opacity = a > 0 ? a * (0.6 + Math.sin(t * 5) * 0.3) : 0;
      q.v.material.opacity = erro >= 0 && erro !== i ? 0.5 : 0;
    });
  }
  function acende(modo: 'todos' | 'certa' | 'nada', certa = -1) {
    brilho = [0, 1, 2, 3].map(i => (modo === 'todos' ? 0.75 : modo === 'certa' && i === certa ? 1 : 0));
    erro = modo === 'certa' ? certa : -1;
    tapetes.forEach(q => q.m.material.color.set(modo === 'certa' ? '#c8f0a0' : '#ffd896'));
  }
  hora(20);
  return {
    r,
    cena,
    camera,
    cam,
    transito,
    ceu,
    dentro,
    get cidade() {
      return !arq.info.bairro.vazio;
    }, // andar ainda sem a imagem do bairro
    segue,
    mira,
    rua,
    chega,
    zoom,
    arrasta,
    lanca,
    centra,
    prepara,
    mostra,
    get andar() {
      return andar;
    },
    hora,
    mede,
    pega,
    naTela,
    atualiza,
    solta,
    festa,
    marca,
    acende,
    retrato,
    desenha,
    mural: (n: Nota[]) => mural.pinta(...(ultimos = [n])),
    placar: (l: LinhaDoPlacar[], c: Omit<Casa, 'ok'>) => placar.pinta(...(ultimoPlacar = [l, c])),
    escuro: () => escuro,
    get escala() {
      return escala;
    },
  };
}
