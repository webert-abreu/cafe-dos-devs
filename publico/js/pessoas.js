// As pessoas: modelos de proporção humana (Microsoft Rocketbox), com movimentos capturados de gente de verdade.
// Cada uma guarda o próprio esqueleto e a própria luz; malha, texturas e movimentos são compartilhados.
import * as THREE from 'three';
import { material, luzEm, novaLuz } from './luz.js';
import { pacote, textura } from './pacote.js';
import { geoXicara, livroAberto, notebook, enfeite, vapor } from './objetos.js';
import { ELENCO } from './regras.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), modelos = new Map(), movimentos = {}, UMA_VEZ = new Set(['acenar', 'rir', 'palmas']), DURA = { acenar: 4, rir: 6, palmas: 5, dancar: 9 };
export const BARISTA = 'Female_Adult_13';

async function carregaMovimentos(g) {
  const { cab, le } = await pacote(`gente/anim_${g}.bin`), q = le('q', Int16Array), p = le('p', Float32Array), nb = cab.ossos.length;
  const cima = Uint8Array.from(cab.ossos, o => +/Spine1|Spine2|Neck|Head|Clavicle|Arm|Hand|Finger/.test(o));
  return { ossos: cab.ossos, nb, cima, passada: cab.passada, clipes: Object.fromEntries(Object.entries(cab.clipes).map(([k, c]) => [k, { ...c, q: q.subarray(c.q, c.q + c.fr * nb * 4), p: p.subarray(c.p, c.p + c.fr * 3), n: k === 'andar' ? c.fr - 1 : c.fr, volta: !UMA_VEZ.has(k) }])) };
}
export function carrega(id) {
  if (!modelos.has(id)) modelos.set(id, (async () => {
    const g = id[0] === 'F' ? 'f' : 'm', [{ cab, le }, mov] = await Promise.all([pacote(`gente/${id}.bin`), movimentos[g] ??= carregaMovimentos(g)]);
    const geo = new THREE.BufferGeometry(), at = (n, a, t, norm) => geo.setAttribute(n, new THREE.BufferAttribute(a, t, norm)), cru = le('uv', Uint16Array), uv = new Float32Array(cru.length); for (let i = 0; i < cru.length; i++) uv[i] = cab.ub + cru[i] / 65535 * cab.ue;
    at('position', le('pos', Int16Array), 4, true); at('normal', le('nor', Int8Array), 4, true); at('uv', uv, 2); at('skinIndex', le('jo', Uint8Array), 4); at('skinWeight', le('we', Uint8Array), 4, true); geo.setIndex(new THREE.BufferAttribute(le('ind', Uint16Array), 1));
    cab.partes.forEach((p, i) => geo.addGroup(p.ini, p.n, i)); const mapas = await Promise.all(cab.partes.map((p, i) => textura(le('img' + i, Uint8Array))));
    return { cab, geo, mapas, mov, laco: new THREE.Matrix4().fromArray(cab.bind).multiply(new THREE.Matrix4().makeScale(cab.mx, cab.mx, cab.mx)), inversas: cab.ossos.map(o => new THREE.Matrix4().fromArray(o.inv)) };
  })().catch(e => { modelos.delete(id); throw e; }));
  return modelos.get(id);
}

let geoSombra, texSombra;
function sombraDePe() {
  if (!texSombra) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(0,0,0,.78)'); d.addColorStop(.35, 'rgba(0,0,0,.42)'); d.addColorStop(.7, 'rgba(0,0,0,.12)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); texSombra = new THREE.CanvasTexture(c); geoSombra = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); }
  const m = new THREE.Mesh(geoSombra, new THREE.MeshBasicMaterial({ map: texSombra, transparent: true, depthWrite: false })); m.scale.set(.95, 1, .8); m.position.y = .012; m.renderOrder = 1; return m;
}

const a = V(), b = V(), c = V(), eixo = V(), mira = V(), polo = V(), cot = V(), fimB = V(), v1 = V(), v2 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion(), gA = new THREE.Quaternion(), gB = new THREE.Quaternion(), T1 = V(), T2 = V(), T3 = V();
const suave = k => k * k * (3 - 2 * k), entre = (k, x, y) => Math.min(y, Math.max(x, k));

