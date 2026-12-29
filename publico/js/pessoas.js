// As pessoas: um boneco de peças arredondadas com 8 ossos, montado a partir do que cada um escolheu.
import * as THREE from 'three';
import { Molde, caixa, capsula, cil, cone, cubo, esf, rosca, tinta, torno } from './modelos.js';
import { CARDAPIO, CORES_CABELO, CORES_ROUPA, PELES } from './regras.js';

const PI = Math.PI, OSSOS = [['raiz', 0, 0, 0, -1], ['tronco', 0, .42, 0, 0], ['cabeca', 0, .9, 0, 1], ['bracoE', .235, .8, 0, 1], ['bracoD', -.235, .8, 0, 1], ['pernaE', .1, .42, 0, 0], ['pernaD', -.1, .42, 0, 0], ['olhos', 0, 1.17, .2, 2]];
const T = 1, C = 2, BE = 3, BD = 4, PE = 5, PD = 6, OL = 7;
export const pele = tinta({}, .16);
const escurece = (c, k) => { const q = new THREE.Color(c).multiplyScalar(k); return [q.r, q.g, q.b]; };

export function geoPessoa(av, usa = {}, avental) {
  const b = new Molde(), sk = PELES[av.pele], hc = CORES_CABELO[av.corc], rc = CORES_ROUPA[av.corr], pc = CORES_ROUPA[av.corp], hijab = av.extra === 5, sapato = '#2a2f36';
  // cabeça e rosto
  b.add(esf(.275, 22), [0, 1.17, 0], { c: sk, s: [1, .97, .95], osso: C }); b.add(cil(.085, .1, .12), [0, .9, 0], { c: escurece(sk, .85), osso: T });
  for (const s of [-1, 1]) {
    if (!hijab) b.add(esf(.055, 10), [s * .268, 1.15, 0], { c: sk, s: [.6, 1, .8], osso: C });
    b.add(esf(.034, 10), [s * .1, 1.17, .243], { c: '#1a1210', s: [.85, 1.2, .5], osso: OL }); b.add(esf(.011, 6), [s * .1 + .012, 1.186, .262], { c: [1.3, 1.3, 1.3], osso: OL });
    b.add(esf(.045, 8), [s * .165, 1.095, .205], { c: new THREE.Color(sk).lerp(new THREE.Color('#ff6a5a'), .36 - av.pele * .034).toArray(), s: [1, .6, .35], osso: C });
    b.add(cubo(.075, .016, .02), [s * .1, 1.243, .243], { c: hijab ? '#33231a' : escurece(hc, .8), r: [0, 0, -s * .12], osso: C });
  }
  b.add(rosca(.045, .009, PI, 10), [0, 1.1, .252], { c: '#6b2a22', r: [.15, 0, PI], osso: C }); b.add(esf(.026, 8), [0, 1.135, .268], { c: escurece(sk, .93), osso: C });
  // roupa
  const vestido = av.roupa === 3, macacao = av.roupa === 4;
  b.add(torno(vestido ? [[0, .3], [.3, .3], [.27, .42], [.19, .58], [.19, .74], [.14, .86], [.08, .9]] : [[0, .38], [.17, .38], [.195, .46], [.19, .6], [.2, .74], [.15, .86], [.08, .9]]), [0, 0, 0], { c: rc, s: [1.05, 1, .82], osso: T });
  if (av.roupa === 1) { b.add(rosca(.13, .05), [0, .86, -.02], { c: escurece(rc, .85), r: [PI / 2 - .25, 0, 0], osso: T }); b.add(caixa(.2, .1, .05), [0, .54, .15], { c: escurece(rc, .8), osso: T }); for (const s of [-1, 1]) b.add(cil(.007, .007, .12, 5), [s * .045, .77, .158], { c: '#f5f1e6', osso: T }); }
  if (av.roupa === 2) { b.add(cubo(.075, .42, .02), [0, .63, .16], { c: '#f3efe4', osso: T }); for (const s of [-1, 1]) b.add(cubo(.025, .42, .025), [s * .05, .63, .163], { c: escurece(rc, .65), osso: T }); b.add(cil(.2, .2, .05, 18), [0, .41, 0], { c: escurece(rc, .7), s: [1.05, 1, .84], osso: T }); }
  if (macacao) { b.add(caixa(.22, .22, .04), [0, .62, .155], { c: pc, osso: T }); b.add(cil(.2, .19, .12, 18), [0, .44, 0], { c: pc, s: [1.05, 1, .86], osso: T }); for (const s of [-1, 1]) { b.add(cubo(.035, .2, .02), [s * .09, .8, .135], { c: pc, r: [-.3, 0, 0], osso: T }); b.add(esf(.018, 6), [s * .085, .71, .178], { c: '#f5c542', osso: T }); } }
  if (av.roupa === 0) b.add(rosca(.092, .015), [0, .885, 0], { c: escurece(rc, .75), r: [PI / 2, 0, 0], osso: T });
  if (avental) { b.add(caixa(.3, .42, .03), [0, .56, .165], { c: '#f0ece0', osso: T }); b.add(caixa(.16, .1, .03), [0, .5, .185], { c: '#2f6d5c', osso: T }); }
  const manga = av.roupa === 1 || av.roupa === 2;
  for (const [s, o] of [[1, BE], [-1, BD]]) { b.add(capsula(.06, manga ? .2 : .08), [s * .245, manga ? .68 : .74, 0], { c: av.roupa === 2 ? escurece(rc, .88) : rc, r: [0, 0, s * .08], osso: o }); b.add(capsula(.046, .18), [s * .252, .62, 0], { c: sk, osso: o }); b.add(esf(.058, 10), [s * .256, .5, .005], { c: sk, osso: o }); }
  for (const [s, o] of [[1, PE], [-1, PD]]) { b.add(capsula(.076, .2), [s * .1, .27, 0], { c: vestido ? sk : pc, osso: o }); b.add(caixa(.13, .1, .22, .045), [s * .1, .055, .035], { c: sapato, osso: o }); b.add(cubo(.12, .025, .21), [s * .1, .014, .035], { c: '#f1ede2', osso: o }); }
  // cabelo
  const cab = (g, p, o) => b.add(g, p, { c: hc, osso: C, ...o }), touca = (r = .292, y = 1.2, t = -.2) => cab(new THREE.SphereGeometry(r, 20, 10, 0, PI * 2, 0, PI * .56), [0, y, -.02], { r: [t, 0, 0] });
  const k = av.cabelo;
  if (hijab) { b.add(new THREE.SphereGeometry(.31, 22, 14, 0, PI * 2, 0, PI * .72), [0, 1.17, -.015], { c: pc, r: [-.62, 0, 0], osso: C }); b.add(torno([[.27, .84], [.24, .92], [.2, 1.02], [.24, 1.1]]), [0, 0, 0], { c: pc, s: [1, 1, .9], osso: C }); }
  else if (k === 0) { touca(); for (let i = -2; i <= 2; i++) cab(esf(.075, 9), [i * .075, 1.36 - Math.abs(i) * .02, .17], { s: [1, .6, .9] }); }
  else if (k === 1) { touca(); for (let i = 0; i < 4; i++) cab(esf(.1, 10), [(i - 1.5) * .085, 1.43 + (i % 2) * .02, .12], { s: [1, .95, 1.1] }); }
  else if (k === 2) { touca(.285); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 1 - i / 26 * .95, r = Math.sqrt(1 - y * y); const z = Math.sin(a) * r; if (z > .55 && y < .55) continue; cab(esf(.085, 8), [Math.cos(a) * r * .26, 1.2 + y * .22, z * .25 - .02]); } }
  else if (k === 3) cab(esf(.4, 20), [0, 1.33, -.07], { s: [1, .92, .92] });
  else if (k === 4) { touca(.3); cab(caixa(.6, .26, .34, .12), [0, 1.1, -.12]); for (const s of [-1, 1]) cab(capsula(.055, .14), [s * .265, 1.1, .08]); cab(caixa(.44, .1, .1, .045), [0, 1.33, .215]); }
  else if (k === 5) { touca(.3); cab(caixa(.54, .62, .17, .08), [0, .97, -.2]); for (const s of [-1, 1]) cab(capsula(.055, .34), [s * .262, 1.02, .02]); for (const s of [-1, 1]) cab(esf(.13, 10), [s * .1, 1.36, .16], { s: [1, .45, .7], r: [0, 0, -s * .35] }); }
  else if (k === 6) { touca(.296); cab(esf(.08, 10), [0, 1.35, -.29]); cab(capsula(.085, .3), [0, 1.13, -.37], { r: [.28, 0, 0] }); cab(esf(.13, 10), [.08, 1.37, .16], { s: [1.3, .45, .7], r: [0, 0, -.3] }); }
  else if (k === 7) { touca(.294); cab(esf(.14, 14), [0, 1.51, -.06]); b.add(rosca(.09, .025), [0, 1.43, -.05], { c: pc, r: [PI / 2, 0, 0], osso: C }); for (const s of [-1, 1]) cab(esf(.12, 10), [s * .1, 1.36, .16], { s: [1, .4, .7] }); }
  else if (k === 8) { touca(.294); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) cab(esf(.062 - i * .005, 8), [s * .27, 1.08 - i * .085, .02]); b.add(esf(.035, 8), [s * .27, .69, .02], { c: rc, osso: C }); cab(esf(.13, 10), [s * .1, 1.36, .15], { s: [1, .42, .7] }); } }
  else if (k === 9) cab(new THREE.SphereGeometry(.281, 20, 10, 0, PI * 2, 0, PI * .5), [0, 1.18, -.012], { r: [-.22, 0, 0] });
  // extras
  if ([1, 4].includes(av.extra)) { for (const s of [-1, 1]) b.add(rosca(.062, .011, PI * 2, 16), [s * .1, 1.17, .265], { c: '#20262c', osso: C }); b.add(cubo(.05, .012, .012), [0, 1.18, .275], { c: '#20262c', osso: C }); for (const s of [-1, 1]) b.add(cubo(.012, .012, .24), [s * .225, 1.18, .14], { c: '#20262c', r: [0, s * .42, 0], osso: C }); }
  if ([3, 4].includes(av.extra)) { b.add(new THREE.SphereGeometry(.262, 18, 10, 0, PI * 2, PI * .58, PI * .42), [0, 1.17, .032], { c: escurece(hc, .92), osso: C }); }
  if (av.extra === 2) { b.add(rosca(.305, .022, PI, 20), [0, 1.18, 0], { c: '#24303a', osso: C }); for (const s of [-1, 1]) b.add(cil(.085, .085, .07, 14), [s * .295, 1.16, 0], { c: '#f5b81f', r: [0, 0, PI / 2], osso: C }); }
  // chapéus da lojinha
  const h = usa.chapeu, H = (g, p, c, o) => b.add(g, p, { c, osso: C, ...o }), alto = k === 3 && !hijab ? .14 : k === 7 && !hijab ? .1 : 0;
  if (h === 'bone') { H(new THREE.SphereGeometry(.31, 18, 9, 0, PI * 2, 0, PI * .5), [0, 1.23 + alto, -.01], '#2f7fd0'); H(cil(.2, .2, .03, 18), [0, 1.25 + alto, .26], '#24629f', { s: [1, 1, .9] }); H(esf(.03, 8), [0, 1.55 + alto, 0], '#f5b81f'); }
  if (h === 'gorro') { H(new THREE.SphereGeometry(.315, 18, 9, 0, PI * 2, 0, PI * .5), [0, 1.22 + alto, -.01], '#c8452f', { s: [1, 1.15, 1] }); H(rosca(.29, .05), [0, 1.24 + alto, -.01], '#f1ede2', { r: [PI / 2, 0, 0] }); H(esf(.085, 10), [0, 1.62 + alto, -.01], '#f1ede2'); }
  if (h === 'chef') { H(cil(.25, .23, .2, 18), [0, 1.45 + alto, -.01], '#fbf9f2'); for (let i = 0; i < 6; i++) H(esf(.15, 12), [Math.cos(i * PI / 3) * .17, 1.62 + alto, Math.sin(i * PI / 3) * .17], '#fbf9f2'); H(esf(.17, 12), [0, 1.68 + alto, 0], '#fbf9f2'); }
  if (h === 'mago') { H(cil(.47, .49, .035, 24), [0, 1.36 + alto, 0], '#5b3fb0'); H(cone(.29, .5, 20), [0, 1.61 + alto, 0], '#6a4bc9'); H(cone(.12, .26, 14), [.05, 1.9 + alto, -.05], '#6a4bc9', { r: [-.5, 0, -.5] }); H(cil(.3, .305, .06, 24), [0, 1.4 + alto, 0], '#f5c542'); H(esf(.04, 8), [.13, 1.97 + alto, -.12], [1.6, 1.3, .5]); }
  if (h === 'coroa') { H(cil(.24, .22, .1, 20), [0, 1.45 + alto, 0], '#f5b81f'); for (let i = 0; i < 6; i++) { const a = i * PI / 3; H(cone(.055, .14, 6), [Math.cos(a) * .2, 1.56 + alto, Math.sin(a) * .2], '#f5b81f'); H(esf(.024, 6), [Math.cos(a) * .2, 1.64 + alto, Math.sin(a) * .2], i % 2 ? '#e8503a' : '#2f9fe0'); } }
  if (h === 'pato') { H(esf(.16, 14), [0, 1.53 + alto, -.02], '#ffd23c', { s: [1, .8, 1.25] }); H(esf(.105, 12), [0, 1.7 + alto, .1], '#ffd23c'); H(cone(.05, .1, 8), [0, 1.69 + alto, .22], '#ff8a2a', { r: [PI / 2, 0, 0], s: [1.3, 1, .6] }); for (const s of [-1, 1]) H(esf(.016, 6), [s * .055, 1.73 + alto, .185], '#1a1210'); H(cone(.05, .1, 8), [0, 1.58 + alto, -.24], '#ffd23c', { r: [-1, 0, 0] }); }
  return b.geo(true);
}

