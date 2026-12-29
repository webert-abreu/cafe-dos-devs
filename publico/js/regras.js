// Regras do jogo: níveis, recompensas, missões, loja e cardápio. Só números e funções puras.
export const XP_MINUTO = 2, GRAO_MINUTO = 1, METAS = [15, 25, 50, 90], META_CASA = 120, SELOS = 7;

const base = n => 40 * (n - 1) + 15 * (n - 1) * (n - 2); // xp total para chegar ao nível n
export function nivel(xp) { let n = 1; while (xp >= base(n + 1)) n++; return { n, de: base(n), ate: base(n + 1), titulo: titulo(n) }; }
export const TITULOS = [[1, 'Grão verde'], [3, 'Torra clara'], [6, 'Torra média'], [10, 'Torra escura'], [15, 'Espresso duplo'], [20, 'Barista'], [30, 'Mestre de torra']];
const titulo = n => TITULOS.findLast(t => n >= t[0])[1];

export const TEMAS = { prog: 'Programação', ia: 'Inteligência artificial', livre: 'Outro assunto' };

// ---------- missões do dia: uma de cada grupo, iguais para todo mundo ----------
const MISSOES = [
  [{ id: 'm25', nome: 'Estude 25 minutos', campo: 'min', n: 25 }, { id: 'm40', nome: 'Estude 40 minutos', campo: 'min', n: 40 }, { id: 'm15', nome: 'Estude 15 minutos', campo: 'min', n: 15 }],
  [{ id: 'lic', nome: 'Passe em uma lição', campo: 'lic', n: 1 }, { id: 'rod', nome: 'Acerte 3 na Roda de Perguntas', campo: 'rod', n: 3 }, { id: 'des', nome: 'Resolva o desafio de código', campo: 'des', n: 1 }],
  [{ id: 'dia', nome: 'Conte no mural o que aprendeu', campo: 'dia', n: 1 }, { id: 'caf', nome: 'Peça alguma coisa no balcão', campo: 'caf', n: 1 }, { id: 'fal', nome: 'Diga oi no chat', campo: 'fal', n: 1 }],
];
export const PREMIO_MISSAO = 15;
export const numeroDoDia = dia => Math.round(Date.parse(dia + 'T12:00:00Z') / 864e5);
export const missoesDe = dia => { const n = numeroDoDia(dia); return MISSOES.map((g, i) => g[(n + i * 2) % g.length]); };

// ---------- balcão ----------
export const CARDAPIO = [
  { id: 'coado', nome: 'Café coado', preco: 0, cor: '#3a1d10', louca: '#f4f1ea', nota: 'por conta da casa' },
  { id: 'espresso', nome: 'Espresso', preco: 5, bonus: 10, cor: '#2a130a', louca: '#e8503a', nota: 'curto e direto' },
  { id: 'cappuccino', nome: 'Cappuccino', preco: 8, bonus: 15, cor: '#d9a978', louca: '#f4f1ea', nota: 'espuma alta e canela' },
  { id: 'gelado', nome: 'Café gelado', preco: 8, bonus: 15, cor: '#7a4a2c', louca: '#9fd8e8', nota: 'para dias de deploy' },
  { id: 'matcha', nome: 'Matcha', preco: 10, bonus: 20, cor: '#8fbf5a', louca: '#2f6d5c', nota: 'foco sem pressa' },
  { id: 'chocolate', nome: 'Chocolate quente', preco: 10, bonus: 20, cor: '#54291a', louca: '#f5b81f', nota: 'com marshmallow' },
];
export const MIN_BONUS = 30; // minutos de estudo que o bônus da bebida dura

// ---------- lojinha ----------
// mesa: um enfeite que fica ao seu lado quando você senta. placa: o acabamento do seu nome.
export const LOJA = [
  { id: 'suculenta', tipo: 'mesa', nome: 'Vasinho verde', preco: 40, nota: 'não reclama se você esquecer da água' }, { id: 'pato', tipo: 'mesa', nome: 'Pato de borracha', preco: 60, nota: 'explique o bug para ele' },
  { id: 'vaso', tipo: 'mesa', nome: 'Vaso de latão', preco: 160, nota: 'achado em antiquário' }, { id: 'busto', tipo: 'mesa', nome: 'Busto de mármore', preco: 500, nota: 'para quem já viu de tudo' },
  { id: 'nogueira', tipo: 'placa', nome: 'Placa de nogueira', preco: 80, nota: 'madeira escura, letra clara' }, { id: 'esmalte', tipo: 'placa', nome: 'Placa esmaltada', preco: 140, nota: 'verde garrafa com filete' }, { id: 'latao', tipo: 'placa', nome: 'Placa de latão', preco: 260, nota: 'polida toda manhã' },
];

// ---------- personagens ----------
export const ELENCO = [['Female_Adult_01', 'Debbie'], ['Male_Adult_12', 'Marcus'], ['Female_Adult_04', 'Heather'], ['Male_Adult_04', 'Ray'], ['Female_Adult_11', 'Denise'], ['Male_Adult_10', 'Kenji'], ['Female_Adult_05', 'Joanne'], ['Male_Adult_03', 'Walter'], ['Female_Adult_12', 'Kim'], ['Male_Adult_09', 'Steve'], ['Female_Adult_08', 'Laura'], ['Male_Adult_13', 'Gary'], ['Female_Adult_02', 'Susan'], ['Male_Adult_06', 'Danny']].map(([id, nome]) => ({ id, nome }));
export const arrumaAvatar = a => ({ p: Number.isInteger(a?.p) && a.p >= 0 && a.p < ELENCO.length ? a.p : 0 });
export const sorteiaAvatar = () => ({ p: Math.floor(Math.random() * ELENCO.length) });
