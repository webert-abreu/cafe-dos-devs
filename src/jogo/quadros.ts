// Os anúncios de dentro do café: um pôster e uma plaquinha no salão, um quadro e uma plaquinha na biblioteca.
// São peças paradas: na biblioteca a troca só acontece quando a pessoa muda de andar, para não tirar o foco de quem estuda.
import * as THREE from 'three';
import { pincel } from './base.js';
import type { Telao } from './ceu.js';
import {
  ARTES,
  CONVITE,
  LETRA,
  desenhaDentro,
  latao,
  valendo,
  type Letreiro,
  type LugarDeDentro,
} from './letreiros.js';
import { luzEm, material, novaLuz } from './luz.js';
import { SALAS } from './planta.js';
import type { Trio } from './tipos.js';

type Pincel = CanvasRenderingContext2D;
interface Peca {
  an: 0 | 1;
  em: Trio;
  w: number;
  h: number;
  /** quanto a luz do lugar vale na peça */
  luz: number;
  /** altura na tela, em pontos, a partir da qual dá para ler */
  legivel: number;
  giro?: number;
  deita?: number;
  luminaria?: boolean;
  /** peça encostada numa parede faz sombra nela */
  parede?: boolean;
}
export const PECAS: Record<LugarDeDentro, Peca> = {
  parede: {
    an: 0,
    em: [2.7, 3.39, SALAS[0].z0 + 0.15],
    w: 0.92,
    h: 1.3,
    luz: 1.5,
    legivel: 70,
    luminaria: true,
    parede: true,
  },
  balcao: { an: 0, em: [-2, 0.62, -4.44], w: 1.2, h: 0.36, luz: 1.35, legivel: 24 },
  leitura: { an: 1, em: [4.42, 2.6, SALAS[1].z0 + 0.13], w: 1.36, h: 0.96, luz: 1.25, legivel: 52, parede: true },
  mesa: { an: 1, em: [1.5, 0.89, 2], w: 0.6, h: 0.227, luz: 1.2, legivel: 18, giro: 0.5, deita: -0.28 },
};

// sem patrocinador, a peça mostra arte da casa
const daCasa: Record<Exclude<LugarDeDentro, 'parede'>, (g: Pincel, w: number, h: number) => void> = {
  balcao: (g, w, h) => latao(g, w, h, 'CASA FUNDADA EM 2026', 'Café, código e jazz'),
  mesa: (g, w, h) => latao(g, w, h, 'RESERVADA PARA', 'quem está estudando'),
  leitura(g, w, h) {
    g.fillStyle = '#10231f';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(224,184,106,.6)';
    g.lineWidth = 3;
    g.strokeRect(26, 26, w - 52, h - 52);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#e0b86a';
    g.font = `700 92px ${LETRA}`;
    g.fillText('Silêncio', w / 2, h * 0.37);
    g.fillStyle = '#efe3cb';
    g.font = `500 40px ${LETRA}`;
    g.fillText('Tem gente compilando', w / 2, h * 0.57);
    g.fillText('uma ideia aqui', w / 2, h * 0.67);
  },
};

