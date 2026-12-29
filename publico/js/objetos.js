// Os objetos que andam com as pessoas: notebook, xícaras e o enfeite de mesa.
import * as THREE from 'three';
import { Molde, caixa, cil, cubo, rosca, torno } from './modelos.js';
import { EXPO, FILME, material } from './luz.js';
import { pacote, textura } from './pacote.js';
import { CARDAPIO } from './regras.js';

export const vapor = { solta: null }; // a cena liga o vapor aqui

const xicaras = new Map();
export function geoXicara(id) {
  if (xicaras.has(id)) return xicaras.get(id); const c = CARDAPIO.find(x => x.id === id) ?? CARDAPIO[0], b = new Molde();
  if (id === 'gelado') { b.add(torno([[0, 0], [.03, 0], [.036, .012], [.043, .13], [.045, .14], [.041, .14], [.034, .02], [0, .016]], 24), [0, 0, 0], { c: '#c3cfd1' }); b.add(cil(.0405, .034, .1, 20), [0, .07, 0], { c: c.cor }); for (let i = 0; i < 3; i++) b.add(caixa(.02, .02, .02, .004), [Math.cos(i * 2.1) * .018, .12, Math.sin(i * 2.1) * .018], { c: '#dfe9ec', r: [i, i, .4] }); b.add(cil(.003, .003, .17, 8), [.012, .13, 0], { c: '#3a2c22', r: [0, 0, -.18] }); }
  else { b.add(torno([[0, 0], [.024, 0], [.026, .006], [.04, .03], [.045, .062], [.0465, .068], [.0435, .068], [.0415, .058], [.034, .024], [0, .014]], 28), [0, .012, 0], { c: c.louca }); b.add(cil(.0425, .041, .004, 24), [0, .068, 0], { c: c.cor }); if (id === 'cappuccino' || id === 'chocolate') b.add(cil(.03, .034, .006, 18), [0, .07, 0], { c: '#e9d6b8' }); b.add(rosca(.019, .0045, Math.PI * 2, 14), [-.055, .046, 0], { c: c.louca }); b.add(torno([[0, 0], [.035, 0], [.072, .01], [.076, .014], [.07, .014], [.036, .006], [0, .006]], 28), [0, 0, 0], { c: c.louca }); }
  xicaras.set(id, b.geo()); return xicaras.get(id);
}