export function geoPet(tipo) {
  const b = new Molde();
  if (tipo === 'gato') { const c = '#e79a45', d = '#c97a2c', l = '#fbf1e0'; b.add(capsula(.1, .18), [0, .19, -.03], { c, r: [PI / 2, 0, 0] }); b.add(esf(.125, 14), [0, .33, .16], { c }); b.add(esf(.06, 10), [0, .295, .255], { c: l, s: [1, .7, .7] }); for (const s of [-1, 1]) { b.add(cone(.05, .1, 6), [s * .075, .45, .15], { c: d }); b.add(esf(.018, 6), [s * .05, .345, .272], { c: '#1a1210', s: [.8, 1.3, .6] }); for (const z of [-.12, .08]) b.add(capsula(.032, .1), [s * .06, .08, z], { c: z < 0 ? c : l }); } b.add(esf(.014, 6), [0, .315, .3], { c: '#d8584a' }); b.add(capsula(.028, .26), [0, .34, -.22], { c: d, r: [-.35, 0, 0] }); for (let i = 0; i < 3; i++) b.add(rosca(.101, .014, PI, 10), [0, .19, -.1 + i * .08], { c: d }); }
  if (tipo === 'capivara') { const c = '#a8713f', d = '#7d4f2a'; b.add(capsula(.17, .2, 14), [0, .26, -.04], { c, r: [PI / 2, 0, 0], s: [1, 1, .95] }); b.add(caixa(.21, .2, .3, .085), [0, .42, .24], { c }); b.add(caixa(.17, .12, .06, .03), [0, .385, .39], { c: d }); for (const s of [-1, 1]) { b.add(esf(.04, 8), [s * .095, .53, .15], { c: d }); b.add(esf(.018, 6), [s * .108, .455, .27], { c: '#1a1210' }); b.add(esf(.012, 6), [s * .035, .41, .42], { c: '#3a2212' }); for (const z of [-.18, .12]) b.add(capsula(.042, .08), [s * .09, .08, z], { c: d }); } b.add(esf(.05, 10), [0, .57, .2], { c: '#ff9a2a' }); b.add(cubo(.03, .012, .02), [.01, .622, .2], { c: '#4f9a3f' }); }
  if (tipo === 'robo') { b.add(caixa(.26, .2, .2, .05), [0, .2, 0], { c: '#e9eef0' }); b.add(caixa(.3, .22, .22, .06), [0, .42, .01], { c: '#5ab8c9' }); b.add(caixa(.23, .14, .02, .01), [0, .42, .125], { c: '#10202a' }); for (const s of [-1, 1]) { b.add(esf(.028, 8), [s * .055, .425, .135], { c: [.7, 2, 1.7] }); b.add(cil(.06, .06, .06, 12), [s * .12, .06, 0], { c: '#2a2f36', r: [0, 0, PI / 2] }); b.add(capsula(.025, .08), [s * .155, .22, 0], { c: '#5ab8c9' }); } b.add(cil(.008, .008, .1, 5), [0, .58, 0], { c: '#2a2f36' }); b.add(esf(.03, 8), [0, .64, 0], { c: [2, .6, .35] }); }
  if (tipo === 'fantasma') { b.add(torno([[0, .72], [.1, .7], [.17, .6], [.19, .45], [.2, .28], [.23, .16], [.17, .2], [.1, .15], [0, .2]]), [0, 0, 0], { c: [1.12, 1.15, 1.25] }); for (const s of [-1, 1]) { b.add(esf(.028, 8), [s * .065, .53, .165], { c: '#1d2440', s: [.8, 1.3, .5] }); b.add(esf(.03, 8), [s * .11, .47, .155], { c: '#ff9fb0', s: [1, .6, .4] }); b.add(esf(.05, 8), [s * .2, .38, .05], { c: [1.12, 1.15, 1.25] }); } b.add(esf(.022, 8), [0, .465, .185], { c: '#1d2440' }); }
  return b.geo();
}
const xicaras = new Map();
export function geoXicara(id) { if (!xicaras.has(id)) { const c = CARDAPIO.find(x => x.id === id) ?? CARDAPIO[0], b = new Molde(); if (id === 'gelado') { b.add(cil(.062, .048, .17, 16), [0, .085, 0], { c: c.cor }); b.add(cil(.065, .063, .03, 16), [0, .17, 0], { c: '#f4f1ea' }); b.add(cil(.009, .009, .2, 6), [.02, .23, 0], { c: '#e8503a', r: [0, 0, -.2] }); } else { b.add(torno([[0, 0], [.04, 0], [.062, .04], [.066, .1], [.056, .1], [.05, .04], [0, .03]], 16), [0, .012, 0], { c: c.louca }); b.add(cil(.056, .056, .008, 14), [0, .096, 0], { c: c.cor }); b.add(rosca(.032, .01, PI * 2, 10), [.075, .06, 0], { c: c.louca }); b.add(cil(.095, .07, .014, 18), [0, .007, 0], { c: c.louca }); } xicaras.set(id, b.geo()); } return xicaras.get(id); }
let geoNote; export function geoNotebook() { if (!geoNote) { const b = new Molde(); b.add(caixa(.36, .018, .25, .008), [0, .01, 0], { c: '#c9ced2' }); b.add(cubo(.3, .004, .12), [0, .021, -.03], { c: '#2a2f36' }); b.add(caixa(.36, .24, .014, .007), [0, .13, .145], { c: '#c9ced2', r: [.25, 0, 0] }); b.add(cubo(.33, .205, .004), [0, .131, .1355], { c: [.22, .75, .72], r: [.25, 0, 0] }); const cor = [[2.2, 1.4, .4], [.6, 2, 1.2], [1.8, .9, .7]]; for (let i = 0; i < 6; i++) b.add(cubo(.08 + (i * 5 % 4) * .035, .012, .003), [.1 - (i * 5 % 4) * .0175 - (i % 3) * .018, .205 - i * .026, .153 - i * .0068 - .0035], { c: cor[i % 3], r: [.25, 0, 0] }); geoNote = b.geo(); } return geoNote; }

