// O crachá de cada pessoa: aparece no perfil, ao clicar em alguém, na página do link e na imagem para compartilhar.
import { CONQUISTAS, ELENCO, nivel } from './regras.js';
import type { Cracha, Dia } from './tipos.js';
import { ALBUM } from './album.js';
import { h, ico, pincel } from './base.js';

/** A foto pública da conta do GitHub, pelo número dela. */
export const fotoDe = (id: number, s = 96): string => `https://avatars.githubusercontent.com/u/${id}?s=${s}&v=4`;
/** O que basta para mostrar o rosto de alguém. */
export interface Rosto {
  foto?: number | undefined;
  av: number;
}
const retratoDe = (d: Rosto): string => `gente/${(ELENCO[d.av] ?? ELENCO[0])?.id ?? ''}.webp`;
export function foto(d: Rosto, s?: number): HTMLImageElement {
  const i = h('img', { alt: '', src: d.foto ? fotoDe(d.foto, s) : retratoDe(d), draggable: false });
  if (d.foto)
    i.addEventListener(
      'error',
      () => {
        i.src = retratoDe(d);
      },
      { once: true },
    );
  return i;
}

// no link o crachá viaja como uma lista curta; aqui ela volta a ter nomes
export function daLista(a: readonly unknown[]): Cracha {
  const texto = (i: number): string => (typeof a[i] === 'string' ? a[i] : ''),
    numero = (i: number): number => (Number.isFinite(a[i]) ? Number(a[i]) : 0),
    conq: unknown[] = Array.isArray(a[8]) ? a[8] : [];
  return {
    nome: texto(1),
    foto: numero(2) || undefined,
    xp: numero(3),
    seq: numero(4),
    melhor: numero(5),
    total: numero(6),
    cal: texto(7),
    conq: conq.flatMap(i => (typeof i === 'number' && CONQUISTAS[i]?.id) || []),
    nc: numero(9),
    album: numero(10),
    av: numero(11),
    frase: texto(12),
    dia: texto(13),
    criado: texto(14),
  };
}
export const paraLista = (d: Cracha): unknown[] => [
  1,
  d.nome,
  d.foto,
  d.xp,
  d.seq,
  d.melhor,
  d.total,
  d.cal,
  d.conq.map(c => CONQUISTAS.findIndex(x => x.id === c)),
  d.nc,
  d.album,
  d.av,
  d.frase,
  d.dia,
  d.criado,
];
const data = (d: Dia): string => d.split('-').reverse().join('/'),
  tempo = (m: number): [string, string] =>
    m < 60
      ? [String(m), m === 1 ? 'minuto' : 'minutos']
      : [`${Math.floor(m / 60)}h${m % 60 && m < 6000 ? String(m % 60).padStart(2, '0') : ''}`, 'de estudo'];
const numeros = (d: Cracha): [string, string][] => [
  [String(d.seq), d.seq === 1 ? 'dia seguido' : 'dias seguidos'],
  [String(d.melhor), 'recorde'],
  tempo(d.total),
  [`${d.nc}/${CONQUISTAS.length}`, 'conquistas'],
];
export const resumo = (d: Cracha): string =>
  `Nível ${nivel(d.xp).n}, ${nivel(d.xp).titulo}. ${d.seq > 1 ? `${d.seq} dias seguidos e ` : ''}${tempo(d.total).join(' ').replace(/h(\d)/, 'h$1')}${d.total < 60 ? ' de estudo' : ''} no Café dos Devs.`;

