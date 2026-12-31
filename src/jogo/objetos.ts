// Os objetos que andam com as pessoas: notebook, xícaras e o enfeite de mesa.
import * as THREE from 'three';
import { Molde, caixa, cil, cubo, rosca, torno } from './modelos.js';
import { pincel } from './base.js';
import { EXPO, FILME, material, type Luz3, type Uniforme } from './luz.js';
import { pacote, textura } from './pacote.js';
import { CARDAPIO } from './regras.js';
import type { Par } from './tipos.js';

type Pinta = (g: CanvasRenderingContext2D) => void;

export const vapor: { solta: ((x: number, y: number, z: number, forca?: number) => void) | null } = { solta: null }; // a cena liga o vapor aqui

const xicaras = new Map<string, THREE.BufferGeometry>();
export function geoXicara(id: string) {
  const ja = xicaras.get(id);
  if (ja) return ja;
  const c = CARDAPIO.find(x => x.id === id) ?? CARDAPIO[0]!,
    b = new Molde();
  if (id === 'gelado') {
    b.add(
      torno(
        [
          [0, 0],
          [0.03, 0],
          [0.036, 0.012],
          [0.043, 0.13],
          [0.045, 0.14],
          [0.041, 0.14],
          [0.034, 0.02],
          [0, 0.016],
        ] as Par[],
        24,
      ),
      [0, 0, 0],
      { c: '#c3cfd1' },
    );
    b.add(cil(0.0405, 0.034, 0.1, 20), [0, 0.07, 0], { c: c.cor });
    for (let i = 0; i < 3; i++)
      b.add(caixa(0.02, 0.02, 0.02, 0.004), [Math.cos(i * 2.1) * 0.018, 0.12, Math.sin(i * 2.1) * 0.018], {
        c: '#dfe9ec',
        r: [i, i, 0.4],
      });
    b.add(cil(0.003, 0.003, 0.17, 8), [0.012, 0.13, 0], { c: '#3a2c22', r: [0, 0, -0.18] });
  } else {
    b.add(
      torno(
        [
          [0, 0],
          [0.024, 0],
          [0.026, 0.006],
          [0.04, 0.03],
          [0.045, 0.062],
          [0.0465, 0.068],
          [0.0435, 0.068],
          [0.0415, 0.058],
          [0.034, 0.024],
          [0, 0.014],
        ] as Par[],
        28,
      ),
      [0, 0.012, 0],
      { c: c.louca },
    );
    b.add(cil(0.0425, 0.041, 0.004, 24), [0, 0.068, 0], { c: c.cor });
    if (id === 'cappuccino' || id === 'chocolate') b.add(cil(0.03, 0.034, 0.006, 18), [0, 0.07, 0], { c: '#e9d6b8' });
    b.add(rosca(0.019, 0.0045, Math.PI * 2, 14), [-0.055, 0.046, 0], { c: c.louca });
    b.add(
      torno(
        [
          [0, 0],
          [0.035, 0],
          [0.072, 0.01],
          [0.076, 0.014],
          [0.07, 0.014],
          [0.036, 0.006],
          [0, 0.006],
        ] as Par[],
        28,
      ),
      [0, 0, 0],
      { c: c.louca },
    );
  }
  const g = b.geo();
  xicaras.set(id, g);
  return g;
}

