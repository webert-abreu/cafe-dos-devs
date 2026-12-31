// O crachá de cada pessoa: aparece no perfil, ao clicar em alguém, na página do link e na imagem para compartilhar.
import { CONQUISTAS, ELENCO, nivel } from './regras.js';
import { ALBUM } from './album.js';
import { h, ico } from './base.js';

/** A foto pública da conta do GitHub, pelo número dela. */
export const fotoDe = (id, s = 96) => `https://avatars.githubusercontent.com/u/${id}?s=${s}&v=4`;
const retratoDe = d => `gente/${(ELENCO[d.av] ?? ELENCO[0]).id}.webp`;
export function foto(d, s) { const i = h('img', { alt: '', src: d.foto ? fotoDe(d.foto, s) : retratoDe(d), draggable: false }); if (d.foto) i.addEventListener('error', () => { i.src = retratoDe(d); }, { once: true }); return i; }

// no link o crachá viaja como uma lista curta; aqui ela volta a ter nomes
export const daLista = a => ({ nome: a[1], foto: a[2], xp: a[3], seq: a[4], melhor: a[5], total: a[6], cal: a[7], conq: a[8].map(i => CONQUISTAS[i]?.id).filter(Boolean), nc: a[9], album: a[10], av: a[11], frase: a[12], dia: a[13], criado: a[14] });
export const paraLista = d => [1, d.nome, d.foto, d.xp, d.seq, d.melhor, d.total, d.cal, d.conq.map(c => CONQUISTAS.findIndex(x => x.id === c)), d.nc, d.album, d.av, d.frase, d.dia, d.criado];
const data = d => d.split('-').reverse().join('/'), tempo = m => m < 60 ? [String(m), m === 1 ? 'minuto' : 'minutos'] : [`${Math.floor(m / 60)}h${m % 60 && m < 6000 ? String(m % 60).padStart(2, '0') : ''}`, 'de estudo'];
const numeros = d => [[String(d.seq), d.seq === 1 ? 'dia seguido' : 'dias seguidos'], [String(d.melhor), 'recorde'], tempo(d.total), [`${d.nc}/${CONQUISTAS.length}`, 'conquistas']];
export const resumo = d => `Nível ${nivel(d.xp).n}, ${nivel(d.xp).titulo}. ${d.seq > 1 ? `${d.seq} dias seguidos e ` : ''}${tempo(d.total).join(' ').replace(/h(\d)/, 'h$1')}${d.total < 60 ? ' de estudo' : ''} no Café dos Devs.`;

export function cracha(d) {
  const n = nivel(d.xp), nomes = d.conq.map(c => CONQUISTAS.find(x => x.id === c)).filter(Boolean);
  return h('article', { className: 'cracha' },
    h('header', {}, h('div', { className: 'foto', style: `--k:${(d.xp - n.de) / (n.ate - n.de) * 100}%` }, foto(d, 192), h('b', { title: `Nível ${n.n}` }, String(n.n))), h('div', {}, h('h3', {}, d.nome), h('p', { className: 'cargo' }, n.titulo), d.frase && h('p', { className: 'frase' }, d.frase)), h('img', { className: 'boneco', alt: '', src: retratoDe(d), hidden: !d.foto })),
    h('div', { className: 'numeros' }, numeros(d).map(([a, b]) => h('span', {}, h('b', {}, a), b))),
    h('div', { className: 'calendario', role: 'img', 'aria-label': 'Estudo nas últimas 4 semanas' }, [...d.cal].map(c => h('i', { className: (c > 3 ? 'c ' : '') + ['', 'm1', 'm2', 'm3'][c % 4] }))),
    nomes.length > 0 && h('ul', { className: 'medalhas' }, nomes.slice(-4).reverse().map(c => h('li', { title: c.nota }, ico('certo'), c.nome))),
    h('footer', {}, h('span', {}, ico('xicara'), 'Café dos Devs'), h('span', {}, `Álbum ${d.album}/${ALBUM.length}`), h('span', {}, `Desde ${data(d.criado)}`)));
}