const DUR = { acenar: 2.2, rir: 2, palmas: 2.2, dancar: 5 };
export class Pessoa {
  constructor(av, usa, avental) {
    this.avental = avental; this.raiz = new THREE.Group(); this.ossos = OSSOS.map(([n, x, y, z, pai]) => { const o = new THREE.Bone(); const p = pai >= 0 ? OSSOS[pai] : [0, 0, 0, 0]; o.position.set(x - p[1], y - p[2], z - p[3]); o.name = n; return o; });
    OSSOS.forEach(([, , , , pai], i) => { if (pai >= 0) this.ossos[pai].add(this.ossos[i]); });
    this.corpo = new THREE.SkinnedMesh(geoPessoa(av, usa, avental), pele); this.corpo.castShadow = this.corpo.receiveShadow = true; this.corpo.add(this.ossos[0]); this.corpo.bind(new THREE.Skeleton(this.ossos)); this.corpo.frustumCulled = false; this.raiz.add(this.corpo);
    this.fase = Math.random() * 6; this.pisca = Math.random() * 4; this.anda = 0; this.senta = 0; this.digita = 0; this.gole = 9; this.e = null; this.assento = null; this.xic = null;
  }
  veste(av, usa) { this.corpo.geometry.dispose(); this.corpo.geometry = geoPessoa(av, usa, this.avental); }
  emote(e) { this.e = e; this.et = 0; }
  // assento: { tipo, y } ou null
  sentaEm(a) { this.assento = a; if (!a) this.mostraNote(false); this.poeXicara(); }
  poe(m, lado) { const a = this.assento, t = a?.tipo; if (t === "sofa") m.position.set(lado ? -.4 : 0, lado ? .52 : .6, lado ? .12 : .3); else m.position.set(lado ? -.3 : 0, t === "banco" ? 1.06 : .775, t === "banco" ? .74 : .58); }
  alt() { return this.assento ? this.assento.y - .36 : 0; }
  mostraNote(on) { if (on && !this.note) { this.note = new THREE.Mesh(geoNotebook(), pele); this.note.castShadow = true; this.raiz.add(this.note); } if (this.note) { this.note.visible = !!on; if (on) { this.poe(this.note); this.note.rotation.y = 0; } } this.estuda = !!on; }
  daXicara(id) { if (this.xic) this.raiz.remove(this.xic); this.xic = null; if (id) { this.xic = new THREE.Mesh(geoXicara(id), pele); this.xic.castShadow = true; this.raiz.add(this.xic); } this.poeXicara(); }
  poeXicara() { if (this.xic) this.poe(this.xic, true); }
  anima(dt, t, vel) {
    const [raiz, tr, ca, be, bd, pe, pd, ol] = this.ossos, m = (a, b, k) => a + (b - a) * (1 - Math.exp(-k * dt)); this.anda = m(this.anda, this.assento ? 0 : Math.min(1, vel / 2.6), 12); this.senta = m(this.senta, this.assento ? 1 : 0, 9); this.digita = m(this.digita, this.estuda ? 1 : 0, 6); this.fase += dt * (3.2 + vel * 3.1) * (vel > .1 ? 1 : 0);
    const f = this.fase, w = this.anda, s = this.senta, sn = Math.sin(f), r = Math.sin(t * 1.7 + this.pisca * 3) * .012; this.corpo.position.y = Math.abs(Math.sin(f)) * .055 * w + this.alt() * s;
    raiz.rotation.set(0, 0, 0); tr.position.y = .42 + r * .4; tr.rotation.set(.07 * w + .06 * s, sn * .07 * w, 0); ca.rotation.set(-.05 * w + this.digita * .13 + r * 2, Math.sin(t * .5 + this.pisca) * .12 * (1 - w) * (1 - this.digita), Math.sin(t * .37) * .03);
    pe.rotation.x = -sn * .75 * w - 1.42 * s; pd.rotation.x = sn * .75 * w - 1.42 * s; pe.rotation.z = s * .1; pd.rotation.z = -s * .1; const d = this.digita, tq = Math.sin(t * 17) * .07 * d, tq2 = Math.sin(t * 14 + 2) * .07 * d;
    be.rotation.set(sn * .7 * w - s * .45 * (1 - d) - d * 1.12 + tq, 0, .1 * (1 - d) - d * .22); bd.rotation.set(-sn * .7 * w - s * .45 * (1 - d) - d * 1.12 + tq2, 0, -.1 * (1 - d) + d * .22);
    if (this.xic && !this.e) { this.gole += dt; if (this.gole > 16 + this.pisca * 3) this.gole = 0; const g = Math.min(1, Math.max(0, Math.min(this.gole / .5, (2.2 - this.gole) / .5))); if (this.assento || g > 0) { if (g > 0) { bd.rotation.x += (-2.05 - bd.rotation.x) * g; bd.rotation.z += (.5 - bd.rotation.z) * g; this.poeXicara(); this.xic.position.lerp(V.set(-.08, .98 + (this.corpo.position.y), .34), g); } else this.poeXicara(); } if (!this.assento && g <= 0) { bd.rotation.x = -1.05; this.xic.position.set(-.26, .56 + this.corpo.position.y, .28); } }
    if (this.e) { const q = this.et += dt; if (this.e === 'acenar') { be.rotation.set(0, 0, 2.55 + Math.sin(q * 11) * .3); } if (this.e === 'rir') { tr.rotation.x = -.12 + Math.abs(Math.sin(q * 12)) * .12; ca.rotation.x = -.2; this.corpo.position.y += Math.abs(Math.sin(q * 12)) * .03; } if (this.e === 'palmas') { const k = Math.abs(Math.sin(q * 11)) * .28; be.rotation.set(-1.35, 0, -.25 - k); bd.rotation.set(-1.35, 0, .25 + k); }
      if (this.e === 'dancar') { const k = Math.sin(q * 7.5), v = Math.abs(k); this.corpo.position.y += v * .09; tr.rotation.set(0, k * .35, k * .12); ca.rotation.z = -k * .16; be.rotation.set(-1.2 - k * .9, 0, .5); bd.rotation.set(-1.2 + k * .9, 0, -.5); if (!s) { pe.rotation.x = -Math.max(0, k) * .6; pd.rotation.x = -Math.max(0, -k) * .6; raiz.rotation.y = Math.sin(q * 1.9) * .6; } } if (q > DUR[this.e]) this.e = null; }
    const pc = (t + this.pisca * 2.3) % 4.2; ol.scale.y = pc < .13 ? .12 : this.e === 'rir' ? .35 : 1;
  }
  fim() { this.raiz.removeFromParent(); this.corpo.geometry.dispose(); this.corpo.skeleton.dispose(); }
}
const V = new THREE.Vector3();
