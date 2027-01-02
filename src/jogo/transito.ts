// Os carros ao vivo: a rua, os prédios e os carros parados já vêm na imagem; aqui andam os que passam.
import * as THREE from 'three';
import { CALCADA_Y, DESCE, MEIO_FIO, POSTES, SEMAFOROS } from './bairro.js';
import { carro, type Molde3D } from './carros.js';
import { COR_DIA, EXPO, FILME, HORA, ILUMINA, novaLuz, type Luz3, type Uniforme } from './luz.js';
import { criaRotas, FUNDO, type Luz, type Veiculo } from './rotas.js';
import { pincel } from './base.js';

const CHAO = CALCADA_Y - MEIO_FIO,
  /** tipo, cor e se fica dando voltas no quarteirão */
  FROTA: [Veiculo, string, boolean?][] = [
    ['taxi', '#e8a90c', true],
    ['taxi', '#e8a90c', true],
    ['taxi', '#e8a90c'],
    ['sedan', '#20242b', true],
    ['sedan', '#7d1a17'],
    ['suv', '#e4e6e8'],
    ['suv', '#1d3a5c', true],
    ['hatch', '#1f5a46'],
    ['furgao', '#2c62a8'],
    ['onibus', '#ffffff'],
    ['taxi', '#e8a90c'],
    ['taxi', '#e8a90c'],
    ['sedan', '#20242b'],
    ['suv', '#e4e6e8'],
    ['taxi', '#e8a90c'],
    ['hatch', '#1f5a46'],
  ];
