// Ferramentas de modelagem. Tudo no jogo é montado com peças simples, pintado por vértice e juntado em uma malha só:
// não há modelo 3D para baixar, e a placa de vídeo recebe poucos pedidos por quadro.
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
// A cor pode ser '#hex' ou [r, g, b]. Valores acima de 1 brilham sozinhos: lâmpadas, telas e néon.
// junta os vértices repetidos: a placa de vídeo calcula cada um uma vez só
const magras = new WeakMap();
function enxuta(g) {
  if (magras.has(g)) return magras.get(g);
  const A = g.attributes.position, B = g.attributes.normal, n = g.index?.count ?? A.count, visto = new Map(), p = [], q = [], I = [];
  for (let k = 0; k < n; k++) { const i = g.index ? g.index.getX(k) : k, v = [A.getX(i), A.getY(i), A.getZ(i), B.getX(i), B.getY(i), B.getZ(i)], c = v.map(x => Math.round(x * 1e4)).join(); let j = visto.get(c); if (j === undefined) { visto.set(c, j = p.length / 3); p.push(v[0], v[1], v[2]); q.push(v[3], v[4], v[5]); } I.push(j); }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); f.setIndex(I); magras.set(g, f); return f;
}
export class Molde {
  constructor() { this.P = []; this.N = []; this.C = []; this.B = []; this.I = []; }
  add(g, p = [0, 0, 0], o = {}) {
    const f = enxuta(g), s = o.s ?? 1, base = this.P.length / 3; _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...(o.r ?? [0, 0, 0]))), Array.isArray(s) ? _s.set(...s) : _s.set(s, s, s));
    if (o.em) _m.premultiply(o.em); _n.getNormalMatrix(_m); const A = f.attributes.position, B = f.attributes.normal; Array.isArray(o.c) ? _c.setRGB(...o.c) : _c.set(o.c ?? '#ffffff');
    for (let i = 0; i < A.count; i++) { _v.fromBufferAttribute(A, i).applyMatrix4(_m); this.P.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(B, i).applyMatrix3(_n).normalize(); this.N.push(_v.x, _v.y, _v.z); this.C.push(_c.r, _c.g, _c.b); this.B.push(o.osso ?? 0); }
    // peça espelhada (escala negativa) precisa inverter a ordem dos vértices
    const I = f.index.array, vira = _m.determinant() < 0; for (let i = 0; i < I.length; i += 3) this.I.push(base + I[i], base + I[i + (vira ? 2 : 1)], base + I[i + (vira ? 1 : 2)]);
    return this;
  }
  geo(comOssos) {
    const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', this.P], ['normal', this.N], ['color', this.C]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.setIndex(this.I);
    if (comOssos) { const n = this.B.length, I = new Uint16Array(n * 4), W = new Float32Array(n * 4); this.B.forEach((b, i) => { I[i * 4] = b; W[i * 4] = 1; }); g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); }
    return g;
  }
}
const guarda = new Map(), memo = (k, f) => { if (!guarda.has(k)) guarda.set(k, f()); return guarda.get(k); };
export const esf = (r = 1, n = 16) => memo(`e${r},${n}`, () => new THREE.SphereGeometry(r, n, Math.max(6, n * .7 | 0)));
export const cil = (a, b, h, n = 16) => memo(`c${a},${b},${h},${n}`, () => new THREE.CylinderGeometry(a, b, h, n));
export const cone = (r, h, n = 14) => memo(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n));
export const cubo = (x, y, z) => memo(`b${x},${y},${z}`, () => new THREE.BoxGeometry(x, y, z));
export const rosca = (R, r, a = Math.PI * 2, n = 18) => memo(`t${R},${r},${a},${n}`, () => new THREE.TorusGeometry(R, r, 7, n, a));
export const capsula = (r, h, n = 10) => memo(`p${r},${h},${n}`, () => new THREE.CapsuleGeometry(r, h, 4, n));
export const torno = (pts, n = 20) => memo('l' + n + pts, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n));
// caixa de cantos arredondados, com 108 triângulos
export const caixa = (x, y, z, r = .04) => memo(`r${x},${y},${z},${r}`, () => {
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, h = [x / 2, y / 2, z / 2], k = Math.min(r, ...h.map(v => v * .98));
  for (let i = 0; i < P.count; i++) {
    const p = [P.getX(i), P.getY(i), P.getZ(i)].map((v, a) => Math.sign(v) * (Math.abs(v) > .4 ? h[a] : h[a] - k)), d = p.map((v, a) => v - Math.sign(v) * Math.min(Math.abs(v), h[a] - k)), L = Math.hypot(...d) || 1;
    P.setXYZ(i, ...p.map((v, a) => v - d[a] + d[a] / L * k)); N.setXYZ(i, ...d.map(v => v / L));
  }
  return g;
});

