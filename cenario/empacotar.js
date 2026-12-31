// Último passo do cenário: comprime a distância de cada ponto e copia tudo para publico/cenario.
// node cenario/empacotar.js andar0   ou   andar1   (antes, abra cenario/empacotar.html?nome=... na oficina para gerar os webp do café e do bairro)
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { CALCADA_Y, DESCE } from '../publico/js/bairro.js';
import { ACIMA, ALTURA, ALTURA_B, ALTURA_H, DIREITA, HORIZONTE, LARGO, LARGURA, LARGURA_B, LARGURA_H, OLHO, POSICAO, TRAS } from '../publico/js/olho.js';
import { SALAS } from '../publico/js/planta.js';
const nome = process.argv[2] ?? 'andar0', an = /1$/.test(nome) ? 1 : 0, dir = an ? 'cenario/cima' : 'cenario', de = f => new URL(`./saida/${f}`, import.meta.url), para = f => new URL(`../publico/${dir}/${f}`, import.meta.url), S = SALAS[an], calcada = CALCADA_Y + (an ? DESCE : 0) + .035;
mkdirSync(para('.'), { recursive: true });
function distancia(origem, destino, Q, W, H) {
  const b = readFileSync(de(origem)), prof = new Float32Array(b.buffer, b.byteOffset, W * H); let perto = 1e9, longe = 0; for (const d of prof) if (d > 0) { perto = Math.min(perto, d); longe = Math.max(longe, Math.min(d, OLHO.longe)); }
  const d0 = 1 / longe, d1 = (1 / perto - 1 / longe) / 16382, q = new Uint16Array(W * H), larg = Q.dir - Q.esq, alt = Q.cima - Q.baixo, onde = (e, X, Y, d) => POSICAO[e] + (-TRAS[e] * OLHO.dist + DIREITA[e] * X + ACIMA[e] * Y) * d / OLHO.dist; let chao = 0;
  // o chão e a rua contam como "longe": sombras, tapetes acesos e pneus ficam por cima deles
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, d = prof[i], X = Q.esq + (x + .5) / W * larg, Y = Q.cima - (y + .5) / H * alt, px = onde(0, X, Y, d), pz = onde(2, X, Y, d), alto = onde(1, X, Y, d), dentro = px > S.x0 - .3 && px < S.x1 + .02 && pz > S.z0 - .3 && pz < S.z1 + .02; if (!(d > 0) || d >= OLHO.longe || alto < (dentro ? .035 : calcada)) { chao++; continue; } q[i] = 1 + Math.round((1 / d - d0) / d1); }
  const n = W * H, s = Buffer.alloc(n * 2); for (let i = 0; i < n; i++) { const x = i % W, e = x ? q[i - 1] : 0, c = i >= W ? q[i - W] : 0, r = (q[i] - e - c + (x && i >= W ? q[i - W - 1] : 0)) << 16 >> 16, z = (r << 1 ^ r >> 31) & 65535; s[i] = z & 255; s[n + i] = z >> 8; }
  writeFileSync(para(destino), deflateSync(s, { level: 9, memLevel: 9 })); console.log(`${destino}: de ${perto.toFixed(1)} a ${longe.toFixed(1)} m, chão ${(chao / n * 100).toFixed(0)}%`); return { d0, d1 };
}
const cafe = distancia(nome + '-prof.bin', 'distancia.bin', OLHO, LARGURA, ALTURA), bairro = distancia(nome + '-b-prof.bin', 'distancia-b.bin', LARGO, LARGURA_B, ALTURA_B), horizonte = distancia(nome + '-h-prof.bin', 'distancia-h.bin', HORIZONTE, LARGURA_H, ALTURA_H);
copyFileSync(de(nome + '-sondas.bin'), para('sondas.bin')); for (const i of [0, 1, 2]) { copyFileSync(de(`${nome}-luz${i}.webp`), para(`luz${i}.webp`)); if (i < 2) for (const q of ['b', 'h']) copyFileSync(de(`${nome}-${q}-luz${i}.webp`), para(`luz${i}-${q}.webp`)); }
const tam = ['distancia.bin', 'distancia-b.bin', 'sondas.bin', 'luz0.webp', 'luz1.webp', 'luz2.webp', 'luz0-b.webp', 'luz1-b.webp', 'distancia-h.bin', 'luz0-h.webp', 'luz1-h.webp'].map(f => [f, statSync(para(f)).size]); writeFileSync(para('cenario.json'), JSON.stringify({ ...cafe, bairro, horizonte, bytes: tam.reduce((a, t) => a + t[1], 0), sondas: JSON.parse(readFileSync(de(nome + '-sondas.json'), 'utf8')) }));
console.log(tam.map(([f, t]) => `${f} ${(t / 1024).toFixed(0)} KB`).join(', '));