export function cracha(d: Cracha): HTMLElement {
  const n = nivel(d.xp),
    nomes = d.conq.flatMap(c => CONQUISTAS.find(x => x.id === c) ?? []);
  return h(
    'article',
    { className: 'cracha' },
    h(
      'header',
      {},
      h(
        'div',
        { className: 'foto', style: `--k:${((d.xp - n.de) / (n.ate - n.de)) * 100}%` },
        foto(d, 192),
        h('b', { title: `Nível ${n.n}` }, String(n.n)),
      ),
      h(
        'div',
        {},
        h('h3', {}, d.nome),
        h('p', { className: 'cargo' }, n.titulo),
        d.frase && h('p', { className: 'frase' }, d.frase),
      ),
      h('img', { className: 'boneco', alt: '', src: retratoDe(d), hidden: !d.foto }),
    ),
    h(
      'div',
      { className: 'numeros' },
      numeros(d).map(([a, b]) => h('span', {}, h('b', {}, a), b)),
    ),
    h(
      'div',
      { className: 'calendario', role: 'img', 'aria-label': 'Estudo nas últimas 4 semanas' },
      [...d.cal].map(c =>
        h('i', { className: (Number(c) > 3 ? 'c ' : '') + (['', 'm1', 'm2', 'm3'][Number(c) % 4] ?? '') }),
      ),
    ),
    nomes.length > 0 &&
      h(
        'ul',
        { className: 'medalhas' },
        nomes
          .slice(-4)
          .reverse()
          .map(c => h('li', { title: c.nota }, ico('certo'), c.nome)),
      ),
    h(
      'footer',
      {},
      h('span', {}, ico('xicara'), 'Café dos Devs'),
      h('span', {}, `Álbum ${d.album}/${ALBUM.length}`),
      h('span', {}, `Desde ${data(d.criado)}`),
    ),
  );
}

// ---------- imagem de 1200 x 630, o tamanho que as redes pedem ----------
const carrega = (src: string, fora = false): Promise<HTMLImageElement | null> =>
  new Promise(r => {
    const i = new Image();
    if (fora) i.crossOrigin = 'anonymous';
    i.onload = () => r(i);
    i.onerror = () => r(null);
    i.src = src;
  });
