// Último passo do cenário: comprime a distância de cada ponto e copia tudo para publico/cenario.
// node cenario/empacotar.js andar0   ou   andar1   (antes, abra cenario/empacotar.html?nome=... na oficina para gerar os webp)
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { ACIMA, ALTURA as H, DIREITA, LARGURA as W, OLHO, POSICAO, TRAS } from '../publico/js/olho.js';
const nome = process.argv[2] ?? 'andar0', dir = /1$/.test(nome) ? 'cenario/cima' : 'cenario', de = f => new URL(`./saida/${f}`, import.meta.url), para = f => new URL(`../publico/${dir}/${f}`, import.meta.url), b = readFileSync(de(nome + '-prof.bin')), prof = new Float32Array(b.buffer, b.byteOffset, W * H);
mkdirSync(para('.'), { recursive: true }); let perto = 1e9, longe = 0; for (const d of prof) if (d > 0) { perto = Math.min(perto, d); longe = Math.max(longe, Math.min(d, OLHO.longe)); }
const d0 = 1 / longe, d1 = (1 / perto - 1 / longe) / 16382, q = new Uint16Array(W * H), larg = OLHO.dir - OLHO.esq, alt = OLHO.cima - OLHO.baixo; let chao = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, d = prof[i], X = OLHO.esq + (x + .5) / W * larg, Y = OLHO.cima - (y + .5) / H * alt, alto = POSICAO[1] + (-TRAS[1] * OLHO.dist + DIREITA[1] * X + ACIMA[1] * Y) * d / OLHO.dist; if (!(d > 0) || d >= OLHO.longe || alto < .035) { chao++; continue; } q[i] = 1 + Math.round((1 / d - d0) / d1); } // o chão conta como "longe": sombras e tapetes acesos ficam por cima dele
const n = W * H, s = Buffer.alloc(n * 2); for (let i = 0; i < n; i++) { const x = i % W, e = x ? q[i - 1] : 0, c = i >= W ? q[i - W] : 0, r = (q[i] - e - c + (x && i >= W ? q[i - W - 1] : 0)) << 16 >> 16, z = (r << 1 ^ r >> 31) & 65535; s[i] = z & 255; s[n + i] = z >> 8; }
writeFileSync(para('distancia.bin'), deflateSync(s, { level: 9, memLevel: 9 })); copyFileSync(de(nome + '-sondas.bin'), para('sondas.bin')); for (const i of [0, 1, 2]) copyFileSync(de(`${nome}-luz${i}.webp`), para(`luz${i}.webp`));
const tam = ['distancia.bin', 'sondas.bin', 'luz0.webp', 'luz1.webp', 'luz2.webp'].map(f => [f, statSync(para(f)).size]); writeFileSync(para('cenario.json'), JSON.stringify({ d0, d1: d1, bytes: tam.reduce((a, t) => a + t[1], 0), sondas: JSON.parse(readFileSync(de(nome + '-sondas.json'), 'utf8')) }));
console.log(`distância de ${perto.toFixed(1)} a ${longe.toFixed(1)} m, chão ${(chao / n * 100).toFixed(0)}%`, tam.map(([f, t]) => `${f} ${(t / 1024).toFixed(0)} KB`).join(', '));
