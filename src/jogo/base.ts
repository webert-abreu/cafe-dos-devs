// Peças da interface: criar elementos e os ícones.

/** O elemento da página. Dá erro na hora se ele não existe. */
export function $<E extends Element = HTMLElement>(seletor: string, dentro: ParentNode = document): E {
  const e = dentro.querySelector<E>(seletor);
  if (!e) throw new Error(`Falta ${seletor} na página.`);
  return e;
}
/** O mesmo, para o que pode não estar lá. */
export const procura = <E extends Element = HTMLElement>(seletor: string, dentro: ParentNode = document): E | null =>
  dentro.querySelector<E>(seletor);
/** O pincel 2D de um canvas. */
export function pincel(c: HTMLCanvasElement, o?: CanvasRenderingContext2DSettings): CanvasRenderingContext2D {
  const g = c.getContext('2d', o);
  if (!g) throw new Error('Este navegador não desenha em canvas.');
  return g;
}

/**
 * HTML feito pelo próprio jogo, como os desenhos em SVG. É o único texto que pode virar HTML na página.
 * Um texto comum não passa por aqui: o compilador recusa. É isso que impede alguém de colocar código no nome ou no chat.
 */
export type Desenho = string & { readonly __desenho: unique symbol };
export const desenho = (svg: string): Desenho => svg as Desenho;

export type Filho = Node | string | false | 0 | null | undefined | readonly Filho[];
type Tags = HTMLElementTagNameMap;
type Solto = string | number | boolean | null | undefined;
export type Atributos<K extends keyof Tags> = Partial<
  Omit<Tags[K], 'style' | 'list' | 'role' | 'width' | 'height' | 'autocomplete'>
> & {
  style?: string;
  html?: Desenho;
  role?: string;
  list?: string;
  autocomplete?: string;
  width?: number;
  height?: number;
} & { [atributo: `aria-${string}` | `data-${string}`]: Solto };
/** Cria um elemento. Os textos entram sempre como texto, nunca como HTML. */
export function h<K extends keyof Tags>(tag: K, o: Atributos<K> = {}, ...filhos: Filho[]): Tags[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(o) as [string, unknown][])
    if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'html') e.innerHTML = v as Desenho;
    else if (k === 'style') e.style.cssText = String(v);
    else if (k in e && k !== 'list') Reflect.set(e, k, v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : String(v));
  poe(e, filhos);
  return e;
}
/** Troca tudo o que há dentro do elemento. O que for vazio, falso ou nulo fica de fora. */
export function recheia(e: Element, ...filhos: Filho[]): void {
  e.replaceChildren();
  poe(e, filhos);
}
/** O elemento com o foco do teclado. */
export const comFoco = (): HTMLElement | null =>
  document.activeElement instanceof HTMLElement ? document.activeElement : null;