export class Pessoa {
  constructor(av, usa = {}, idFixo) {
    this.raiz = new THREE.Group(); this.sombra = sombraDePe(); this.raiz.add(this.sombra); this.L = novaLuz(); this.quando = 0; this.fase = Math.random() * 100; this.pose = ['sentado', 'respira'][Math.random() * 2 | 0]; this.fixo = idFixo;
    this.assento = null; this.senta = 0; this.e = null; this.note = this.xic = this.enf = null; this.estuda = false; this.gole = 4 + Math.random() * 8; this.forca = { L: 0, R: 0 }; this.alvos = { L: V(), R: V() }; this.nome = 'parado'; this.tc = Math.random() * 3; this.mist = 1; this.dura = 1; this.parte = 0; this.veste(av, usa);
  }
  veste(av, usa = {}) { this.usa = usa; const id = this.fixo ?? ELENCO[av.p]?.id ?? ELENCO[0].id; if (id !== this.id) { this.id = id; this.pronta = carrega(id).then(m => { if (this.id === id && !this.morta) this.monta(m); }).catch(e => console.warn('personagem', id, e)); } this.mostraEnfeite(); }
  monta(m) {
    this.tira(); this.m = m; const base = new THREE.Group(), r = m.cab.raiz, raiz = this.bip = new THREE.Bone(); raiz.name = r.n; raiz.position.fromArray(r.t); raiz.quaternion.fromArray(r.q); raiz.scale.fromArray(r.s);
    const ossos = m.cab.ossos.map(o => { const b = new THREE.Bone(); b.name = o.n; b.position.fromArray(o.t); b.quaternion.fromArray(o.q); b.scale.fromArray(o.s); return b; }); m.cab.ossos.forEach((o, i) => (o.p < 0 ? raiz : ossos[o.p]).add(ossos[i])); this.ossos = Object.fromEntries([raiz, ...ossos].map(o => [o.name, o]));
    base.matrixAutoUpdate = false; base.matrix.fromArray(m.cab.base); base.add(raiz); this.corpo = new THREE.Group(); this.corpo.scale.setScalar(.01); this.corpo.add(base);
    const mats = m.cab.partes.map((p, i) => material({ mapa: m.mapas[i], corte: p.corte, brilho: { body: .05, head: .16, opacity: .04 }[p.nome] ?? .2, lados: p.corte ? THREE.DoubleSide : THREE.FrontSide, L: this.L }));
    this.malha = new THREE.SkinnedMesh(m.geo, mats); this.malha.frustumCulled = false; this.malha.bind(new THREE.Skeleton(ossos, m.inversas), m.laco); this.corpo.add(this.malha); this.raiz.add(this.corpo);
    const nb = m.mov.nb; this.lista = m.mov.ossos.map(n => this.ossos[n]); this.Q = new Float32Array(nb * 4); this.de = new Float32Array(nb * 4); this.P = new Float32Array(3); this.dP = new Float32Array(3); this.mist = 1; this.anima(0, 0, 0); this.corpo.scale.multiplyScalar(1);
  }
  tira() { if (this.corpo) { this.corpo.removeFromParent(); this.malha.skeleton.dispose(); this.malha.material.forEach(m => m.dispose()); this.corpo = null; } }