// ---------- luz: as lâmpadas são pintadas num mapa visto de cima, que todo material lê ----------
export const LUZ = { mapaLuz: { value: null }, forcaLuz: { value: 1.5 } };
export const LADO_LUZ = 30;
export function pintaLuz(lampadas) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#120e0c'; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'lighter';
  for (const [x, z, raio, cor, f = 1] of lampadas) { const u = (x / LADO_LUZ + .5) * 256, v = (z / LADO_LUZ + .5) * 256, r = raio / LADO_LUZ * 256, d = g.createRadialGradient(u, v, 0, u, v, r), k = new THREE.Color(cor); for (let i = 0; i <= 8; i++) { const a = (1 - (i / 8) ** 2) ** 2 * f; d.addColorStop(i / 8, `rgb(${k.r * 255 * a | 0},${k.g * 255 * a | 0},${k.b * 255 * a | 0})`); } g.fillStyle = d; g.fillRect(0, 0, 256, 256); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; LUZ.mapaLuz.value?.dispose(); LUZ.mapaLuz.value = t;
}
// Sombra com 4 leituras e bordas suaves: bem mais barata que a padrão, e igual a olho nu nesta distância.
const nitida = 'shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );', CH = THREE.ShaderChunk;
if (!CH.shadowmap_pars_fragment.includes(nitida)) console.warn('A sombra da biblioteca mudou: usando a versão simples.');
CH.shadowmap_pars_fragment = CH.shadowmap_pars_fragment.replace(nitida, `vec2 tx = shadowCoord.xy * shadowMapSize - .5, fx = fract(tx), b0 = (floor(tx) + .5) / shadowMapSize, d1 = 1. / shadowMapSize;
  shadow = mix(mix(texture2DCompare(shadowMap, b0, shadowCoord.z), texture2DCompare(shadowMap, b0 + vec2(d1.x, 0.), shadowCoord.z), fx.x), mix(texture2DCompare(shadowMap, b0 + vec2(0., d1.y), shadowCoord.z), texture2DCompare(shadowMap, b0 + d1, shadowCoord.z), fx.x), fx.y);`);

// A luz das lâmpadas é calculada por vértice; só o chão e os quadros (plano = true), que têm poucos vértices, leem o mapa por pixel.
export function tinta(o = {}, borda = .12, plano = false) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: !o.map, ...o }), le = `uniform sampler2D mapaLuz; uniform float forcaLuz; vec3 lampada(vec2 p) { return texture2D(mapaLuz, p / ${LADO_LUZ}. + .5).rgb * forcaLuz; }`;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, LUZ);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMundo; varying vec3 vLuz; ${plano ? '' : le}`).replace('#include <project_vertex>', `#include <project_vertex>
      vMundo = (modelMatrix * vec4(transformed, 1.)).xyz;${plano ? '' : `
      vec3 nm = normalize(mat3(modelMatrix) * objectNormal); vec2 dl = vec2(dot(lampada(vMundo.xz + vec2(.8, 0.)) - lampada(vMundo.xz - vec2(.8, 0.)), vec3(.5)), dot(lampada(vMundo.xz + vec2(0., .8)) - lampada(vMundo.xz - vec2(0., .8)), vec3(.5)));
      vLuz = lampada(vMundo.xz) * (.34 + .66 * max(dot(nm, normalize(vec3(dl.x, .5, dl.y))), 0.)) * (1. - .35 * smoothstep(2., 4., vMundo.y));`}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vMundo; varying vec3 vLuz; ${plano ? le : ''}`)
      .replace('#include <opaque_fragment>', `
        outgoingLight += min(diffuseColor.rgb, vec3(1.)) * ${plano ? 'lampada(vMundo.xz) * .95' : 'vLuz'};
        ${borda ? `float ct = 1. - max(dot(normalize(vNormal), normalize(vViewPosition)), 0.); outgoingLight += diffuseColor.rgb * ct * ct * ct * (${borda.toFixed(3)} + vLuz * ${(borda * 1.6).toFixed(3)});` : ''}
        outgoingLight += max(diffuseColor.rgb - 1., 0.);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'tinta' + borda + plano; return m;
}
export function letreiro(w, h, desenha, o = {}) { // um desenho 2D que vira placa no mundo
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const pinta = (...a) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); desenha(g, w, h, ...a); t.needsUpdate = true; }; if (!o.espera) pinta(); return { tex: t, pinta };
}
