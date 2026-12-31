import type { Trio } from './tipos.js';
// A luz da cafeteria: o fundo já vem iluminado; aqui ficam a cor final e a luz que cai sobre as pessoas em cada canto.
import * as THREE from 'three';
/** Um valor que os shaders leem a cada quadro. */
export interface Uniforme<T> {
  value: T;
}
/** A luz que chega em um ponto: vermelho, verde e azul, cada um com a força e a direção. */
export type Luz3 = [THREE.Vector4, THREE.Vector4, THREE.Vector4];
/** Onde fica a grade de sondas: origem, passo e quantidade em cada direção. */
export interface Grade {
  x0: number;
  y0: number;
  z0: number;
  dx: number;
  dy: number;
  dz: number;
  nx: number;
  ny: number;
  nz: number;
}
export const EXPO = { value: 1.55 },
  HORA = { value: new THREE.Vector3(1, 0.05, 1) },
  COR_DIA = { value: new THREE.Color(1, 1, 1) };

// mesma "película" para o fundo e para as pessoas, senão elas parecem coladas por cima
export const FILME = /* glsl */ `uniform float expo;
vec3 filme(vec3 c) { c *= expo; c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); return pow(c, vec3(1. / 2.2)); }`;
export const ILUMINA = /* glsl */ `uniform vec4 L[3]; uniform float brilho;
float canal(vec4 c, vec3 n) { float r = max(c.x, 1e-4), l = length(c.yzw) * .5, a = min(l / r, .92), q = .5 + .5 * dot(n, c.yzw) / max(l * 2., 1e-5), p = 1. + 2. * a, k = (1. - a) / (1. + a); return r * (k + (1. - k) * (p + 1.) * pow(max(q, 0.), p)); }
vec3 ilumina(vec3 cor, vec3 n, vec3 v) { vec3 E = vec3(canal(L[0], n), canal(L[1], n), canal(L[2], n)), D = L[0].yzw * .3 + L[1].yzw * .59 + L[2].yzw * .11, d = normalize(D + vec3(0., 1e-4, 0.)), h = normalize(d + v), m = vec3(L[0].x, L[1].x, L[2].x);
  float nv = max(dot(n, v), 0.), b = pow(1. - nv, 4.); vec3 s = m * (pow(max(dot(n, h), 0.), 34.) * 1.6 * brilho + b * .35 * brilho); return cor * E + s; }`;

export function material({
  mapa = null,
  corte = 0,
  brilho = 0.3,
  cores = false,
  lados = 2,
  L,
  tinta = '#ffffff',
}: {
  mapa?: THREE.Texture | null | undefined;
  corte?: number;
  brilho?: number;
  cores?: boolean;
  lados?: THREE.Side;
  L?: Uniforme<Luz3>;
  tinta?: string;
} = {}): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    side: lados,
    vertexColors: cores,
    alphaToCoverage: corte > 0,
    uniforms: {
      mapa: { value: mapa },
      corte: { value: corte },
      brilho: { value: brilho },
      tinta: { value: new THREE.Color(tinta) },
      L: L ?? { value: [new THREE.Vector4(0.5), new THREE.Vector4(0.4), new THREE.Vector4(0.3)] },
      expo: EXPO,
    },
    defines: { ...(mapa ? { MAPA: 1 } : {}), ...(corte ? { CORTE: 1 } : {}) },
    vertexShader: /* glsl */ `varying vec3 vN, vP; varying vec2 vU;
#ifdef USE_COLOR
varying vec3 vC;
#endif
#include <common>
#include <skinning_pars_vertex>
void main() { vU = uv; vec3 transformed = position, objectNormal = normal;
#ifdef USE_COLOR
vC = color;
#endif
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vN = mat3(modelMatrix) * objectNormal; vec4 w = modelMatrix * vec4(transformed, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `varying vec3 vN, vP; varying vec2 vU; uniform sampler2D mapa; uniform float corte; uniform vec3 tinta;
#ifdef USE_COLOR
varying vec3 vC;
#endif
${FILME}
${ILUMINA}
void main() { vec4 c = vec4(tinta, 1.);
#ifdef MAPA
c *= texture2D(mapa, vU);
#endif
#ifdef USE_COLOR
c.rgb *= vC;
#endif
#ifdef CORTE
c.a = clamp((c.a - corte) / max(fwidth(c.a), .001) + .5, 0., 1.); if (c.a < .02) discard;
#endif
vec3 n = normalize(vN), v = normalize(cameraPosition - vP); if (dot(n, v) < 0. ${corte ? '&& false' : ''}) n = -n; gl_FragColor = vec4(filme(ilumina(c.rgb, n, v)), c.a); }`,
  });
  return m;
}

// ---------- grade de sondas ----------
type Andar = [Grade, Float32Array, Float32Array];
let atual: Andar | null = null;
const grades: Andar[] = []; // uma grade por andar
export function poeSondas(an: number, info: Grade, dados: Float32Array): void {
  grades[an] = [info, dados, new Float32Array(dados.length / 3)];
}
export function usaSondas(an: number): void {
  atual = grades[an] ?? null;
  mistura();
}
export function mistura(): void {
  if (!atual) return;
  const [, cru, soma] = atual,
    w = HORA.value,
    c = COR_DIA.value,
    p: [Trio, Trio, Trio] = [
      [w.x, w.y * c.r, w.z],
      [w.x, w.y * c.g, w.z],
      [w.x, w.y * c.b, w.z],
    ],
    n = cru.length / 36;
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 3; k++)
      for (let e = 0; e < 4; e++) {
        let v = 0;
        for (let q = 0; q < 3; q++) v += cru[i * 36 + (q * 3 + k) * 4 + e]! * p[k]![q]!;
        soma[i * 12 + k * 4 + e] = v;
      }
}
const O = new Float32Array(12);
export function luzEm(x: number, y: number, z: number, L: Luz3, forca = 1): void {
  // L: três Vector4 (vermelho, verde, azul)
  if (!atual) return;
  const [G, , soma] = atual,
    f = (v: number, o: number, d: number, n: number): number => Math.min(n - 1.001, Math.max(0, (v - o) / d)),
    X = f(x, G.x0, G.dx, G.nx),
    Y = f(y, G.y0, G.dy, G.ny),
    Z = f(z, G.z0, G.dz, G.nz),
    a = X | 0,
    b = Y | 0,
    c = Z | 0,
    u = X - a,
    v = Y - b,
    w = Z - c;
  O.fill(0);
  for (let j = 0; j < 8; j++) {
    const i = j & 1,
      k = (j >> 1) & 1,
      l = j >> 2,
      p = (i ? u : 1 - u) * (k ? v : 1 - v) * (l ? w : 1 - w) * forca,
      q = (((b + k) * G.nz + c + l) * G.nx + a + i) * 12;
    for (let e = 0; e < 12; e++) O[e]! += soma[q + e]! * p;
  }
  for (let k = 0; k < 3; k++) L[k]!.fromArray(O, k * 4);
}
export const novaLuz = (): Uniforme<Luz3> => ({
  value: [new THREE.Vector4(0.5, 0, 0.2, 0), new THREE.Vector4(0.4, 0, 0.15, 0), new THREE.Vector4(0.3, 0, 0.1, 0)],
});
