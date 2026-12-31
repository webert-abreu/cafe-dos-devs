// O pé de café e os mostradores do relógio, desenhados em SVG.
import { desenho, type Desenho } from './base.js';
import { pe, type Variedade } from './regras.js';
import type { Par, Perfil } from './tipos.js';

const folha = (x: number, y: number, a: number, t: number, c = '#1f9a63'): string =>
  `<g transform="translate(${x} ${y}) rotate(${a}) scale(${t})"><path d="M0 0C5-9 17-11 25-3 17 5 6 6 0 0z" fill="${c}"/><path d="M2-.5Q12-4 22-3" stroke="#0b6e4f" stroke-width="1.200" fill="none"/></g>`;
const par = (y: number, t: number, a = -14): string =>
  folha(50, y, a, t) + `<g transform="translate(100 0) scale(-1 1)">${folha(50, y, a, t, '#17855a')}</g>`;
const bolas = (l: Par[], r: number, cor: string, miolo: string): string =>
  l
    .map(
      ([x, y]) =>
        `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.3}" fill="${miolo}"/>`,
    )
    .join('');
const GALHOS: Par[] = [
  [40, 58],
  [60, 55],
  [36, 44],
  [64, 41],
  [45, 33],
  [57, 30],
  [50, 47],
];
/** O desenho do pé no estágio i (0 a 5), com o vaso e a cor do fruto da variedade. */
export function desenhaPe(i: number, v: Variedade, perto = false): Desenho {
  const topo = [80, 66, 52, 38, 26, 22][i] ?? 22,
    caule = i
      ? `<path d="M50 80Q${i > 2 ? 47 : 50} ${(80 + topo) / 2} 50 ${topo}" stroke="#7a4b2a" stroke-width="${[0, 2.4, 3, 3.8, 4.4, 4.6][i]}" stroke-linecap="round" fill="none"/>`
      : '';
  const copa = [
    `<ellipse cx="50" cy="76" rx="7" ry="4.800" fill="#8a5630"/><path d="M44 76q6-3 12 0" stroke="#5d3517" stroke-width="1.400" fill="none"/>`,
    par(67, 0.62, -24),
    par(68, 0.62, 2) + par(54, 0.74, -26),
    par(70, 0.7, 10) + par(57, 0.95, -6) + par(41, 0.82, -30),
    par(70, 0.82, 14) + par(58, 1.08, 0) + par(44, 1.02, -14) + par(30, 0.8, -36),
    par(70, 0.86, 16) + par(58, 1.14, 2) + par(43, 1.1, -12) + par(28, 0.86, -36),
  ][i];
  return desenho(
    `<svg viewBox="${perto ? (['20 48 60 60', '16 40 68 66', '10 26 80 80'][i] ?? '0 0 100 104') : '0 0 100 104'}" aria-hidden="true">${caule}${copa}${i === 4 ? bolas(GALHOS, 3.6, '#fff', '#ffd23f') : i === 5 ? bolas(GALHOS, 4.6, v.fruto, 'rgba(255,255,255,.75)') : ''}<ellipse cx="50" cy="80" rx="18" ry="3.500" fill="#4a2b18"/><path d="M29 78h42l-1.500 6H30.500z" fill="${v.vaso}"/><path d="M32 84h36l-4 17a3 3 0 0 1-3 2H39a3 3 0 0 1-3-2z" fill="${v.vaso}"/><path d="M58 84h10l-4 17a3 3 0 0 1-3 2h-6z" fill="#000" opacity=".16"/><path d="M32 84h36l-.6 2.600H32.600z" fill="#000" opacity=".2"/></svg>`,
  );
}
export const peDe = (p?: Pick<Perfil, 'pe'> | null) => {
  const e = pe(p);
  return { ...e, svg: desenhaPe(e.i, e.var, true) };
};

/** Anel que se completa de 0 a 1. O miolo fica por cima, em HTML. */
export const anel = (k: number, grossura = 9): Desenho =>
  desenho(
    `<svg class="anel" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${60 - grossura / 2}" stroke-width="${grossura}"/><circle class="k" cx="60" cy="60" r="${60 - grossura / 2}" stroke-width="${grossura}" pathLength="100" stroke-dasharray="${(Math.max(0, Math.min(1, k)) * 100).toFixed(2)} 200" transform="rotate(-90 60 60)"/></svg>`,
  );
export const giraAnel = (el: ParentNode, k: number): void =>
  el
    .querySelector('.anel .k')
    ?.setAttribute('stroke-dasharray', `${(Math.max(0, Math.min(1, k)) * 100).toFixed(2)} 200`);
/** Relógio de ponteiros com a hora do computador. */
export function ponteiros(d: Date = new Date()): Desenho {
  const m = d.getMinutes(),
    h = (d.getHours() % 12) + m / 60;
  return desenho(
    `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#fbeecf" stroke="#d9a441" stroke-width="4"/>${[0, 90, 180, 270].map(a => `<path d="M24 7v3" stroke="#2a180d" stroke-width="2.400" stroke-linecap="round" transform="rotate(${a} 24 24)"/>`).join('')}<path d="M24 24V14.500" stroke="#2a180d" stroke-width="3.600" stroke-linecap="round" transform="rotate(${h * 30} 24 24)"/><path d="M24 24V10" stroke="#2a180d" stroke-width="2.400" stroke-linecap="round" transform="rotate(${m * 6} 24 24)"/><circle cx="24" cy="24" r="2.400" fill="#e8472b"/></svg>`,
  );
}
