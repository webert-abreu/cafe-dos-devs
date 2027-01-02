// O que vive na cidade e no céu: estrelas, lua, luzes nos prédios, telões, avião, helicóptero, holofotes e fogos.
// Os prédios em si já vêm prontos na imagem; aqui só entra o que se mexe.
import * as THREE from 'three';
import { pincel } from './base.js';
import { CONVITE, desenhaAnuncio, valendo, type Letreiro, type LugarDeDentro, type LugarDeTelao } from './letreiros.js';
import type { Uniforme } from './luz.js';
import type { Trio } from './tipos.js';
import { CALCADA_Y } from './bairro.js';
import { BALIZAS, TELOES, TORRES } from './cidade.js';
import { ACIMA, DIREITA, OLHO, POSICAO, TRAS } from './olho.js';

type Pincel = CanvasRenderingContext2D;
/** Uma tela da casa, desenhada quadro a quadro. t: segundos desde que ela entrou. */
type Lamina = (g: Pincel, w: number, h: number, t: number) => void;
interface Tela {
  lugar: LugarDeTelao;
  g: Pincel;
  w: number;
  h: number;
  tex: THREE.CanvasTexture;
  m: THREE.MeshBasicMaterial;
  i: number;
  t: number;
  fila: (Letreiro | Lamina)[];
  anuncio: Letreiro | null;
}
/** Um telão, ou uma peça de dentro do café: o que mostra e onde está na cena. */
export interface Telao {
  lugar: LugarDeTelao | LugarDeDentro;
  anuncio: Letreiro | null;
  em: Trio;
}
/** Luz que pisca numa aeronave: x, y, cor, ritmo, fase e tamanho. */
type Pisca = [number, number, string, number, number, number];
interface Voador {
  G: THREE.Group;
  s: THREE.Sprite;
  l: [THREE.Sprite, number, number][];
  d: number;
}

const sorte = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647,
  r = sorte(515),
  LETRA = 'Lexend, "Segoe UI", system-ui, sans-serif';
const tela = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = pincel(c),
    tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return { g, w, h, tex };
};
const anoNovo = () => {
  const d = new Date();
  return d.getMonth() === 11 && d.getDate() === 31
    ? d.getFullYear() + 1
    : d.getMonth() === 0 && d.getDate() === 1
      ? d.getFullYear()
      : 0;
};

