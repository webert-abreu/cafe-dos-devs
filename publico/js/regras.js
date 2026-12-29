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
export const LOJA = [
  { id: 'bone', tipo: 'chapeu', nome: 'Boné', preco: 40 }, { id: 'gorro', tipo: 'chapeu', nome: 'Gorro de lã', preco: 60 },
  { id: 'chef', tipo: 'chapeu', nome: 'Chapéu de confeiteiro', preco: 120 }, { id: 'mago', tipo: 'chapeu', nome: 'Chapéu de mago', preco: 200 },
  { id: 'coroa', tipo: 'chapeu', nome: 'Coroa', preco: 500 }, { id: 'pato', tipo: 'chapeu', nome: 'Pato de borracha', preco: 90 },
  { id: 'gato', tipo: 'pet', nome: 'Gato', preco: 150 }, { id: 'capivara', tipo: 'pet', nome: 'Capivara', preco: 220 },
  { id: 'robo', tipo: 'pet', nome: 'Robozinho', preco: 300 }, { id: 'fantasma', tipo: 'pet', nome: 'Fantasminha', preco: 260 },
  { id: 'vapor', tipo: 'rastro', nome: 'Rastro de vapor', preco: 80 }, { id: 'coracoes', tipo: 'rastro', nome: 'Rastro de corações', preco: 140 }, { id: 'codigo', tipo: 'rastro', nome: 'Rastro de código', preco: 180 },
];

// ---------- aparência ----------
export const PELES = ['#ffe0c8', '#f6c9a4', '#e3a878', '#c98a5a', '#a5683f', '#7d4a2b', '#5a3320', '#3d2317'];
export const CORES_CABELO = ['#1b1512', '#3b2417', '#6b3f22', '#a8662e', '#e0b15a', '#c2442a', '#b9b4ae', '#e86aa6', '#3f8fe0', '#4fbf83'];
export const CORES_ROUPA = ['#e8503a', '#f5b81f', '#2f9f6b', '#2f7fd0', '#7a55d8', '#e8739a', '#24303a', '#eef0ea', '#8b5a35', '#17a3a3'];
export const CABELOS = ['Curto', 'Topete', 'Cacheado', 'Black power', 'Chanel', 'Longo', 'Rabo de cavalo', 'Coque', 'Tranças', 'Raspado', 'Careca'];
export const ROUPAS = ['Camiseta', 'Moletom', 'Jaqueta', 'Vestido', 'Macacão'];
export const EXTRAS = ['Nada', 'Óculos', 'Fones', 'Barba', 'Óculos e barba', 'Hijab'];
const LIM = { pele: PELES, cabelo: CABELOS, corc: CORES_CABELO, roupa: ROUPAS, corr: CORES_ROUPA, corp: CORES_ROUPA, extra: EXTRAS };
export const arrumaAvatar = a => Object.fromEntries(Object.entries(LIM).map(([k, l]) => [k, Number.isInteger(a?.[k]) && a[k] >= 0 && a[k] < l.length ? a[k] : 0]));
export const sorteiaAvatar = () => { const a = Object.fromEntries(Object.entries(LIM).map(([k, l]) => [k, Math.floor(Math.random() * l.length)])); if (a.corp === a.corr) a.corp = (a.corr + 6) % 10; if (Math.random() < .55) a.extra = 0; return a; };