const lataria = (L: Uniforme<Luz3>, freio: Uniforme<number>, noite: Uniforme<number>) =>
  new THREE.ShaderMaterial({
    vertexColors: true,
    uniforms: { L, freio, noite, expo: EXPO, hora: HORA, corDia: COR_DIA, brilho: { value: 0.25 } },
    vertexShader:
      'attribute float liso; varying vec3 vN, vP, vC; varying float vL; void main() { vC = color; vL = liso; vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 vN, vP, vC; varying float vL; uniform vec3 hora, corDia; uniform float freio, noite;
${FILME}
${ILUMINA}
void main() { if (vL < -.5) { float f = vL < -2.5 ? .55 + noite : vL < -1.5 ? .35 + .5 * noite + freio * 2.2 : .5 + 1.1 * noite; gl_FragColor = vec4(filme(vC * f), 1.); return; }
  vec3 n = normalize(vN), v = normalize(cameraPosition - vP), r = reflect(-v, n); float nv = max(dot(n, v), 0.), f = .04 + .96 * pow(1. - nv, 5.), a = atan(r.x, r.z), faixa = (r.y - .14) / .2;
  vec3 escuro = mix(vec3(.018, .026, .052), vec3(.42, .26, .13), exp(-faixa * faixa) * (.45 + .55 * smoothstep(-.3, .8, sin(a * 11.) * sin(a * 5. + 1.)))), claro = mix(vec3(.24, .24, .25), vec3(.85, .93, 1.05), smoothstep(-.04, .32, r.y)), ceu = escuro * hora.x + claro * corDia * hora.y;
  vec3 c = ilumina(vC, n, v) + ceu * (vL > 1.5 ? .1 + f : vL > .5 ? .035 + f * .8 : f * .12); gl_FragColor = vec4(filme(c), 1.); }`,
  });
const pinta = (w: number, h: number, f: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(pincel(c), w, h);
  return new THREE.CanvasTexture(c);
};

export function criaTransito(cena: THREE.Object3D, noite: Uniforme<number>) {
  const G = new THREE.Group(),
    luzes = POSTES.map(([x, z, i]) => [x, CALCADA_Y + 3.32, z, i * 2] as const),
    moldes: Record<string, Molde3D> = {},
    rotas = criaRotas(
      FROTA.map(([tipo, cor, fixo]) => ({ tipo, fixo, L: (moldes[tipo + cor] ??= carro(tipo, cor)).L })),
    );
  cena.add(G);
  const mancha = pinta(64, 128, (g, w, h) => {
      g.filter = 'blur(6px)';
      g.fillStyle = '#000';
      g.fillRect(12, 12, w - 24, h - 24);
    }),
    facho = pinta(128, 256, (g, w, h) => {
      for (const s of [0.36, 0.64]) {
        const d = g.createRadialGradient(w * s, h * 0.1, 2, w * s, h * 0.3, h * 0.62);
        d.addColorStop(0, 'rgba(255,214,150,.75)');
        d.addColorStop(0.35, 'rgba(255,205,140,.3)');
        d.addColorStop(1, 'rgba(255,200,130,0)');
        g.fillStyle = d;
        g.fillRect(0, 0, w, h);
      }
      g.globalCompositeOperation = 'destination-in';
      const q = g.createLinearGradient(0, 0, w, 0);
      q.addColorStop(0, 'rgba(0,0,0,0)');
      q.addColorStop(0.3, '#000');
      q.addColorStop(0.7, '#000');
      q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
    });
  const mS = new THREE.MeshBasicMaterial({ map: mancha, transparent: true, opacity: 0.62, depthWrite: false }),
    mF = new THREE.MeshBasicMaterial({
      map: facho,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  const vivos = rotas.carros.map((q, i) => {
    const m = moldes[FROTA[i]![0] + FROTA[i]![1]]!,
      L = novaLuz(),
      freio = { value: 0 },
      o = new THREE.Group(),
      s = new THREE.Mesh(new THREE.PlaneGeometry(m.w * 2 + 0.75, m.L + 0.75).rotateX(-Math.PI / 2), mS),
      f = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 8)
          .rotateX(-Math.PI / 2)
          .rotateY(Math.PI)
          .translate(0, 0, m.L / 2 + 3.9),
        mF,
      );
    s.position.y = 0.015;
    f.position.y = 0.02;
    s.renderOrder = f.renderOrder = 1;
    o.add(new THREE.Mesh(m.geo, lataria(L, freio, noite)), s, f);
    o.visible = false; // até a primeira volta o carro não tem lugar na rua
    G.add(o);
    return { q, o, L: L.value, freio, f };
  });
  // luzes dos semáforos que dá para ver daqui
  const COR: Record<Luz, [string, string]> = {
      verde: ['#0b2a18', '#35ff8c'],
      amarelo: ['#2b2008', '#ffc02e'],
      vermelho: ['#2a0b08', '#ff3b22'],
    },
    faróis = SEMAFOROS.filter(s => Math.sin(s.r) + Math.cos(s.r) > 0).map(s => ({
      s,
      l: (['vermelho', 'amarelo', 'verde'] as const).map((c, i) => {
        const m = new THREE.Mesh(
          new THREE.CircleGeometry(0.125, 20),
          new THREE.MeshBasicMaterial({ color: COR[c][0] }),
        );
        m.position.set(s.x + Math.sin(s.r) * 0.2, CALCADA_Y + s.y + 0.34 - i * 0.34, s.z + Math.cos(s.r) * 0.2);
        m.rotation.y = s.r;
        G.add(m);
        return [c, m] as const;
      }),
    }));
  function ilumina(x: number, z: number, L: Luz3) {
    // o que os postes e o céu jogam em cima do carro
    const n = HORA.value.x,
      d = HORA.value.y,
      c = COR_DIA.value,
      y = 0.9;
    for (const [k, a, b, e] of [
      [0, 0.035, 0.85, c.r],
      [1, 0.042, 0.95, c.g],
      [2, 0.07, 1.05, c.b],
    ] as const) {
      const v = a * n + b * 0.8 * d * e;
      L[k].set(v * 0.62, 0, v * 0.5, 0);
    }
    for (const [lx, ly, lz, i] of luzes) {
      const X = lx - x,
        Y = ly + 0.3 - y,
        Z = lz - z,
        r2 = X * X + Y * Y + Z * Z;
      if (r2 > 220) continue;
      const r = Math.sqrt(r2),
        e = (i * n) / Math.max(3, r2) / Math.PI;
      for (const [k, q] of [
        [0, 1],
        [1, 0.64],
        [2, 0.34],
      ] as const) {
        const v = e * q;
        L[k].x += v * 0.25;
        L[k].y += (v * 0.5 * X) / r;
        L[k].z += (v * 0.5 * Y) / r;
        L[k].w += (v * 0.5 * Z) / r;
      }
    }
  }
  function atualiza(dt: number) {
    if (!G.visible) return;
    rotas.anda(Math.min(dt, 0.1));
    for (const { q, o, L, freio } of vivos) {
      o.visible = !!q.c && q.x < 45 && q.z < 45 && q.x > 1 - FUNDO && q.z > 1 - FUNDO;
      if (!o.visible) continue;
      o.position.set(q.x, CHAO, q.z);
      o.rotation.y = q.r;
      freio.value = q.freia;
      ilumina(q.x, q.z, L);
    }
    mF.opacity = 0.55 * noite.value;
    for (const { s, l } of faróis) {
      const a = rotas.sinal(s.mao);
      for (const [c, m] of l) m.material.color.set(COR[c][a === c ? 1 : 0]);
    }
  }
  return {
    G,
    rotas,
    atualiza,
    andar: (an: number) => {
      G.position.y = an ? DESCE : 0;
    },
  };
}