/** pai: grupo na altura da rua (desce quando se está na biblioteca). noite: de 0 a 1. */
export function criaCeu(pai: THREE.Object3D, noite: Uniforme<number>) {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches,
    U = { t: { value: 0 }, noite, px: { value: 20 } };
  // "alto" é um plano paralelo à imagem: x e y em medidas dela, e a distância até quem olha
  const alto = new THREE.Group();
  alto.matrixAutoUpdate = false;
  alto.matrix
    .makeBasis(new THREE.Vector3(...DIREITA), new THREE.Vector3(...ACIMA), new THREE.Vector3(...TRAS))
    .setPosition(...POSICAO);
  pai.add(alto);
  const em = <T extends THREE.Object3D>(o: T, u: number, v: number, d: number) => {
    o.position.set((u * d) / OLHO.dist, (v * d) / OLHO.dist, -d);
    return o;
  };

  // ---------- pontos de luz: estrelas (0), balizas (1) e janelas que acendem e apagam (2) ----------
  {
    const p: number[] = [],
      c: number[] = [],
      q: number[] = [],
      bota = (x: number, y: number, z: number, cor: Trio, fase: number, ritmo: number, tam: number, tipo: number) => {
        p.push(x, y, z);
        c.push(...cor);
        q.push(fase, ritmo, tam, tipo);
      },
      k = 410 / OLHO.dist,
      O = POSICAO,
      noCeu = (u: number, v: number) =>
        ([0, 1, 2] as const).map(i => O[i] + (DIREITA[i] * u + ACIMA[i] * v) * k - TRAS[i] * 410) as Trio;
    for (let i = 0; i < 420; i++) {
      const v = 26 + r() * 20,
        u = r() * 76 - 38,
        b = 0.25 + r() ** 3 * 0.75;
      bota(
        ...noCeu(u, v),
        r() < 0.25 ? [b, b * 0.86, b * 0.7] : [b * 0.82, b * 0.9, b],
        r() * 6.28,
        0.6 + r() * 2.2,
        0.11 + b * 0.13,
        0,
      );
    }
    BALIZAS.forEach(([x, y, z], i) =>
      bota(x, y + CALCADA_Y, z, [1, 0.16, 0.1], i * 1.7, 2.1 + (i % 3) * 0.35, 0.55, 1),
    );
    for (const t of TORRES) {
      if (t.D < 85) continue;
      for (let i = r() < 0.5 ? 1 : 2; i--;) {
        const f = r() < 0.5,
          y = 5 + r() * (t.h * (t.recuos ? 0.5 : 0.9) - 5),
          s = (r() - 0.5) * 0.8;
        bota(
          f ? t.x + t.w / 2 + 0.5 : t.x + t.w * s,
          y,
          f ? t.z + t.d * s : t.z + t.d / 2 + 0.5,
          r() < 0.2 ? [0.8, 0.9, 1] : [1, 0.78, 0.46],
          r() * 60,
          12 + r() * 30,
          (0.8 * OLHO.dist) / t.D,
          2,
        );
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('cor', new THREE.Float32BufferAttribute(c, 3));
    g.setAttribute('dado', new THREE.Float32BufferAttribute(q, 4));
    const o = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        uniforms: U,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `attribute vec3 cor; attribute vec4 dado; uniform float t, noite, px; varying vec3 vC; varying float vT; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); vT = dado.w; float n = smoothstep(.35, 1., noite), a;
        if (dado.w < .5) a = n * (${calmo ? '.8' : '.65 + .35 * sin(t * dado.y + dado.x)'}); else if (dado.w < 1.5) a = (.15 + .85 * noite) * ${calmo ? '.7' : '(.12 + .88 * smoothstep(.2, .75, sin(t * dado.y + dado.x)))'}; else a = n * smoothstep(.45, .5, abs(fract(${calmo ? '0.' : 't / dado.y'} + dado.x) * 2. - 1.)) * .9;
        vC = cor * a; gl_PointSize = max(dado.w > 1.5 ? 1. : 1.4, dado.z * px); }`,
        fragmentShader:
          'varying vec3 vC; varying float vT; void main() { vec2 q = gl_PointCoord * 2. - 1.; float d = length(q), a = vT > 1.5 ? step(abs(q.x), .72) : vT > .5 ? smoothstep(.34, .16, d) + .45 * pow(max(0., 1. - d), 2.) : smoothstep(1., .1, d); gl_FragColor = vec4(vC * a, 1.); }',
      }),
    );
    o.frustumCulled = false;
    o.renderOrder = 1;
    pai.add(o);
  }

  // ---------- lua ----------
  const lua = tela(256, 256);
  {
    const { g } = lua,
      h = g.createRadialGradient(128, 128, 30, 128, 128, 127);
    h.addColorStop(0, 'rgba(210,222,255,.55)');
    h.addColorStop(0.35, 'rgba(180,198,255,.16)');
    h.addColorStop(1, 'rgba(160,180,255,0)');
    g.fillStyle = h;
    g.fillRect(0, 0, 256, 256);
    g.beginPath();
    g.arc(128, 128, 44, 0, 7);
    g.fillStyle = '#f6f1e0';
    g.fill();
    g.clip();
    g.fillStyle = 'rgba(150,150,165,.35)';
    for (const [x, y, k] of [
      [112, 112, 13],
      [140, 122, 9],
      [122, 146, 11],
      [150, 148, 6],
      [104, 134, 6],
      [136, 98, 6],
    ] as const) {
      g.beginPath();
      g.arc(x, y, k, 0, 7);
      g.fill();
    }
  }
  const mLua = new THREE.SpriteMaterial({
      map: lua.tex,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
    }),
    sLua = em(new THREE.Sprite(mLua), -3.4, 34.6, 412);
  sLua.scale.setScalar((6.4 * 412) / OLHO.dist);
  sLua.renderOrder = 0;
  alto.add(sLua);

  // ---------- telões ----------
  const abre = (lugar: LugarDeTelao, w: number, h: number, i: number): Tela => {
    const c = tela(w, h);
    return {
      lugar,
      ...c,
      m: new THREE.MeshBasicMaterial({ map: c.tex, toneMapped: false }),
      i: 0,
      t: i * -2.4,
      fila: [],
      anuncio: null,
    };
  };
  const principal = abre('principal', 640, 328, 0),
    lateral = abre('lateral', 640, 328, 1),
    vertical = abre('vertical', 256, 512, 2),
    telas = [principal, lateral, vertical];
  const teloes = TELOES.map(([x, y, z, giro, w, h], i) => {
    const q = h > w ? vertical : i ? lateral : principal,
      o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), q.m);
    o.position.set(x, y + CALCADA_Y, z);
    o.rotation.y = giro;
    pai.add(o);
    return { o, q, w, h };
  });
  const neon = (g: Pincel, t: string, x: number, y: number, cor: string, tam: number, peso = 700) => {
    g.font = `${peso} ${tam}px ${LETRA}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = cor;
    g.shadowBlur = tam * 0.35;
    g.fillStyle = cor;
    g.fillText(t, x, y);
    g.shadowBlur = 0;
    g.fillStyle = 'rgba(255,255,255,.55)';
    g.fillText(t, x, y);
  };
  const lampadas = (g: Pincel, w: number, h: number, t: number, cor: string) => {
    const n = 26,
      m = 13;
    for (let i = 0; i < n * 2 + m * 2; i++) {
      const [x, y] =
        i < n
          ? [12 + ((w - 24) * i) / (n - 1), 11]
          : i < n + m
            ? [w - 11, 11 + ((h - 22) * (i - n)) / (m - 1)]
            : i < 2 * n + m
              ? [w - 12 - ((w - 24) * (i - n - m)) / (n - 1), h - 11]
              : [11, h - 11 - ((h - 22) * (i - 2 * n - m)) / (m - 1)];
      g.fillStyle = (i + ((t * 5) | 0)) % 3 ? 'rgba(255,190,90,.25)' : cor;
      g.beginPath();
      g.arc(x, y, 5, 0, 7);
      g.fill();
    }
  };
  const LAMINAS: [Lamina, Lamina, Lamina, Lamina, Lamina] = [
    (g, w, h, t) => {
      g.fillStyle = '#1b0a1e';
      g.fillRect(0, 0, w, h);
      lampadas(g, w, h, t, '#ffe2a0');
      neon(g, 'CAFÉ DOS DEVS', w / 2, 132, '#ff5f8f', 68);
      neon(g, 'aberto a noite inteira', w / 2, 220, '#5fe0ff', 34, 500);
    },
    (g, w, h, t) => {
      g.fillStyle = '#07130d';
      g.fillRect(0, 0, w, h);
      const l = 'git commit -m "estudei hoje"',
        n = Math.min(l.length, (t * 9) | 0);
      g.font = '600 33px Consolas, Menlo, monospace';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillStyle = '#58f29a';
      g.fillText('$ ' + l.slice(0, n) + ((t * 2) % 1 < 0.5 ? '▌' : ''), 38, 110);
      if (n >= l.length) {
        g.fillStyle = '#c9ffe0';
        g.fillText('1 café tomado, 0 bugs novos', 38, 180);
        g.fillStyle = '#7fa893';
        g.fillText('(por enquanto)', 38, 238);
      }
    },
    (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, '#0d1f5c');
      q.addColorStop(1, '#5a1a6b');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      neon(g, 'NOVA YORK', w / 2, 74, '#ffd166', 44, 600);
      neon(
        g,
        new Date().toLocaleTimeString('pt-BR', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit' }),
        w / 2,
        192,
        '#ffffff',
        138,
      );
    },
    (g, w, h, t) => {
      g.fillStyle = '#5c0d14';
      g.fillRect(0, 0, w, h);
      lampadas(g, w, h, t, '#ffd98a');
      neon(g, 'O BUG QUE SUMIU', w / 2, 122, '#ffd98a', 60);
      neon(g, 'um musical de suspense', w / 2, 194, '#ffffff', 33, 500);
      g.fillStyle = '#ffd98a';
      g.font = `600 30px ${LETRA}`;
      g.fillText('★ ★ ★ ★ ★', w / 2, 252);
    },
    (g, w, h, t) => {
      g.fillStyle = '#101418';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e0322b';
      g.fillRect(0, 0, w, 84);
      g.fillStyle = '#fff';
      g.font = `700 44px ${LETRA}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('ÚLTIMA HORA', w / 2, 45);
      g.font = `600 58px ${LETRA}`;
      g.textAlign = 'left';
      const s = 'Acabou o café. Devs pedem calma.     ';
      g.fillStyle = '#ffd166';
      const L = g.measureText(s).width,
        x = calmo ? -40 : (t * 150) % L;
      g.fillText(s + s, w * 0.1 - x, 200);
    },
  ];
  const lamAno =
    (ano: number): Lamina =>
    (g, w, h, t) => {
      const q = g.createLinearGradient(0, 0, w, h);
      q.addColorStop(0, '#120a3a');
      q.addColorStop(1, '#5c1140');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) {
        const a = i * 2.4,
          k = (t * 0.5 + i * 0.137) % 1;
        g.fillStyle = ['#ffd166', '#ff6b8b', '#6be0ff', '#fff'][i % 4]!;
        g.globalAlpha = 1 - k;
        g.fillRect(w / 2 + Math.cos(a) * k * w * 0.6, h / 2 + Math.sin(a) * k * h * 0.75, 6, 6);
      }
      g.globalAlpha = 1;
      neon(g, 'FELIZ', w / 2, 88, '#ffd166', 62);
      neon(g, String(ano), w / 2, 205, '#ffffff', 138);
    };
  const lamCafe: Lamina = (g, w, h, t) => {
    const q = g.createLinearGradient(0, 0, 0, h),
      k = calmo ? 0 : t * 40;
    q.addColorStop(0, `hsl(${k % 360} 80% 30%)`);
    q.addColorStop(1, `hsl(${(k + 90) % 360} 85% 45%)`);
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    neon(g, 'MAIS', w / 2, 70, '#fff', 66);
    neon(g, 'CAFÉ', w / 2, 142, '#fff', 66);
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,.7)';
    g.lineWidth = 9;
    for (const x of [-34, 0, 34]) {
      g.beginPath();
      for (let i = 0; i <= 10; i++) g.lineTo(w / 2 + x + Math.sin(i * 0.7 + (calmo ? 0 : t * 4)) * 7, 292 - i * 8);
      g.stroke();
    }
    g.fillStyle = '#fff';
    g.beginPath();
    g.roundRect(w / 2 - 68, 312, 136, 100, [8, 8, 46, 46]);
    g.fill();
    g.strokeStyle = '#fff';
    g.lineWidth = 15;
    g.beginPath();
    g.arc(w / 2 + 72, 350, 25, -1.4, 1.5);
    g.stroke();
    g.fillRect(w / 2 - 88, 424, 176, 11);
  };
  // cada telão alterna um anúncio e uma tela da casa; sem anúncio, uma das telas convida a anunciar
  const DUR = 7,
    logos = new Map<string, HTMLImageElement>(),
    logo = (a: Letreiro) => {
      if (!a.logo) return null;
      let i = logos.get(a.logo);
      if (!i) {
        i = new Image();
        i.src = a.logo;
        logos.set(a.logo, i);
      }
      return i.complete ? i : null;
    };
  let previa: Letreiro | null = null,
    tPinta = 0;
  function montaFila(q: Tela) {
    const ano = anoNovo(),
      casa: Lamina[] =
        q.lugar === 'vertical'
          ? [lamCafe]
          : ano
            ? [lamAno(ano), LAMINAS[0], LAMINAS[2]]
            : q.lugar === 'lateral'
              ? [LAMINAS[1], LAMINAS[4], LAMINAS[0]]
              : LAMINAS,
      pagos = valendo(q.lugar);
    if (previa) {
      q.fila = [previa];
      q.i = 0;
      return;
    }
    q.fila = pagos.length
      ? Array.from({ length: Math.max(pagos.length, casa.length) }, (_, i) => [
          pagos[i % pagos.length]!,
          casa[i % casa.length]!,
        ]).flat()
      : [...casa.slice(0, 1), CONVITE, ...casa.slice(1)];
    q.i = 0;
  }
  function pintaTeloes(t: number, dt: number) {
    for (const q of telas) {
      if ((q.t += dt) > DUR) {
        q.t = 0;
        if (++q.i >= q.fila.length) montaFila(q);
      }
      if (!q.fila.length) montaFila(q);
      const l = q.fila[q.i],
        { g, w, h } = q;
      if (!l) continue;
      q.anuncio = typeof l === 'function' ? null : l;
      g.save();
      if (typeof l !== 'function') desenhaAnuncio(g, w, h, l, calmo ? 9 : Math.max(0, q.t), logo(l));
      else l(g, w, h, calmo ? 9 : l === lamCafe ? t : Math.max(0, q.t));
      g.restore();
      if (!calmo && q.t >= 0 && q.t < 0.35) {
        g.fillStyle = `rgba(255,255,255,${0.5 - q.t * 1.4})`;
        g.fillRect(0, 0, w, h);
      }
      q.tex.needsUpdate = true;
    }
  }
  // o telão que o raio acerta, e onde ele está na cena
  const ponta = new THREE.Vector3();
  const acha = (raio: THREE.Raycaster): { ponto: THREE.Vector3; telao: Telao } | null => {
    const x = raio.intersectObjects(
        teloes.map(t => t.o),
        false,
      )[0],
      t = x && teloes.find(t => t.o === x.object);
    return x && t
      ? {
          ponto: x.point,
          telao: {
            lugar: t.q.lugar,
            anuncio: t.q.anuncio,
            em: t.o
              .getWorldPosition(ponta)
              .toArray()
              .map((v, i) => (i === 1 ? v + t.h / 2 + 0.4 : v)) as Trio,
          },
        }
      : null;
  };

  // ---------- avião e helicóptero ----------
  const silhueta = (f: (g: Pincel) => void) => {
      const c = tela(128, 64);
      c.g.fillStyle = c.g.strokeStyle = '#fff';
      f(c.g);
      return new THREE.SpriteMaterial({ map: c.tex, transparent: true, depthWrite: false, toneMapped: false });
    },
    brilho = tela(64, 64);
  {
    const g = brilho.g.createRadialGradient(32, 32, 1, 32, 32, 31);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.2, 'rgba(255,255,255,.7)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    brilho.g.fillStyle = g;
    brilho.g.fillRect(0, 0, 64, 64);
  }
  const mAviao = silhueta(g => {
      g.beginPath();
      g.moveTo(122, 33);
      g.quadraticCurveTo(108, 26, 92, 27);
      g.lineTo(28, 27);
      g.lineTo(12, 8);
      g.lineTo(4, 8);
      g.lineTo(12, 33);
      g.quadraticCurveTo(20, 39, 40, 39);
      g.lineTo(100, 39);
      g.quadraticCurveTo(116, 38, 122, 33);
      g.fill();
      g.beginPath();
      g.moveTo(74, 34);
      g.lineTo(42, 56);
      g.lineTo(34, 56);
      g.lineTo(50, 34);
      g.fill();
    }),
    mHeli = silhueta(g => {
      g.beginPath();
      g.ellipse(84, 36, 24, 15, 0, 0, 7);
      g.fill();
      g.fillRect(14, 30, 56, 6);
      g.fillRect(10, 18, 6, 22);
      g.fillRect(82, 14, 4, 10);
      g.fillRect(34, 11, 100, 4);
      g.fillRect(66, 55, 42, 4);
      g.fillRect(74, 48, 3, 9);
      g.fillRect(96, 48, 3, 9);
    });
  const voa = (m: THREE.SpriteMaterial, tam: number, d: number, luzes: Pisca[]): Voador => {
    const G = new THREE.Group(),
      k = d / OLHO.dist,
      s = new THREE.Sprite(m);
    s.scale.set(tam * k, (tam * k) / 2, 1);
    s.renderOrder = 2;
    G.add(s);
    const l = luzes.map(([x, y, cor, ritmo, fase, t]): [THREE.Sprite, number, number] => {
      const q = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: brilho.tex,
          color: cor,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      q.position.set(x * tam * k, y * tam * k, 0.5);
      q.scale.setScalar(t * k);
      q.renderOrder = 3;
      G.add(q);
      return [q, ritmo, fase];
    });
    alto.add(G);
    return { G, s, l, d };
  };
  const aviao = voa(mAviao, 1.5, 395, [
      [-0.45, 0.16, '#ff3b2a', 1.1, 0, 0.7],
      [0.0, -0.2, '#ffffff', 1.1, 0.5, 0.9],
      [0.44, 0, '#54ff8f', 0, 0, 0.35],
    ]),
    heli = voa(mHeli, 1.25, 225, [
      [-0.42, 0.06, '#ff3b2a', 1.5, 0, 0.7],
      [0.2, -0.18, '#fff1cf', 0, 0, 0.8],
    ]);
  const pisca = (v: Voador, t: number, n: number) => {
    for (const [q, ritmo, fase] of v.l)
      q.material.opacity = (0.25 + 0.75 * n) * (ritmo ? ((t * ritmo + fase) % 1 < 0.16 ? 1 : 0.04) : 0.8);
    v.s.material.color.setRGB(0.34 - 0.3 * n, 0.38 - 0.33 * n, 0.46 - 0.38 * n);
  };

  // ---------- holofotes por trás dos prédios ----------
  const mFacho = new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader:
      'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader:
      'varying vec2 u; uniform float noite; void main() { float x = abs(u.x * 2. - 1.), l = mix(.06, 1., u.y), a = smoothstep(l, l * .25, x) * pow(1. - u.y, 1.4) * smoothstep(.4, 1., noite); gl_FragColor = vec4(vec3(.62, .72, 1.) * a * .2, 1.); }',
  });
  const fachos = (
    [
      [-19, 0.3, 0.16, 0],
      [-17.6, 0.24, 0.13, 2],
      [23, 0.28, 0.15, 4],
    ] as const
  ).map(([u, a, w, f]) => {
    const k = 320 / OLHO.dist,
      m = em(new THREE.Mesh(new THREE.PlaneGeometry(4.4 * k, 24 * k).translate(0, 12 * k, 0), mFacho), u, 25, 320);
    m.renderOrder = 1;
    alto.add(m);
    return { m, a, w, f };
  });

  // ---------- fogos de artifício ----------
  const N = 170,
    CORES = ['#ffd166', '#ff5f7e', '#6be0ff', '#9bff8f', '#ffffff', '#c78bff'].map(c => new THREE.Color(c)),
    gF = new THREE.BufferGeometry();
  {
    const p: number[] = [];
    for (let i = 0; i < N; i++) {
      const a = r() * 6.28,
        z = r() * 2 - 1,
        k = Math.sqrt(1 - z * z) * (0.82 + r() * 0.3);
      p.push(Math.cos(a) * k, Math.sin(a) * k, r());
    }
    gF.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  }
  const bombas = Array.from({ length: 5 }, () => {
    const u = { v: { value: 9 }, R: { value: 1 }, cor: { value: CORES[0]! }, px: U.px },
      o = new THREE.Points(
        gF,
        new THREE.ShaderMaterial({
          uniforms: u,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          vertexShader: `uniform float v, R, px; varying float a; void main() { vec3 p; if (v < 0.) { p = vec3(0., v * 1.1 * R - position.z * .16 * R, 0.); a = position.z < .12 ? .7 : 0.; } else { float e = 1. - exp(-2.6 * v); p = vec3(position.xy * R * e, 0.); p.y -= .11 * R * v * v; a = pow(max(0., 1. - v / 2.3), 1.3) * (v > .9 ? .45 + .55 * step(.4, fract(position.z * 17. + v * 7.)) : 1.); } gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_PointSize = max(1.6, (.24 - v * .05) * px); }`,
          fragmentShader:
            'uniform vec3 cor; varying float a; void main() { float d = length(gl_PointCoord * 2. - 1.); gl_FragColor = vec4(mix(cor, vec3(1.), smoothstep(.5, 0., d) * .6) * smoothstep(1., .1, d) * a, 1.); }',
        }),
      );
    o.frustumCulled = false;
    o.visible = false;
    o.renderOrder = 2;
    alto.add(o);
    return { o, u };
  });
  let festa = 0,
    tFogo = 0;
  const sobe = () => {
    const b = bombas.find(b => !b.o.visible);
    if (!b) return;
    em(b.o, Math.random() * 46 - 23, 31.5 + Math.random() * 6, 300);
    b.u.v.value = -1.1;
    b.u.R.value = ((2.4 + Math.random() * 2.4) * 300) / OLHO.dist;
    b.u.cor.value = CORES[(Math.random() * CORES.length) | 0]!;
    b.o.visible = true;
  };

  const giros = calmo ? 0 : 1;
  /** px: pontos da tela para cada medida da imagem. */
  function atualiza(dt: number, t: number, px: number) {
    const n = noite.value,
      noturno = Math.min(1, Math.max(0, (n - 0.4) / 0.5));
    U.t.value = t;
    U.px.value = px;
    mLua.opacity = noturno;
    sLua.visible = noturno > 0;
    const claro = 0.55 + 0.45 * n;
    for (const q of telas) q.m.color.setScalar(claro);
    if ((tPinta += dt) > (calmo ? 1 : 0.16)) {
      pintaTeloes(t, tPinta);
      tPinta = 0;
    }
    if (giros) {
      const k = (t / 64) % 1;
      em(aviao.G, 44 - k * 88, 38.2 - k * 1.4, aviao.d);
      aviao.s.center.set(0.5, 0.5);
      aviao.s.scale.x = -Math.abs(aviao.s.scale.x);
      pisca(aviao, t, noturno);
      const a = t * 0.085;
      em(heli.G, 9 + Math.sin(a) * 19, 31.4 + Math.sin(a * 2.3) * 1.3, heli.d);
      heli.s.scale.x = Math.abs(heli.s.scale.x) * (Math.cos(a) < 0 ? -1 : 1);
      pisca(heli, t, noturno);
    } else aviao.G.visible = heli.G.visible = false;
    for (const f of fachos) {
      f.m.visible = noturno > 0;
      f.m.rotation.z = Math.sin(t * f.w * giros + f.f) * f.a;
    }
    festa -= dt;
    if (giros && noturno > 0.6 && (festa > 0 || anoNovo()) && (tFogo -= dt) < 0) {
      tFogo = festa > 0 ? 0.35 + Math.random() * 0.6 : 1.2 + Math.random() * 3.5;
      sobe();
    }
    for (const b of bombas) if (b.o.visible && (b.u.v.value += dt) > 2.3) b.o.visible = false;
  }
  return {
    atualiza,
    fogos: (s: number) => {
      festa = s;
      tFogo = 0;
    },
    acha,
    anuncia(a: Letreiro | null) {
      previa = a;
      for (const q of telas) {
        montaFila(q);
        q.t = 0;
      }
    },
    vistos: () =>
      teloes.map(t => ({
        lugar: t.q.lugar,
        anuncio: t.q.anuncio,
        alt: t.h,
        em: t.o.getWorldPosition(ponta).toArray() as Trio,
      })),
  };
}