// notebook de alumínio, teclado de verdade e código na tela
interface Notebook {
  base: THREE.BufferGeometry;
  teclado: THREE.Texture;
  telas: THREE.Texture[];
  geoTampo: THREE.BufferGeometry;
  geoTela: THREE.BufferGeometry;
}
let pronto: Notebook | null = null;
const CODIGO = [
  [
    ['import ', 'numpy ', 'as ', 'np'],
    [''],
    ['def ', 'softmax', '(x):'],
    ['    e = np.', 'exp', '(x - x.', 'max', '())'],
    ['    return ', 'e / e.', 'sum', '()'],
    [''],
    ['pesos = np.random.', 'randn', '(8, 3)'],
    ['for ', 'epoca ', 'in ', 'range', '(200):'],
    ['    saida = ', 'softmax', '(x @ pesos)'],
    ['    erro = saida - alvo'],
    ['    pesos -= ', '0.1 ', '* x.T @ erro'],
  ],
  [
    ['app.', 'get', "('/cafes', ", 'async ', '(req, res) => {'],
    ['  const ', 'lista = ', 'await ', 'db.cafes.', 'find', '()'],
    ['  res.', 'json', '(lista)'],
    ['})'],
    [''],
    ['app.', 'post', "('/pedido', ", 'async ', '(req, res) => {'],
    ['  const ', 'p = ', 'await ', 'cria', '(req.body)'],
    ['  res.', 'status', '(201).', 'json', '(p)'],
    ['})'],
    [''],
    ['app.', 'listen', '(3000)'],
  ],
  [
    ['SELECT ', 'pessoa, ', 'sum', '(minutos) '],
    ['FROM ', 'estudos'],
    ['WHERE ', "dia >= '2026-12-01'"],
    ['GROUP BY ', 'pessoa'],
    ['ORDER BY ', '2 ', 'DESC'],
    ['LIMIT ', '10;'],
    [''],
    ['-- 4 linhas em 12 ms'],
    ['CREATE INDEX ', 'por_dia'],
    ['  ON ', 'estudos (dia, pessoa);'],
  ],
];
function prepara(): Notebook {
  const f = (w: number, h: number, d: Pinta) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    d(pincel(c));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const teclado = f(512, 352, (g: CanvasRenderingContext2D) => {
    g.fillStyle = '#a9adb0';
    g.fillRect(0, 0, 512, 352);
    g.fillStyle = '#85898c';
    g.fillRect(30, 26, 452, 184);
    for (let l = 0; l < 6; l++)
      for (let i = 0; i < 14; i++) {
        if (l === 5 && i > 3 && i < 9) continue;
        g.fillStyle = '#17191c';
        g.fillRect(33 + i * 32, 29 + l * 30, 28, 26);
        g.fillStyle = 'rgba(230,235,240,.6)';
        g.fillRect(43 + i * 32, 38 + l * 30, 7, 7);
      }
    g.fillStyle = '#17191c';
    g.fillRect(161, 179, 156, 26);
    g.fillStyle = '#9a9ea1';
    g.fillRect(166, 226, 180, 108);
    g.strokeStyle = '#7d8184';
    g.strokeRect(166, 226, 180, 108);
  });
  const cor = ['#c792ea', '#d6deeb', '#82aaff', '#d6deeb', '#ecc48d'];
  const telas = CODIGO.map(l =>
    f(512, 320, (g: CanvasRenderingContext2D) => {
      g.fillStyle = '#0d1822';
      g.fillRect(0, 0, 512, 320);
      g.fillStyle = '#152533';
      g.fillRect(0, 0, 512, 26);
      g.fillRect(0, 26, 74, 294);
      ['#ff5f57', '#febc2e', '#28c840'].forEach((q, i) => {
        g.fillStyle = q;
        g.beginPath();
        g.arc(16 + i * 16, 13, 5, 0, 7);
        g.fill();
      });
      for (let i = 0; i < 8; i++) {
        g.fillStyle = '#2f4a5f';
        g.fillRect(12, 44 + i * 24, 30 + ((i * 17) % 26), 6);
      }
      g.font = '600 17px Consolas, monospace';
      g.textBaseline = 'middle';
      l.forEach((q, i) => {
        let x = 112;
        g.fillStyle = '#4c6478';
        g.fillText(String(i + 1), 84, 46 + i * 24);
        q.forEach((s, k) => {
          g.fillStyle = s.startsWith('--') ? '#637777' : cor[k % 5]!;
          g.fillText(s, x, 46 + i * 24);
          x += g.measureText(s).width;
        });
      });
    }),
  );
  const b = new Molde();
  b.add(caixa(0.33, 0.016, 0.23, 0.007), [0, 0.008, 0], { c: '#a2a6a9' });
  b.add(caixa(0.33, 0.215, 0.009, 0.004), [0, 0.118, 0.142], { c: '#a2a6a9', r: [0.27, 0, 0] });
  b.add(cubo(0.318, 0.204, 0.002), [0, 0.1165, 0.1365], { c: '#0b0c0e', r: [0.27, 0, 0] });
  const geoTampo = new THREE.PlaneGeometry(0.322, 0.222)
    .rotateX(-Math.PI / 2)
    .rotateY(Math.PI)
    .translate(0, 0.0168, 0);
  return {
    base: b.geo(),
    teclado,
    telas,
    geoTampo,
    geoTela: new THREE.PlaneGeometry(0.302, 0.19).rotateY(Math.PI).rotateX(0.27).translate(0, 0.1168, 0.1345),
  };
}
const telaAcesa = (mapa: THREE.Texture) =>
  new THREE.ShaderMaterial({
    uniforms: { mapa: { value: mapa }, expo: EXPO },
    vertexShader:
      'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D mapa; varying vec2 u; ${FILME} void main(){ gl_FragColor=vec4(filme(texture2D(mapa,u).rgb*1.5),1.); }`,
  });
export function notebook(L: Uniforme<Luz3>) {
  const { base, teclado, telas, geoTampo, geoTela } = (pronto ??= prepara());
  const g = new THREE.Group();
  g.add(
    new THREE.Mesh(base, material({ cores: true, brilho: 0.8, L })),
    new THREE.Mesh(geoTampo, material({ mapa: teclado, brilho: 0.4, L })),
    new THREE.Mesh(geoTela, telaAcesa(telas[(Math.random() * telas.length) | 0]!)),
  );
  return g;
}

