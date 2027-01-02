import { limpa } from './texto.js';
import type { Dia, Trio } from './tipos.js';
// Os anúncios do café. O arquivo se chama letreiros porque bloqueadores barram nomes como "anuncios.js", e aí o jogo não abriria.
// Para ligar um, acrescente um bloco na lista ANUNCIOS e publique.
// O jogo, a página /anuncie e o servidor usam este mesmo arquivo.

// Para onde vai quem clica em "Quero anunciar". Vazio: abre um pedido no GitHub do projeto.
export const CONTATO = { whatsapp: '5555981590392', email: '', github: 'webert-abreu/cafe-dos-devs' }; // whatsapp só com números: 5511999999999

export type LugarDeTelao = 'principal' | 'lateral' | 'vertical';
/** Peças dentro do café: pôster e plaquinha no salão, quadro e plaquinha na biblioteca. */
export type LugarDeDentro = 'parede' | 'balcao' | 'leitura' | 'mesa';
export type LugarDeAnuncio = LugarDeTelao | LugarDeDentro | 'pausa';
/** O que dá para desenhar num telão: um anúncio, o convite da casa ou uma prévia. */
export interface Letreiro {
  id: string;
  marca: string;
  frase: string;
  cor: string;
  logo?: string;
  url?: string;
  site?: string;
  oferta?: string;
  cupom?: string;
  afiliado?: boolean;
  convite?: boolean;
  previa?: boolean;
}
export interface Anuncio extends Letreiro {
  url: string;
  lugares: LugarDeAnuncio[];
  de?: Dia;
  ate?: Dia;
}
/** Um anúncio de verdade traz o endereço; a prévia e o convite, não. */
export const eAnuncio = (a: Letreiro): a is Anuncio => 'lugares' in a;
export interface Previa extends Letreiro {
  site: string;
  previa: true;
}
export const LUGARES: Record<LugarDeAnuncio, { nome: string; nota: string }> = {
  principal: {
    nome: 'Telão principal',
    nota: 'O maior da cidade, no meio da vista. É o primeiro que aparece quando alguém entra.',
  },
  lateral: { nome: 'Telões das lojas', nota: 'Dois telões ao lado do café, perto da rua e dos carros.' },
  vertical: { nome: 'Painel vertical', nota: 'Alto e colorido na lateral do prédio, bom para um nome curto.' },
  parede: {
    nome: 'Pôster do salão',
    nota: 'Na parede de tijolos do primeiro andar, ao lado do cardápio, com moldura de latão e luz própria.',
  },
  balcao: { nome: 'Plaquinha do balcão', nota: '"Café oferecido por" e o nome da empresa, onde todo mundo pede café.' },
  leitura: {
    nome: 'Quadro da biblioteca',
    nota: 'No segundo andar, na parede ao lado dos mesões de estudo. Discreto, sem movimento.',
  },
  mesa: { nome: 'Mesa patrocinada', nota: 'Uma placa de latão com o nome da empresa na mesa do centro da biblioteca.' },
  pausa: {
    nome: 'Pausa do café',
    nota: 'Um cartão no fim da sessão de estudo, quando a pessoa vai descansar. Aceita cupom.',
  },
};

/* Modelo de anúncio:
  { id: 'minha-empresa',             // curto, sem espaço nem acento; não mude depois, porque os números usam ele
    marca: 'Minha Empresa',          // até 24 letras
    frase: 'O que você oferece',     // até 60 letras
    cor: '#5b2be0',                  // a cor da marca
    logo: 'marcas/minha.webp',     // opcional: imagem com fundo transparente, na pasta publico/marcas
    url: 'https://exemplo.com/',     // sempre https
    lugares: ['principal', 'pausa'], // principal, lateral, vertical, parede, balcao, leitura, mesa e pausa
    de: '2027-01-10', ate: '2027-02-10', // opcionais: primeiro e último dia
    oferta: 'Texto maior, que aparece ao tocar no telão', cupom: 'CAFE10', // opcionais
    afiliado: true },                // se o link é de afiliado: a pessoa é avisada, e o endereço não é alterado
*/
export const ANUNCIOS: Anuncio[] = [];

export const CONVITE: Letreiro = {
  id: 'casa',
  marca: 'SUA MARCA AQUI',
  frase: 'no meio de Nova York',
  cor: '#f0b344',
  convite: true,
};