function poe(e: Element, filhos: readonly Filho[]): void {
  for (const f of filhos)
    if (typeof f === 'string' || f instanceof Node) e.append(f);
    else if (f) poe(e, f);
}
const I = {
  rua: '<path fill-rule="evenodd" d="M9.500 2.500h5v2.300h1.200c.9 0 1.600.5 1.900 1.300l1.700 4.700c.9.400 1.500 1.300 1.500 2.300v6.400c0 .6-.4 1-1 1h-1.600c-.6 0-1-.4-1-1V18H6.800v1.500c0 .6-.4 1-1 1H4.200c-.6 0-1-.4-1-1v-6.400c0-1 .6-1.900 1.500-2.300l1.700-4.700c.3-.8 1-1.300 1.900-1.300h1.200zM8.400 7.200 7.200 10.500h9.600l-1.200-3.300zM7 12.800a1.400 1.400 0 1 0 0 2.800 1.400 1.400 0 0 0 0-2.800zm10 0a1.400 1.400 0 1 0 0 2.800 1.400 1.400 0 0 0 0-2.800z"/>',
  foco: '<path d="M7 4.200v15.600c0 .9 1 1.400 1.700.9l11.600-7.800a1.100 1.100 0 0 0 0-1.800L8.700 3.300C8 2.800 7 3.300 7 4.200z"/>',
  pausa:
    '<rect x="5.500" y="4" width="4.800" height="16" rx="1.500"/><rect x="13.700" y="4" width="4.800" height="16" rx="1.500"/>',
  para: '<rect x="5" y="5" width="14" height="14" rx="3"/>',
  tela: '<path d="M4 9.500V4h5.500M14.500 4H20v5.500M20 14.500V20h-5.500M9.500 20H4v-5.500" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>',
  casa: '<path d="M12 3 2.500 11H5v9h5.500v-6h3v6H19v-9h2.500z"/>',
  xicara:
    '<path fill-rule="evenodd" d="M4 8h13v1.500h1.500a3.500 3.500 0 0 1 0 7h-2A6 6 0 0 1 11.500 20h-2A5.500 5.500 0 0 1 4 14.500zm13 3.500v3h1.500a1.500 1.500 0 0 0 0-3zM8 2h1.800v4H8zm4 0h1.800v4H12z"/>',
  github:
    '<path d="M12 1.500a10.500 10.500 0 0 0-3.300 20.500c.500.100.700-.200.700-.500v-1.900c-2.900.600-3.500-1.300-3.500-1.300-.500-1.200-1.200-1.500-1.200-1.500-.900-.700.100-.700.100-.700 1 .100 1.600 1.100 1.600 1.100.900 1.600 2.500 1.100 3.100.900.100-.700.400-1.100.700-1.400-2.300-.300-4.800-1.200-4.800-5.200 0-1.100.400-2.100 1.100-2.800-.100-.300-.500-1.300.100-2.800 0 0 .900-.300 2.900 1.100a10 10 0 0 1 5.200 0c2-1.400 2.900-1.100 2.900-1.100.600 1.500.200 2.500.100 2.800.700.700 1.100 1.700 1.100 2.800 0 4-2.500 4.900-4.800 5.200.400.300.700 1 .700 2v2.900c0 .300.200.600.700.500A10.500 10.500 0 0 0 12 1.500z"/>',
  fogo: '<path d="M12 2c1 4-5 6-5 12a5 5 0 0 0 10 0c0-3-1.500-4.500-2-6.500-1 1-1.500 2-1.500 3C12 8 13.500 5 12 2z"/>',
  grao: '<path fill-rule="evenodd" d="M17.500 3.500c4 3 3 10-1 14s-9 4-11 1.500-1.500-8 2.500-12 7-5.500 9.500-3.500zM16 6c-3 4-9 5-9.500 11 2-5 9-6 9.500-11z"/>',
  nota: '<path d="M9 4v11.200A3.500 3.500 0 1 0 11 18V8l8-2v7.200A3.500 3.500 0 1 0 21 16V2z"/>',
  x: '<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  envia: '<path d="M3 11.500 21 3l-6 18-3.500-7z"/>',
  certo:
    '<path d="m5 13 4.500 4.500L19 7" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',
  gente:
    '<path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 9c0-4 3-7 7-7s7 3 7 7zm14-9a3 3 0 1 0-1-6 6 6 0 0 1-1 5.500zm2 9h4c0-4-2-6.500-5-7a9 9 0 0 1 1 7z"/>',
  mao: '<path d="M7 12V6a1.500 1.500 0 0 1 3 0v4-6a1.500 1.500 0 0 1 3 0v6-5a1.500 1.500 0 0 1 3 0v6-3a1.500 1.500 0 0 1 3 0v7c0 4-2 7-6 7-3 0-5-1-7-5l-2-4c0-2 2-2 3-.500z"/>',
  riso: '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM7 9h3v2H7zm7 0h3v2h-3zm-7 4h10a5 5 0 0 1-10 0z"/>',
  palmas:
    '<path d="M12 2l2.200 6.300 6.600.200-5.200 4.100 1.800 6.400L12 15.300 6.600 19l1.800-6.400L3.200 8.500l6.600-.200z"/>',
  danca:
    '<path d="M13 5.500a2.300 2.300 0 1 0-4.600 0 2.300 2.300 0 0 0 4.600 0zM5 9l4 1 1 5-3 6h2.600l2.700-5 3 2 .500 4H18l-1-6-3-2.500V10l5-3-1-1.800L12 9 6 7z"/>',
  livro: '<path d="M3 5c4-1.500 7-1 9 1 2-2 5-2.500 9-1v14c-4-1.500-7-1-9 1-2-2-5-2.500-9-1z"/>',
  relogio:
    '<path fill-rule="evenodd" d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1.300 5h-2.600v6l4.300 3 1.500-2-3.200-2.300z"/>',
  cadeira: '<path d="M6 3h3v9h9a2 2 0 0 1 2 2v7h-3v-5H9v5H6z"/>',
  cubo: '<path d="M4 7l8-4 8 4v10l-8 4-8-4z"/>',
  presente:
    '<path fill-rule="evenodd" d="M3 8h4.200A3 3 0 0 1 12 4.500 3 3 0 0 1 16.800 8H21v4h-8V8h-2v4H3zm6.300 0H11V6.600A1.200 1.200 0 1 0 9.300 8zM13 8h1.700A1.200 1.200 0 1 0 13 6.600zM4 13.500h7V21H4zm9 0h7V21h-7z"/>',
  mais: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  menos: '<path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  mira: '<path fill-rule="evenodd" d="M11 2h2v3.100A7 7 0 0 1 18.900 11H22v2h-3.100A7 7 0 0 1 13 18.900V22h-2v-3.100A7 7 0 0 1 5.100 13H2v-2h3.100A7 7 0 0 1 11 5.100zm1 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2.800a2.200 2.200 0 1 1 0 4.400 2.200 2.200 0 0 1 0-4.400z"/>',
  escada: '<path d="M3 21v-5h5v-5h5V6h5V3h3v6h-5v5h-5v5H6v2z"/>',
};
export type Icone = keyof typeof I;
export const ico = (n: Icone): HTMLElement =>
  h('span', {
    className: 'ico',
    html: desenho(`<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${I[n]}</svg>`),
  });
export const graos = (n: number | string): HTMLElement => h('span', { className: 'graos' }, ico('grao'), String(n));