/** O crachá em JPEG, ou null se o navegador não conseguir. */
export async function imagem(d: Cracha, endereco: string): Promise<Blob | null> {
  const W = 1200,
    H = 630,
    c = document.createElement('canvas'),
    g = pincel(c),
    T = 'Lexend, "Segoe UI", sans-serif',
    F = 'Figtree, "Segoe UI", sans-serif';
  c.width = W;
  c.height = H;
  await Promise.all(
    ['700 40px Lexend', '600 40px Lexend', '500 24px Figtree', '650 24px Figtree'].map(f => document.fonts.load(f)),
  ).catch(() => {});
  const [cidade, nogueira, retrato] = await Promise.all([
    carrega('compartilha.jpg'),
    carrega('madeira.webp'),
    d.foto ? carrega(fotoDe(d.foto, 400), true).then(i => i ?? carrega(retratoDe(d))) : carrega(retratoDe(d)),
  ]);
  const n = nivel(d.xp),
    texto = (
      t: string,
      x: number,
      y: number,
      f: string,
      cor: string,
      max = 9999,
      lado: CanvasTextAlign = 'left',
    ): number => {
      g.font = f;
      g.fillStyle = cor;
      g.textAlign = lado;
      g.textBaseline = 'alphabetic';
      if (g.measureText(t).width > max) {
        while (t && g.measureText(t + '…').width > max) t = t.slice(0, -1);
        t = t.trimEnd() + '…';
      }
      g.fillText(t, x, y);
      return g.measureText(t).width;
    },
    caixa = (x: number, y: number, w: number, h2: number, r: number): void => {
      g.beginPath();
      g.roundRect(x, y, w, h2, r);
    };
  g.fillStyle = '#1c100a';
  g.fillRect(0, 0, W, H);
  if (cidade) {
    const k = Math.max(W / cidade.width, H / cidade.height);
    g.drawImage(cidade, (W - cidade.width * k) / 2, (H - cidade.height * k) / 2, cidade.width * k, cidade.height * k);
  }
  g.fillStyle = 'rgba(14,8,6,.38)';
  g.fillRect(0, 0, W, H);
  const X = 60,
    Y = 60,
    w = W - 120,
    a = H - 120;
  g.save();
  g.shadowColor = 'rgba(0,0,0,.7)';
  g.shadowBlur = 40;
  g.shadowOffsetY = 12;
  caixa(X, Y, w, a, 30);
  g.fillStyle = '#26160e';
  g.fill();
  g.restore();
  g.save();
  caixa(X, Y, w, a, 30);
  g.clip();
  if (nogueira) for (let i = 0; i < 3; i++) g.drawImage(nogueira, X + i * 420, Y, 421, 520);
  const s = g.createLinearGradient(0, Y, 0, Y + a);
  s.addColorStop(0, 'rgba(34,19,11,.5)');
  s.addColorStop(1, 'rgba(20,11,6,.78)');
  g.fillStyle = s;
  g.fillRect(X, Y, w, a);
  g.restore();
  caixa(X + 1.5, Y + 1.5, w - 3, a - 3, 29);
  g.strokeStyle = 'rgba(233,180,92,.75)';
  g.lineWidth = 3;
  g.stroke();
  // foto com o anel do nível
  const cx = X + 138,
    cy = Y + 142,
    R = 86;
  g.lineWidth = 9;
  g.strokeStyle = 'rgba(255,214,160,.2)';
  g.beginPath();
  g.arc(cx, cy, R + 9, 0, 7);
  g.stroke();
  g.strokeStyle = '#e9b45c';
  g.lineCap = 'round';
  g.beginPath();
  g.arc(cx, cy, R + 9, -Math.PI / 2, -Math.PI / 2 + Math.max(0.02, (d.xp - n.de) / (n.ate - n.de)) * 2 * Math.PI);
  g.stroke();
  g.save();
  g.beginPath();
  g.arc(cx, cy, R, 0, 7);
  g.clip();
  g.fillStyle = '#1d3a2d';
  g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  if (retrato) g.drawImage(retrato, cx - R, cy - R, 2 * R, 2 * R);
  g.restore();
  g.fillStyle = '#e9b45c';
  g.beginPath();
  g.arc(cx + 66, cy + 66, 31, 0, 7);
  g.fill();
  g.lineWidth = 5;
  g.strokeStyle = '#26160e';
  g.stroke();
  texto(String(n.n), cx + 66, cy + 76, `700 28px ${T}`, '#2a180d', 99, 'center');
  texto(d.nome, X + 276, Y + 118, `700 54px ${T}`, '#f8ead2', w - 320);
  texto(n.titulo, X + 276, Y + 162, `600 27px ${T}`, '#e9b45c', w - 320);
  if (d.frase) texto(d.frase, X + 276, Y + 206, `500 25px ${F}`, '#e4d3b8', w - 320);
  const L = numeros(d),
    q = (w - 88 - 36) / 4;
  L.forEach(([a1, b1], i) => {
    const x = X + 44 + i * (q + 12);
    caixa(x, Y + 262, q, 104, 18);
    g.fillStyle = 'rgba(255,214,160,.12)';
    g.fill();
    texto(a1, x + q / 2, Y + 316, `700 42px ${T}`, '#e9b45c', q - 16, 'center');
    texto(b1, x + q / 2, Y + 348, `500 21px ${F}`, '#e4d3b8', q - 16, 'center');
  });
  const lado = 26,
    passo = 33;
  [...d.cal].forEach((letra, i) => {
    const v = Number(letra);
    const x = X + 44 + (i % 14) * passo,
      y = Y + 392 + ((i / 14) | 0) * passo;
    caixa(x, y, lado, lado, 6);
    g.fillStyle = ['rgba(255,214,160,.17)', '#7a5226', '#b8842f', '#f3c469'][v % 4]!;
    g.fill();
    if (v > 3) {
      g.strokeStyle = '#dd5230';
      g.lineWidth = 3;
      g.stroke();
    }
  });
  texto('Café dos Devs', X + w - 44, Y + 424, `700 30px ${T}`, '#f8ead2', 480, 'right');
  texto(endereco, X + w - 44, Y + 456, `500 21px ${F}`, '#cdb596', 480, 'right');
  return new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
}