export const site = (a: Pick<Letreiro, 'url'>): string => {
  try {
    return new URL(a.url ?? '').hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};
/** Os anúncios que valem hoje em um lugar (ou em qualquer um). */
export const valendo = (
  lugar: LugarDeAnuncio | '',
  dia: Dia = new Date().toLocaleDateString('sv-SE'),
  lista: Anuncio[] = ANUNCIOS,
): Anuncio[] =>
  lista.filter(a => (!lugar || a.lugares.includes(lugar)) && (!a.de || dia >= a.de) && (!a.ate || dia <= a.ate));
/** Endereço com a marca de origem, para a empresa ver as visitas no painel dela. Link de afiliado sai como veio. */
export function endereco(a: Anuncio, lugar: string): string {
  if (a.afiliado) return a.url;
  const u = new URL(a.url);
  for (const [k, v] of [
    ['utm_source', 'cafe-dos-devs'],
    ['utm_medium', lugar],
    ['utm_campaign', a.id],
  ] as [string, string][])
    if (!u.searchParams.has(k)) u.searchParams.set(k, v);
  return u.href;
}
/** Problemas de um anúncio, para o teste automático avisar antes de publicar. */
export function confere(a: Partial<Anuncio>): string[] {
  const e: string[] = [],
    data = (d?: Dia): boolean => d === undefined || /^\d{4}-\d\d-\d\d$/.test(d);
  if (!/^[a-z0-9-]{2,30}$/.test(a.id ?? '') || a.id === CONVITE.id) e.push('id');
  if (!a.marca || a.marca.length > 24) e.push('marca');
  if (!a.frase || a.frase.length > 60) e.push('frase');
  if (!/^#[0-9a-f]{6}$/i.test(a.cor ?? '')) e.push('cor');
  if (!/^https:\/\//.test(a.url ?? '') || !site(a)) e.push('url');
  if (!a.lugares?.length || a.lugares.some(l => !Object.hasOwn(LUGARES, l))) e.push('lugares');
  if (!data(a.de) || !data(a.ate) || (a.de ?? '') > (a.ate ?? '9')) e.push('datas');
  if ((a.oferta?.length ?? 0) > 200) e.push('oferta');
  if ((a.cupom?.length ?? 0) > 30) e.push('cupom');
  return e;
}

// ---------- prévia: o anúncio inteiro cabe no link ----------
export const paraPrevia = (a: Pick<Letreiro, 'marca' | 'frase' | 'cor' | 'site'>): string =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([a.marca, a.frase, a.cor, a.site ?? '']))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
export function daPrevia(s: string | null): Previa | null {
  try {
    if (!s || s.length > 700) return null;
    const l: unknown = JSON.parse(
      new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))),
    );
    if (!Array.isArray(l)) return null;
    const pedida: unknown = l[2];
    const marca = limpa(l[0], 24),
      cor = typeof pedida === 'string' && /^#[0-9a-f]{6}$/i.test(pedida) ? pedida : '#5b2be0',
      d = limpa(l[3], 40);
    return marca
      ? {
          id: 'previa',
          marca,
          frase: limpa(l[1], 60),
          cor,
          site: /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(d) ? d : '',
          previa: true,
        }
      : null;
  } catch {
    return null;
  }
}

// ---------- o desenho ----------
export const LETRA = 'Lexend, "Segoe UI", system-ui, sans-serif';
const canal = (c: string, i: number): number => parseInt(c.slice(i, i + 2), 16),
  rgb = (c: string): Trio => [canal(c, 1), canal(c, 3), canal(c, 5)],
  tom = (c: string, k: number): string =>
    `rgb(${rgb(c)
      .map(v => Math.round(k > 1 ? 255 - (255 - v) / k : v * k))
      .join()})`;