// enfeites de mesa: um arquivo pequeno por peça, baixado só quando alguém usa
interface Peca {
  g: THREE.BufferGeometry;
  mapa: THREE.Texture;
}
const enfeites = new Map<string, Promise<Peca>>(),
  TEM = new Set(['pato', 'suculenta', 'vaso', 'busto']);
function carrega(id: string): Promise<Peca> {
  const ja = enfeites.get(id);
  if (ja) return ja;
  const p = (async (): Promise<Peca> => {
    if (!TEM.has(id)) throw new Error(`Enfeite desconhecido: ${id}`);
    const { le } = await pacote<object>(`enfeites/${id}.bin`),
      g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(le('pos', Float32Array), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(le('nor', Int8Array), 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(le('uv', Float32Array), 2));
    g.setIndex(new THREE.BufferAttribute(le('ind', Uint16Array), 1));
    return { g, mapa: await textura(le('img', Uint8Array<ArrayBuffer>)) };
  })().catch(e => {
    enfeites.delete(id);
    throw e;
  });
  enfeites.set(id, p);
  return p;
}
export async function enfeite(id: string, L: Uniforme<Luz3>) {
  const { g, mapa } = await carrega(id),
    m = new THREE.Mesh(
      g,
      material({
        mapa,
        corte: id === 'suculenta' ? 0.5 : 0,
        brilho: id === 'pato' ? 0.8 : id === 'vaso' ? 1.6 : 0.25,
        L,
      }),
    );
  m.rotation.y = Math.PI + 0.5;
  return m;
}

// livro aberto, para ler no sofá e na poltrona; vira(0..1) passa uma página
interface Livro {
  capa: THREE.BufferGeometry[];
  folha: THREE.BufferGeometry;
  paginas: THREE.Texture;
}
export interface LivroAberto {
  g: THREE.Group;
  vira: (k: number) => void;
}
let livro: Livro | null = null;
const CAPAS = ['#5b1f1c', '#22405a', '#2c4a35', '#6b4a1f'];
function encaderna(): Livro {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 360;
  const g = pincel(c);
  g.fillStyle = '#efe5cc';
  g.fillRect(0, 0, 512, 360);
  const d = g.createLinearGradient(200, 0, 312, 0);
  d.addColorStop(0, 'rgba(90,60,30,0)');
  d.addColorStop(0.5, 'rgba(70,45,20,.55)');
  d.addColorStop(1, 'rgba(90,60,30,0)');
  g.fillStyle = d;
  g.fillRect(200, 0, 112, 360);
  g.fillStyle = 'rgba(50,36,24,.75)';
  for (const x of [34, 290])
    for (let i = 0; i < 17; i++)
      if (x < 100 || i < 5 || i > 11) g.fillRect(x, 36 + i * 17, i % 6 === 5 ? 90 : 176 + ((i * 37) % 14), 4);
  g.strokeStyle = 'rgba(50,36,24,.8)';
  g.lineWidth = 3;
  g.strokeRect(300, 126, 164, 96);
  g.beginPath();
  g.moveTo(320, 204);
  g.lineTo(356, 172);
  g.lineTo(392, 186);
  g.lineTo(444, 142);
  g.stroke();
  const paginas = new THREE.CanvasTexture(c);
  paginas.colorSpace = THREE.SRGBColorSpace;
  paginas.anisotropy = 4;
  const folha = new THREE.PlaneGeometry(0.3, 0.21, 24, 1);
  const p = folha.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(p.getX(i)) / 0.15;
    p.setZ(i, 0.03 * Math.sin(Math.min(1, x * 1.15) * Math.PI) * 0.75 + x * 0.022);
  }
  folha.computeVertexNormals();
  folha.rotateX(-Math.PI / 2).rotateY(Math.PI);
  const capa = CAPAS.map(cor => {
    const b = new Molde();
    for (const s of [-1, 1]) {
      b.add(caixa(0.158, 0.006, 0.222, 0.003), [s * 0.078, 0.004, 0], { c: cor, r: [0, 0, s * 0.14] });
      b.add(caixa(0.148, 0.014, 0.208, 0.004), [s * 0.076, 0.014, 0], { c: '#d8cbaa', r: [0, 0, s * 0.14] });
    }
    return b.geo();
  });
  return { capa, folha, paginas };
}
export function livroAberto(L: Uniforme<Luz3>): LivroAberto {
  const { capa, folha, paginas } = (livro ??= encaderna());
  const g = new THREE.Group(),
    m = material({ mapa: paginas, brilho: 0.1, L }),
    v = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.205).rotateX(-Math.PI / 2).translate(0.0725, 0, 0), m);
  const f = new THREE.Mesh(folha, m);
  f.position.y = 0.012;
  v.position.y = 0.02;
  v.visible = false;
  g.add(new THREE.Mesh(capa[(Math.random() * 4) | 0], material({ cores: true, brilho: 0.3, L })), f, v);
  g.rotation.x = -0.95;
  const vira = (k: number): void => {
    v.visible = k > 0;
    v.rotation.z = k * Math.PI;
  };
  return { g, vira };
}