  // ---------- movimentos ----------
  toca(nome, mistura = .35) { if (this.nome === nome && !UMA_VEZ.has(nome)) return; if (this.Q) { this.de.set(this.Q); this.dP.set(this.P); } this.nome = nome; this.mist = 0; this.dura = mistura; this.tc = UMA_VEZ.has(nome) || nome === 'andar' ? 0 : Math.random() * 6; }
  _quadro(clipe, t, peso, mascara) {
    const { nb } = this.m.mov, Q = this.Q, N = clipe.n; let f = t * clipe.fps; f = clipe.volta ? f % N : Math.min(f, N - 1.001); const i = f | 0, j = clipe.volta ? (i + 1) % clipe.fr : Math.min(i + 1, N - 1), u = f - i, q = clipe.q, A = i * nb * 4, B = j * nb * 4;
    for (let k = 0; k < nb; k++) { if (mascara && !mascara[k]) continue; const o = k * 4; let x = q[A + o], y = q[A + o + 1], z = q[A + o + 2], w = q[A + o + 3], X = q[B + o], Y = q[B + o + 1], Z = q[B + o + 2], W = q[B + o + 3], s = x * X + y * Y + z * Z + w * W < 0 ? -u : u; const r = 1 - u; x = (x * r + X * s) / 32767; y = (y * r + Y * s) / 32767; z = (z * r + Z * s) / 32767; w = (w * r + W * s) / 32767;
      if (peso < 1) { const s2 = x * Q[o] + y * Q[o + 1] + z * Q[o + 2] + w * Q[o + 3] < 0 ? -peso : peso, r2 = 1 - peso; x = Q[o] * r2 + x * s2; y = Q[o + 1] * r2 + y * s2; z = Q[o + 2] * r2 + z * s2; w = Q[o + 3] * r2 + w * s2; } const l = 1 / Math.sqrt(x * x + y * y + z * z + w * w || 1); Q[o] = x * l; Q[o + 1] = y * l; Q[o + 2] = z * l; Q[o + 3] = w * l; }
    if (!mascara) for (let e = 0; e < 3; e++) { const p = clipe.p[i * 3 + e] * (1 - u) + clipe.p[j * 3 + e] * u; this.P[e] = this.P[e] * (1 - peso) + p * peso; }
  }
  emote(e) { this.e = e; this.et = 0; if (this.assento) this.e = e === 'dancar' ? 'palmas' : e; else this.toca(e, .3); }