// notebook de alumínio, teclado de verdade e código na tela
let base, teclado, telas, geoTampo, geoTela;
const CODIGO = [
  [['import ', 'numpy ', 'as ', 'np'], [''], ['def ', 'softmax', '(x):'], ['    e = np.', 'exp', '(x - x.', 'max', '())'], ['    return ', 'e / e.', 'sum', '()'], [''], ['pesos = np.random.', 'randn', '(8, 3)'], ['for ', 'epoca ', 'in ', 'range', '(200):'], ['    saida = ', 'softmax', '(x @ pesos)'], ['    erro = saida - alvo'], ['    pesos -= ', '0.1 ', '* x.T @ erro']],
  [['app.', 'get', "('/cafes', ", 'async ', '(req, res) => {'], ['  const ', 'lista = ', 'await ', 'db.cafes.', 'find', '()'], ['  res.', 'json', '(lista)'], ['})'], [''], ['app.', 'post', "('/pedido', ", 'async ', '(req, res) => {'], ['  const ', 'p = ', 'await ', 'cria', '(req.body)'], ['  res.', 'status', '(201).', 'json', '(p)'], ['})'], [''], ['app.', 'listen', '(3000)']],
  [['SELECT ', 'pessoa, ', 'sum', '(minutos) '], ['FROM ', 'estudos'], ['WHERE ', "dia >= '2026-12-01'"], ['GROUP BY ', 'pessoa'], ['ORDER BY ', '2 ', 'DESC'], ['LIMIT ', '10;'], [''], ['-- 4 linhas em 12 ms'], ['CREATE INDEX ', 'por_dia'], ['  ON ', 'estudos (dia, pessoa);']],
];
function prepara() {
  const f = (w, h, d) => { const c = document.createElement('canvas'); c.width = w; c.height = h; d(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  teclado = f(512, 352, g => { g.fillStyle = '#a9adb0'; g.fillRect(0, 0, 512, 352); g.fillStyle = '#85898c'; g.fillRect(30, 26, 452, 184); for (let l = 0; l < 6; l++) for (let i = 0; i < 14; i++) { if (l === 5 && i > 3 && i < 9) continue; g.fillStyle = '#17191c'; g.fillRect(33 + i * 32, 29 + l * 30, 28, 26); g.fillStyle = 'rgba(230,235,240,.6)'; g.fillRect(43 + i * 32, 38 + l * 30, 7, 7); } g.fillStyle = '#17191c'; g.fillRect(161, 179, 156, 26); g.fillStyle = '#9a9ea1'; g.fillRect(166, 226, 180, 108); g.strokeStyle = '#7d8184'; g.strokeRect(166, 226, 180, 108); });
  const cor = ['#c792ea', '#d6deeb', '#82aaff', '#d6deeb', '#ecc48d']; telas = CODIGO.map(l => f(512, 320, g => { g.fillStyle = '#0d1822'; g.fillRect(0, 0, 512, 320); g.fillStyle = '#152533'; g.fillRect(0, 0, 512, 26); g.fillRect(0, 26, 74, 294); ['#ff5f57', '#febc2e', '#28c840'].forEach((q, i) => { g.fillStyle = q; g.beginPath(); g.arc(16 + i * 16, 13, 5, 0, 7); g.fill(); }); for (let i = 0; i < 8; i++) { g.fillStyle = '#2f4a5f'; g.fillRect(12, 44 + i * 24, 30 + (i * 17) % 26, 6); } g.font = '600 17px Consolas, monospace'; g.textBaseline = 'middle'; l.forEach((q, i) => { let x = 112; g.fillStyle = '#4c6478'; g.fillText(String(i + 1), 84, 46 + i * 24); q.forEach((s, k) => { g.fillStyle = s.startsWith('--') ? '#637777' : cor[k % 5]; g.fillText(s, x, 46 + i * 24); x += g.measureText(s).width; }); }); }));
  const b = new Molde(); b.add(caixa(.33, .016, .23, .007), [0, .008, 0], { c: '#a2a6a9' }); b.add(caixa(.33, .215, .009, .004), [0, .118, .142], { c: '#a2a6a9', r: [.27, 0, 0] }); b.add(cubo(.318, .204, .002), [0, .1165, .1365], { c: '#0b0c0e', r: [.27, 0, 0] }); base = b.geo();
  geoTampo = new THREE.PlaneGeometry(.322, .222).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, .0168, 0); geoTela = new THREE.PlaneGeometry(.302, .19).rotateY(Math.PI).rotateX(.27).translate(0, .1168, .1345);
}
const telaAcesa = mapa => new THREE.ShaderMaterial({ uniforms: { mapa: { value: mapa }, expo: EXPO }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D mapa; varying vec2 u; ${FILME} void main(){ gl_FragColor=vec4(filme(texture2D(mapa,u).rgb*1.5),1.); }` });
export function notebook(L) { if (!base) prepara(); const g = new THREE.Group(); g.add(new THREE.Mesh(base, material({ cores: true, brilho: .8, L })), new THREE.Mesh(geoTampo, material({ mapa: teclado, brilho: .4, L })), new THREE.Mesh(geoTela, telaAcesa(telas[Math.random() * telas.length | 0]))); return g; }

// enfeites de mesa: um arquivo pequeno por peça, baixado só quando alguém usa
const enfeites = new Map(), ARQ = { pato: 'pato', suculenta: 'suculenta', vaso: 'vaso', busto: 'busto' };
function carrega(id) { if (!enfeites.has(id)) enfeites.set(id, (async () => { const { cab, le } = await pacote(`enfeites/${ARQ[id]}.bin`), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(le('pos', Float32Array), 3)); g.setAttribute('normal', new THREE.BufferAttribute(le('nor', Int8Array), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(le('uv', Float32Array), 2)); g.setIndex(new THREE.BufferAttribute(le('ind', Uint16Array), 1)); return { g, mapa: await textura(le('img', Uint8Array)), n: cab.n }; })().catch(e => { enfeites.delete(id); throw e; })); return enfeites.get(id); }
export async function enfeite(id, L) { const { g, mapa } = await carrega(id), m = new THREE.Mesh(g, material({ mapa, corte: id === 'suculenta' ? .5 : 0, brilho: { pato: .8, vaso: 1.6 }[id] ?? .25, L })); m.rotation.y = Math.PI + .5; return m; }

// livro aberto, para ler no sofá e na poltrona; vira(0..1) passa uma página
let capa, folha, paginas; const CAPAS = ['#5b1f1c', '#22405a', '#2c4a35', '#6b4a1f'];
export function livroAberto(L) {
  if (!folha) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 360; const g = c.getContext('2d'); g.fillStyle = '#efe5cc'; g.fillRect(0, 0, 512, 360); const d = g.createLinearGradient(200, 0, 312, 0); d.addColorStop(0, 'rgba(90,60,30,0)'); d.addColorStop(.5, 'rgba(70,45,20,.55)'); d.addColorStop(1, 'rgba(90,60,30,0)'); g.fillStyle = d; g.fillRect(200, 0, 112, 360);
    g.fillStyle = 'rgba(50,36,24,.75)'; for (const x of [34, 290]) for (let i = 0; i < 17; i++) if (x < 100 || i < 5 || i > 11) g.fillRect(x, 36 + i * 17, i % 6 === 5 ? 90 : 176 + (i * 37) % 14, 4); g.strokeStyle = 'rgba(50,36,24,.8)'; g.lineWidth = 3; g.strokeRect(300, 126, 164, 96); g.beginPath(); g.moveTo(320, 204); g.lineTo(356, 172); g.lineTo(392, 186); g.lineTo(444, 142); g.stroke();
    paginas = new THREE.CanvasTexture(c); paginas.colorSpace = THREE.SRGBColorSpace; paginas.anisotropy = 4;
    folha = new THREE.PlaneGeometry(.3, .21, 24, 1); const p = folha.attributes.position; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)) / .15; p.setZ(i, .03 * Math.sin(Math.min(1, x * 1.15) * Math.PI) * .75 + x * .022); } folha.computeVertexNormals(); folha.rotateX(-Math.PI / 2).rotateY(Math.PI);
    capa = CAPAS.map(cor => { const b = new Molde(); for (const s of [-1, 1]) { b.add(caixa(.158, .006, .222, .003), [s * .078, .004, 0], { c: cor, r: [0, 0, s * .14] }); b.add(caixa(.148, .014, .208, .004), [s * .076, .014, 0], { c: '#d8cbaa', r: [0, 0, s * .14] }); } return b.geo(); });
  }
  const g = new THREE.Group(), m = material({ mapa: paginas, brilho: .1, L }), v = new THREE.Mesh(new THREE.PlaneGeometry(.145, .205).rotateX(-Math.PI / 2).translate(.0725, 0, 0), m); const f = new THREE.Mesh(folha, m); f.position.y = .012; v.position.y = .02; v.visible = false;
  g.add(new THREE.Mesh(capa[Math.random() * 4 | 0], material({ cores: true, brilho: .3, L })), f, v); g.rotation.x = -.95; g.vira = k => { v.visible = k > 0; v.rotation.z = k * Math.PI; }; return g;
}