export const clara = (c: string): boolean => {
  const [r, g, b] = rgb(c);
  return r * 0.299 + g * 0.587 + b * 0.114 > 150;
};
type Pincel = CanvasRenderingContext2D;
const quebra = (g: Pincel, t: string, larg: number, max: number): string[] => {
  const l: string[] = [];
  let a = '';
  for (const p of t.split(' ')) {
    const q = a ? a + ' ' + p : p;
    if (a && g.measureText(q).width > larg) {
      l.push(a);
      a = p;
    } else a = q;
  }
  if (a) l.push(a);
  return l.length > max ? [...l.slice(0, max - 1), l.slice(max - 1).join(' ')] : l;
};
const cabe = (g: Pincel, linhas: string[], larg: number, tam: number, peso: number): number => {
  g.font = `${peso} ${tam}px ${LETRA}`;
  const m = Math.max(...linhas.map(l => g.measureText(l).width));
  if (m > larg) {
    tam = Math.floor((tam * larg) / m);
    g.font = `${peso} ${tam}px ${LETRA}`;
  }
  return tam;
};
/** Pinta o anúncio numa tela deitada ou em pé. t: segundos desde que ele entrou. */
export function desenhaAnuncio(
  g: Pincel,
  w: number,
  h: number,
  a: Letreiro,
  t = 9,
  logo: HTMLImageElement | null = null,
): void {
  const pe = h > w,
    m = pe ? 20 : 34,
    L = w - m * 2,
    tinta = clara(a.cor) ? '#1c100a' : '#ffffff',
    q = g.createLinearGradient(0, 0, pe ? 0 : w, h);
  g.save();
  g.shadowBlur = 0;
  g.globalAlpha = 1;
  q.addColorStop(0, tom(a.cor, 1.25));
  q.addColorStop(0.5, a.cor);
  q.addColorStop(1, tom(a.cor, clara(a.cor) ? 0.8 : 0.5));
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  {
    const x = (((t * 0.28) % 1.6) - 0.3) * (w + h),
      f = g.createLinearGradient(x, 0, x + h * 0.8, h * 0.5);
    f.addColorStop(0, 'rgba(255,255,255,0)');
    f.addColorStop(0.5, 'rgba(255,255,255,.22)');
    f.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
  } // um brilho atravessa a tela
  g.fillStyle = tinta;
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.globalAlpha = 0.75;
  g.font = `600 ${pe ? 17 : 19}px ${LETRA}`;
  g.fillText(a.convite ? 'ESPAÇO LIVRE' : a.previa ? 'PRÉVIA' : 'PUBLICIDADE', m, pe ? 26 : 28);
  g.globalAlpha = 1;
  g.textAlign = 'center';
  const entra = Math.min(1, t * 2.5),
    sobe = (1 - entra) ** 2 * 30,
    cy = pe ? h * 0.33 : h * 0.42;
  g.globalAlpha = entra;
  if (logo?.width) {
    const k = Math.min(L / logo.width, (pe ? 150 : 130) / logo.height),
      lw = logo.width * k,
      lh = logo.height * k;
    g.drawImage(logo, (w - lw) / 2, cy - lh / 2 + sobe, lw, lh);
  } else {
    const l = pe ? a.marca.split(' ') : [a.marca],
      tam = cabe(g, l, L, pe ? 62 : 104, 700);
    l.forEach((s, i) => g.fillText(s, w / 2, cy + (i - (l.length - 1) / 2) * tam * 1.08 + sobe));
  }
  g.globalAlpha = Math.min(1, Math.max(0, t * 2.5 - 0.8));
  const tf = pe ? 27 : 36;
  g.font = `500 ${tf}px ${LETRA}`;
  {
    const l = quebra(g, a.frase, L, pe ? 4 : 2),
      f = l.length ? cabe(g, l, L, tf, 500) : tf,
      y = pe ? h * 0.66 : h * 0.71;
    l.forEach((s, i) => g.fillText(s, w / 2, y + (i - (l.length - 1) / 2) * f * 1.2));
  }
  const fim = a.convite ? 'toque para anunciar' : a.site || site(a);
  if (fim) {
    g.globalAlpha = 0.85;
    cabe(g, [fim], L, pe ? 21 : 23, 600);
    g.fillText(fim, w / 2, h - (pe ? 30 : 26));
  }
  g.restore();
}