  // leva a mão até um ponto: ombro e cotovelo acompanham
  _braco(lado, alvo, forca) {
    const s = this.ossos[`Bip01_${lado}_UpperArm`], e = this.ossos[`Bip01_${lado}_Forearm`], m = this.ossos[`Bip01_${lado}_Hand`]; if (!s || !e || !m) return; gA.copy(s.quaternion); gB.copy(e.quaternion);
    a.setFromMatrixPosition(s.matrixWorld); b.setFromMatrixPosition(e.matrixWorld); c.setFromMatrixPosition(m.matrixWorld); const l1 = a.distanceTo(b), l2 = b.distanceTo(c); mira.copy(alvo).sub(a); const d = Math.min(mira.length(), (l1 + l2) * .985); mira.normalize();
    polo.set(lado === 'L' ? .55 : -.55, -1, -.15).applyQuaternion(this.raiz.quaternion).normalize(); eixo.copy(polo).addScaledVector(mira, -polo.dot(mira)).normalize(); const cos = entre((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sen = Math.sqrt(1 - cos * cos); cot.copy(a).addScaledVector(mira, cos * l1).addScaledVector(eixo, sen * l1);
    this._gira(s, a, b, cot); b.setFromMatrixPosition(e.matrixWorld); c.setFromMatrixPosition(m.matrixWorld); this._gira(e, b, c, fimB.copy(a).addScaledVector(mira, d)); s.quaternion.copy(gA.slerp(s.quaternion, forca)); e.quaternion.copy(gB.slerp(e.quaternion, forca)); s.updateMatrixWorld(true);
  }
  _gira(o, de, ate, alvo) { q1.setFromUnitVectors(v1.copy(ate).sub(de).normalize(), v2.copy(alvo).sub(de).normalize()); o.getWorldQuaternion(q2).premultiply(q1); o.parent.getWorldQuaternion(q3).invert(); o.quaternion.copy(q3.multiply(q2)); o.updateMatrixWorld(true); }

  // ---------- lugar, notebook, xícara e enfeite ----------
  sentaEm(s) { this.assento = s; this.e = null; if (!s) { this.mostraEstudo(false); this.toca('parado', .5); } else this.toca(this.jeito(), .6); this.arruma(); this.mostraEnfeite(); }
  jeito() { return this.assento.colo ? 'respira' : this.pose; } // no estofado, uma postura quieta: a outra se debruça e parece agoniada
  alt() { return this.assento?.y ?? 0; }
  lugar(que, v) { const s = this.assento, y = s.colo ? .66 : s.mesaY; return que === 'note' ? s.colo ? v.set(0, .95, .4) : v.set(0, y, s.frente + .02) : que === 'xic' ? (s.colo ? v.set(-.2, .7, .34) : v.set(-.27, y, s.frente - .02)) : v.set(.29, y, s.frente + .12); }
  arruma() { const s = this.assento; if (this.note) { this.note.visible = !!s && this.estuda; if (s) this.lugar('note', this.note.position); } if (this.xic && s) this.lugar('xic', this.xic.position); if (this.enf && s) this.lugar('enf', this.enf.position); }
  // na mesa a pessoa usa o notebook; no sofá e na poltrona, lê um livro
  mostraEstudo(on) { this.estuda = !!on; const que = this.assento?.colo ? 'livro' : 'note'; if (on && this.noteQue !== que) { this.note?.removeFromParent(); this.noteQue = que; this.note = que === 'livro' ? livroAberto(this.L) : notebook(this.L); this.raiz.add(this.note); } if (this.assento && this.nome !== this.jeito()) this.toca(this.jeito(), .8); this.arruma(); }
  daXicara(id) { this.xic?.removeFromParent(); this.xic = null; if (id) { this.xic = new THREE.Mesh(geoXicara(id), this.louca ??= material({ cores: true, brilho: .9, L: this.L })); this.raiz.add(this.xic); this.gole = 1.5; this.naMao = 0; } this.arruma(); }
  mostraEnfeite() { const id = this.assento && !this.assento.colo ? this.usa.mesa : null; if (id === this.enfId) return; this.enfId = id; this.enf?.removeFromParent(); this.enf = null; if (id) enfeite(id, this.L).then(m => { if (this.enfId !== id || this.morta) return; this.enf = m; this.raiz.add(m); this.arruma(); }).catch(() => {}); }

  anima(dt, t, vel) {
    if (!this.corpo) return; const s = this.assento, mv = this.m.mov, R = this.raiz; this.senta += ((s ? 1 : 0) - this.senta) * (1 - Math.exp(-7 * dt)); this.corpo.position.y = this.ybase = s ? s.y * this.senta : (this.ybase ?? 0) * Math.exp(-7 * dt); this.sombra.scale.set(s ? 1.15 : .95, 1, s ? 1.15 : .8); this.sombra.position.z = s ? .16 : .02;
    // qual movimento
    if (!s) { if (vel > .25) { this.e = null; this.toca('andar', .2); } else if (this.e) { this.et += dt; if (this.et > DURA[this.e]) this.e = null; } if (vel <= .25 && !this.e && this.nome !== 'parado') this.toca('parado', .35); } else if (this.e && (this.et += dt) > DURA[this.e]) this.e = null;
    const cl = mv.clipes[this.nome] ?? mv.clipes.parado; this.tc += dt * (this.nome === 'andar' ? entre(vel / (mv.passada || 1.3), .5, 2.2) : 1); this.mist = Math.min(1, this.mist + dt / this.dura); if (this.mist < 1) { this.Q.set(this.de); this.P.set(this.dP); } this._quadro(cl, this.tc, this.mist < 1 ? suave(this.mist) : 1);
    if (s && this.e) this._quadro(mv.clipes[this.e], this.et, suave(Math.min(1, this.et / .4, (DURA[this.e] - this.et) / .5)), mv.cima);
    for (let i = 0, Q = this.Q; i < mv.nb; i++) this.lista[i]?.quaternion.set(Q[i * 4], Q[i * 4 + 1], Q[i * 4 + 2], Q[i * 4 + 3]); this.bip.position.fromArray(this.P);
    // luz do canto onde a pessoa está
    if ((this.quando -= dt) < 0 && !this.luzFixa) { this.quando = .12; luzEm(R.position.x, 1.2, R.position.z, this.L.value); const y = this.L.value; this.sombra.material.opacity = entre(.45 + (y[0].x + y[1].x) * .5, .5, 1); }
    this.maos(dt, t, vel);
  }
  // as mãos: teclado, xícara na mesa, xícara na mão, trabalho no balcão
  maos(dt, t, vel) {
    const s = this.assento, R = this.raiz, quer = { L: 0, R: 0 }, A = this.alvos; let bebe = 0; const mundo = (v, x, y, z) => R.localToWorld(v.set(x, y, z)); R.updateMatrixWorld(true);
    const le = s?.colo && this.estuda; if (le && !this.e) { // segura o livro pelos lados e de vez em quando vira a página
      const n = this.note.position, v = (t * .11 + this.fase) % 1, vira = v < .09 ? Math.sin(v / .09 * Math.PI) : 0; this.digita = 0; quer.L = quer.R = 1; mundo(A.L, n.x + .19, n.y - .015, n.z - .06); mundo(A.R, n.x - .19 + vira * .2, n.y - .015 + vira * .1, n.z - .06 - vira * .06); this.note.vira?.(v < .09 ? v / .09 : 0);
    }
    if (s && this.estuda && !le && !this.e) { const n = this.note.position, d = this.digita = (Math.sin(t * .7 + this.fase) + Math.sin(t * 1.9 + this.fase * 2)) > -.7 ? 1 : 0; for (const [l, x, f] of [['L', .085, 0], ['R', -.085, 2.1]]) { quer[l] = 1; mundo(A[l], n.x + x + Math.sin(t * 5.3 + f) * .012 * d, n.y + .075 + Math.max(0, Math.sin(t * 13 + f)) * .012 * d, n.z - .13 + Math.sin(t * 4.1 + f) * .008 * d); } }
    if (this.trabalha) for (const [l, x, f] of [['L', .15, 0], ['R', -.15, 2]]) { quer[l] = 1; mundo(A[l], x + Math.sin(t * 1.7 + f) * .05, 1.1 + Math.sin(t * 2.1 + f) * .05, .42); }
    if (this.xic && !this.e) { this.gole -= dt; const g = 2.9, k = this.gole < 0 ? -this.gole : -1; if (k > g) this.gole = 9 + Math.random() * 14; bebe = k < 0 ? 0 : suave(entre(k / .8, 0, 1)) * (1 - suave(entre((k - 2) / .8, 0, 1))); const mao = s ? (k >= 0 ? entre(Math.min(k / .5, (g - k) / .5), 0, 1) : 0) : 1;
      if (s) this.lugar('xic', T1); else T1.set(-.17, 1.1, .3); const cab = this.ossos.Bip01_Head; T2.setFromMatrixPosition(cab.matrixWorld); R.worldToLocal(T2); T2.x -= .01; T2.y -= .005; T2.z += .17; T3.copy(T1).lerp(T2, bebe); T3.y += Math.sin(bebe * Math.PI) * .03; this.xic.position.copy(T3); this.xic.rotation.set(-bebe * .7, 0, 0); this.xic.visible = !(this.e && !s); if (mao > 0) { quer.R = Math.max(quer.R * (1 - mao), mao); mundo(T2, T3.x - .045, T3.y + .05, T3.z - .05); A.R.lerp(T2, this.estuda && s ? mao : 1); }
      if (Math.random() < dt * 1.3 && bebe < .1) { mundo(T2, T3.x, T3.y + .13, T3.z); vapor.solta?.(T2.x, T2.y, T2.z); } }
    for (const l of ['L', 'R']) { this.forca[l] += (quer[l] - this.forca[l]) * (1 - Math.exp(-7 * dt)); if (this.forca[l] > .02) this._braco(l, A[l], this.forca[l]); }
    if (s && this.estuda && this.digita && !this.e) for (const l of ['L', 'R']) for (let i = 1; i <= 4; i++) this.ossos[`Bip01_${l}_Finger${i}`]?.rotateZ(Math.max(0, Math.sin(t * (9 + i * 2.3) + i * 1.7)) * .28);
  }
  fim() { this.morta = true; this.tira(); this.raiz.removeFromParent(); this.sombra.material.dispose(); this.louca?.dispose(); }
}