// ---------- imagem de 1200 x 630, o tamanho que as redes pedem ----------
const carrega = (src, fora) => new Promise(r => { const i = new Image(); if (fora) i.crossOrigin = 'anonymous'; i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
export async function imagem(d, endereco) {
  const W = 1200, H = 630, c = document.createElement('canvas'), g = c.getContext('2d'), T = 'Lexend, "Segoe UI", sans-serif', F = 'Figtree, "Segoe UI", sans-serif'; c.width = W; c.height = H;
  await Promise.all(['700 40px Lexend', '600 40px Lexend', '500 24px Figtree', '650 24px Figtree'].map(f => document.fonts.load(f))).catch(() => {});
  const [cidade, nogueira, retrato] = await Promise.all([carrega('compartilha.jpg'), carrega('madeira.webp'), d.foto ? carrega(fotoDe(d.foto, 400), true).then(i => i ?? carrega(retratoDe(d))) : carrega(retratoDe(d))]);
  const n = nivel(d.xp), texto = (t, x, y, f, cor, max = 9999, lado = 'left') => { g.font = f; g.fillStyle = cor; g.textAlign = lado; g.textBaseline = 'alphabetic'; t = String(t); if (g.measureText(t).width > max) { while (t && g.measureText(t + '…').width > max) t = t.slice(0, -1); t = t.trimEnd() + '…'; } g.fillText(t, x, y); return g.measureText(t).width; }, caixa = (x, y, w, h2, r) => { g.beginPath(); g.roundRect(x, y, w, h2, r); };
  g.fillStyle = '#1c100a'; g.fillRect(0, 0, W, H); if (cidade) { const k = Math.max(W / cidade.width, H / cidade.height); g.drawImage(cidade, (W - cidade.width * k) / 2, (H - cidade.height * k) / 2, cidade.width * k, cidade.height * k); } g.fillStyle = 'rgba(14,8,6,.38)'; g.fillRect(0, 0, W, H);
  const X = 60, Y = 60, w = W - 120, a = H - 120; g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 40; g.shadowOffsetY = 12; caixa(X, Y, w, a, 30); g.fillStyle = '#26160e'; g.fill(); g.restore(); g.save(); caixa(X, Y, w, a, 30); g.clip(); if (nogueira) for (let i = 0; i < 3; i++) g.drawImage(nogueira, X + i * 420, Y, 421, 520); const s = g.createLinearGradient(0, Y, 0, Y + a); s.addColorStop(0, 'rgba(34,19,11,.5)'); s.addColorStop(1, 'rgba(20,11,6,.78)'); g.fillStyle = s; g.fillRect(X, Y, w, a); g.restore(); caixa(X + 1.5, Y + 1.5, w - 3, a - 3, 29); g.strokeStyle = 'rgba(233,180,92,.75)'; g.lineWidth = 3; g.stroke();
  // foto com o anel do nível
  const cx = X + 138, cy = Y + 142, R = 86; g.lineWidth = 9; g.strokeStyle = 'rgba(255,214,160,.2)'; g.beginPath(); g.arc(cx, cy, R + 9, 0, 7); g.stroke(); g.strokeStyle = '#e9b45c'; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, R + 9, -Math.PI / 2, -Math.PI / 2 + Math.max(.02, (d.xp - n.de) / (n.ate - n.de)) * 2 * Math.PI); g.stroke(); g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.fillStyle = '#1d3a2d'; g.fillRect(cx - R, cy - R, 2 * R, 2 * R); if (retrato) g.drawImage(retrato, cx - R, cy - R, 2 * R, 2 * R); g.restore();
  g.fillStyle = '#e9b45c'; g.beginPath(); g.arc(cx + 66, cy + 66, 31, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = '#26160e'; g.stroke(); texto(n.n, cx + 66, cy + 76, `700 28px ${T}`, '#2a180d', 99, 'center');
  texto(d.nome, X + 276, Y + 118, `700 54px ${T}`, '#f8ead2', w - 320); texto(n.titulo, X + 276, Y + 162, `600 27px ${T}`, '#e9b45c', w - 320); if (d.frase) texto(d.frase, X + 276, Y + 206, `500 25px ${F}`, '#e4d3b8', w - 320);
  const L = numeros(d), q = (w - 88 - 36) / 4; L.forEach(([a1, b1], i) => { const x = X + 44 + i * (q + 12); caixa(x, Y + 262, q, 104, 18); g.fillStyle = 'rgba(255,214,160,.12)'; g.fill(); texto(a1, x + q / 2, Y + 316, `700 42px ${T}`, '#e9b45c', q - 16, 'center'); texto(b1, x + q / 2, Y + 348, `500 21px ${F}`, '#e4d3b8', q - 16, 'center'); });
  const lado = 26, passo = 33; [...d.cal].forEach((v, i) => { const x = X + 44 + i % 14 * passo, y = Y + 392 + (i / 14 | 0) * passo; caixa(x, y, lado, lado, 6); g.fillStyle = ['rgba(255,214,160,.17)', '#7a5226', '#b8842f', '#f3c469'][v % 4]; g.fill(); if (v > 3) { g.strokeStyle = '#dd5230'; g.lineWidth = 3; g.stroke(); } });
  texto('Café dos Devs', X + w - 44, Y + 424, `700 30px ${T}`, '#f8ead2', 480, 'right'); texto(endereco, X + w - 44, Y + 456, `500 21px ${F}`, '#cdb596', 480, 'right');
  return new Promise(r => c.toBlob(r, 'image/jpeg', .92));
}