export function criaQuadros(grupos: readonly THREE.Object3D[]) {
  let previa: Letreiro | null = null,
    andar = 0,
    relogio = 0;
  const logos = new Map<string, HTMLImageElement>();
  const lista = (Object.entries(PECAS) as [LugarDeDentro, Peca][]).map(([lugar, p]) => {
    const { w: W, h: H } = ARTES[lugar],
      c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const L = novaLuz(),
      G = new THREE.Group(),
      metal = material({ tinta: '#7d5a26', brilho: 0.9, L }),
      poe = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
        const o = new THREE.Mesh(geo, m);
        o.position.set(x, y, z);
        G.add(o);
        return o;
      },
      borda = p.parede ? 0.05 : 0.015;
    if (p.parede) {
      const s = document.createElement('canvas');
      s.width = s.height = 128;
      const g = pincel(s);
      g.shadowColor = '#000';
      g.shadowBlur = 20;
      g.shadowOffsetX = 200;
      g.fillRect(-176, 24, 80, 80);
      poe(
        new THREE.PlaneGeometry(p.w * 1.6, p.h * 1.6),
        new THREE.MeshBasicMaterial({
          map: new THREE.CanvasTexture(s),
          transparent: true,
          opacity: 0.6,
          depthWrite: false,
        }),
        0.03,
        -0.07,
        -0.024,
      );
    }
    poe(new THREE.BoxGeometry(p.w + borda * 2, p.h + borda * 2, 0.045), metal, 0, 0, 0);
    const frente = poe(
      new THREE.PlaneGeometry(p.w, p.h),
      material({ mapa: tex, brilho: p.parede ? 0.08 : 0.5, L, lados: THREE.FrontSide }),
      0,
      0,
      0.026,
    );
    if (p.luminaria) {
      poe(new THREE.BoxGeometry(0.025, 0.025, 0.2), metal, 0, p.h / 2 + 0.13, 0.08);
      poe(new THREE.CylinderGeometry(0.038, 0.038, p.w * 0.6, 14).rotateZ(Math.PI / 2), metal, 0, p.h / 2 + 0.12, 0.18);
      poe(
        new THREE.PlaneGeometry(p.w * 0.54, 0.03).rotateX(0.9),
        new THREE.MeshBasicMaterial({ color: '#ffe2a8', toneMapped: false }),
        0,
        p.h / 2 + 0.086,
        0.205,
      );
    }
    G.position.set(...p.em);
    G.rotation.set(p.deita ?? 0, p.giro ?? 0, 0, 'YXZ');
    grupos[p.an]!.add(G);
    return { lugar, p, g: pincel(c), W, H, tex, L, frente, vez: 0, anuncio: null as Letreiro | null };
  });
  type Item = (typeof lista)[number];

  const logo = (a: Letreiro): HTMLImageElement | null => {
    if (!a.logo) return null;
    let i = logos.get(a.logo);
    if (!i) {
      i = new Image();
      i.onload = () => lista.forEach(q => q.anuncio === a && pinta(q));
      i.src = a.logo;
      logos.set(a.logo, i);
    }
    return i.complete ? i : null;
  };
  function pinta(q: Item): void {
    const pagos = valendo(q.lugar);
    q.anuncio = previa ?? pagos[q.vez % pagos.length] ?? (q.lugar === 'parede' ? CONVITE : null);
    q.g.save();
    q.g.clearRect(0, 0, q.W, q.H);
    if (q.anuncio) desenhaDentro(q.g, q.lugar, q.anuncio, logo(q.anuncio));
    else if (q.lugar !== 'parede') daCasa[q.lugar](q.g, q.W, q.H);
    q.g.restore();
    q.tex.needsUpdate = true;
  }
  const passa = (an: number): void =>
      lista.forEach(q => {
        if (q.p.an !== an) return;
        q.vez++;
        pinta(q);
      }),
    ilumina = (): void =>
      lista.forEach(({ p, L }) => {
        if (p.an === andar) luzEm(p.em[0], p.em[1], p.em[2] + 0.45, L.value, p.luz);
      });
  const repinta = (): void => lista.forEach(pinta);
  repinta();
  document.fonts
    ?.load(`700 40px ${LETRA}`)
    .then(() => document.fonts.load(`500 40px ${LETRA}`))
    .then(repinta, () => {});

  const canto = new THREE.Vector3(),
    pontos = (q: Item): [Trio, Trio, Trio, Trio] =>
      (
        [
          [-1, 1],
          [1, 1],
          [1, -1],
          [-1, -1],
        ] as const
      ).map(([x, y]) => q.frente.localToWorld(canto.set((x * q.p.w) / 2, (y * q.p.h) / 2, 0)).toArray()) as [
        Trio,
        Trio,
        Trio,
        Trio,
      ];
  return {
    ilumina,
    /** a pessoa mudou de andar */
    mostra(an: number): void {
      andar = an;
      passa(an);
      ilumina();
    },
    /** no salão, os patrocinadores se revezam a cada minuto */
    atualiza(dt: number): void {
      if (andar || (relogio += dt) < 60) return;
      relogio = 0;
      passa(0);
    },
    anuncia(a: Letreiro | null): void {
      previa = a;
      repinta();
    },
    /** a peça que o raio acerta; arte da casa não conta */
    acha(raio: THREE.Raycaster): { ponto: THREE.Vector3; telao: Telao } | null {
      for (const q of lista) {
        const x = q.p.an === andar && q.anuncio && raio.intersectObject(q.frente, false)[0];
        if (x) {
          const [a, b, c] = q.p.em;
          return { ponto: x.point, telao: { lugar: q.lugar, anuncio: q.anuncio, em: [a, b + q.p.h / 2 + 0.12, c] } };
        }
      }
      return null;
    },
    vistos: () =>
      lista
        .filter(q => q.p.an === andar)
        .map(q => ({ lugar: q.lugar, anuncio: q.anuncio, alt: q.p.h, legivel: q.p.legivel, em: q.p.em })),
    /** os quatro cantos de cada peça na cena, para a foto da página /anuncie */
    cantos: () => lista.map(q => ({ lugar: q.lugar, an: q.p.an, cantos: pontos(q) })),
  };
}