// ---------- as peças de dentro do café ----------
/** O tamanho do desenho de cada peça, na mesma proporção dela na cena. */
export const ARTES: Record<LugarDeDentro, { w: number; h: number }> = {
  parede: { w: 552, h: 780 },
  balcao: { w: 840, h: 252 },
  leitura: { w: 850, h: 600 },
  mesa: { w: 660, h: 250 },
};
export const eDeDentro = (l: string): l is LugarDeDentro => Object.hasOwn(ARTES, l);
/** Placa de latão gravada: uma linha pequena e um nome. */
export function latao(g: Pincel, w: number, h: number, cima: string, nome: string): void {
  const q = g.createLinearGradient(0, 0, w, h);
  [
    [0, '#8f6a2c'],
    [0.28, '#e2bd6d'],
    [0.5, '#c0954a'],
    [0.75, '#e8c67a'],
    [1, '#86622a'],
  ].forEach(([p, c]) => q.addColorStop(p as number, c as string));
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(60,36,10,.7)';
  g.lineWidth = 4;
  g.strokeRect(14, 14, w - 28, h - 28);
  g.fillStyle = 'rgba(60,36,10,.8)';
  for (const x of [32, w - 32])
    for (const y of [32, h - 32]) {
      g.beginPath();
      g.arc(x, y, 6, 0, 7);
      g.fill();
    }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const grava = (t: string, y: number): void => {
    g.fillStyle = 'rgba(255,240,200,.55)';
    g.fillText(t, w / 2, y + 2);
    g.fillStyle = '#2c1808';
    g.fillText(t, w / 2, y);
  };
  cabe(g, [cima], w - 110, h * 0.15, 600);
  grava(cima, h * 0.27);
  cabe(g, [nome], w - 96, h * 0.42, 700);
  grava(nome, h * 0.62);
}
/** Pinta um anúncio numa peça de dentro do café. */
export function desenhaDentro(
  g: Pincel,
  lugar: LugarDeDentro,
  a: Letreiro,
  logo: HTMLImageElement | null = null,
): void {
  const { w, h } = ARTES[lugar],
    selo = a.convite ? 'ESPAÇO LIVRE' : a.previa ? 'PRÉVIA' : 'PUBLICIDADE',
    fim = a.convite ? 'toque para anunciar' : a.site || site(a),
    poe = (x: number, y: number, larg: number, alto: number): boolean => {
      if (!logo?.width) return false;
      const k = Math.min(larg / logo.width, alto / logo.height);
      g.drawImage(logo, x - (logo.width * k) / 2, y - (logo.height * k) / 2, logo.width * k, logo.height * k);
      return true;
    };
  if (lugar === 'balcao') return latao(g, w, h, 'CAFÉ OFERECIDO POR', a.marca);
  if (lugar === 'mesa') return latao(g, w, h, 'MESA PATROCINADA', a.marca);
  g.save();
  g.textBaseline = 'middle';
  if (lugar === 'leitura') {
    // fundo escuro e um filete: não disputa a atenção de quem estuda
    const m = 58;
    g.fillStyle = '#11191f';
    g.fillRect(0, 0, w, h);
    g.fillStyle = a.cor;
    g.fillRect(0, 0, 22, h);
    g.textAlign = 'left';
    g.fillStyle = 'rgba(239,227,203,.6)';
    g.font = `600 21px ${LETRA}`;
    g.fillText(selo, m, 52);
    if (!poe(w / 2, h * 0.38, w - m * 2, 170)) {
      g.fillStyle = '#ffffff';
      cabe(g, [a.marca], w - m * 2, 118, 700);
      g.fillText(a.marca, m, h * 0.38);
    }
    g.fillStyle = tom(a.cor, clara(a.cor) ? 1 : 1.8);
    g.fillRect(m, h * 0.54, 110, 6);
    g.fillStyle = '#efe3cb';
    g.font = `500 42px ${LETRA}`;
    quebra(g, a.frase, w - m * 2, 2).forEach((t, i) => g.fillText(t, m, h * 0.65 + i * 54, w - m * 2));
    g.fillStyle = 'rgba(239,227,203,.75)';
    cabe(g, [fim], w - m * 2, 27, 600);
    g.fillText(fim, m, h - 46);
    g.restore();
    return;
  }
  // pôster dos anos 80: sol listrado atrás do nome. O convite usa os tons da casa, para não gritar na parede
  const cor = a.convite ? '#4a2114' : a.cor,
    tinta = a.convite ? '#f0cd86' : clara(cor) ? '#1c100a' : '#ffffff',
    m = 44,
    L = w - m * 2,
    f = g.createLinearGradient(0, 0, 0, h),
    y = h * 0.37;
  f.addColorStop(0, tom(cor, clara(cor) ? 1 : 0.55));
  f.addColorStop(0.6, cor);
  f.addColorStop(1, tom(cor, clara(cor) ? 0.72 : 0.42));
  g.fillStyle = f;
  g.fillRect(0, 0, w, h);
  g.save();
  g.beginPath();
  g.arc(w / 2, y, 196, 0, 7);
  g.clip();
  g.globalAlpha = 0.3;
  g.fillStyle = a.convite ? '#e0913f' : clara(cor) ? '#ffffff' : tom(cor, 2.6);
  g.fillRect(0, y - 200, w, 200);
  for (let i = 0; i < 7; i++) g.fillRect(0, y + 8 + i * 28, w, 20 - i * 2.4);
  g.restore();
  g.fillStyle = tinta;
  g.textAlign = 'center';
  g.globalAlpha = 0.8;
  g.font = `600 21px ${LETRA}`;
  g.fillText(selo, w / 2, 40);
  g.globalAlpha = 1;
  if (!poe(w / 2, y, L, 210)) {
    const l = a.marca.length > 9 ? quebra(g, a.marca, 1, 3) : [a.marca],
      tam = cabe(g, l, L, 108, 700);
    l.forEach((t, i) => g.fillText(t, w / 2, y + (i - (l.length - 1) / 2) * tam * 1.02));
  }
  g.font = `500 38px ${LETRA}`;
  quebra(g, a.convite ? 'na parede do café mais dev de Nova York' : a.frase, L, 4).forEach((t, i) =>
    g.fillText(t, w / 2, h * 0.69 + i * 46, L),
  );
  g.globalAlpha = 0.85;
  cabe(g, [fim], L, 27, 600);
  g.fillText(fim, w / 2, h - 38);
  g.restore();
}
