// A planta da cafeteria. O servidor, a tela e o renderizador do cenário usam este mesmo arquivo.
// x cresce para a direita, z cresce para a frente. "r" é para onde a pessoa olha: 0 = para a frente (+z).
// Mudou algo aqui? Os móveis estão desenhados na imagem do cenário: renderize de novo (veja CONTRIBUTING.md).
export const SALA = { x0: -9.5, x1: 9.5, z0: -7.5, z1: 7.5, alto: 4.3 };
export const ENTRADA = { x: 1, z: 6.5, r: Math.PI };
export const PORTA = { x0: .2, x1: 1.8 };

export const MESAS = [{ x: .7, z: -.9 }, { x: 4.9, z: -1.7 }, { x: 1.5, z: 2.9 }, { x: 6.4, z: 1.5 }].map(m => ({ ...m, raio: .67, n: 4 }));
export const MESAO = { x: 6.1, z: 5.2, w: 3.8, d: 1 };
export const BALCAO = { x0: -3.2, x1: 3.4, z0: -5.25, z1: -4.5 };
export const LAREIRA = { z: -1.6, w: 2.3, d: .55 };
export const SOFA = { x: -6.3, z: -3.75, w: 2.74 };
export const POLTRONAS = [{ x: -8.05, z: -5.95, r: Math.PI / 4, tipo: 'ArmChair_01' }, { x: -4.35, z: -1.35, r: -Math.PI / 2 - .15, tipo: 'GreenChair_01' }, { x: -6.5, z: .45, r: Math.PI + .2, tipo: 'GreenChair_01' }];
export const ESCADA = { x0: 5.9, x1: 9.3, z1: -6.25, patamar: 7, alto: 2.4, degraus: 12 };
export const JANELA = { z0: 1.7, z1: 5, y0: 1.05, y1: 3.5 };

// A Roda de Perguntas: quatro tapetes no chão. Você responde andando até um deles.
export const RODA = { x: -4.7, z: 4.35, lado: 2.1 };
export const TAPETES = ['A', 'B', 'C', 'D'].map((letra, i) => ({ letra, cor: ['#a8322a', '#2c5f8f', '#b98324', '#3b7350'][i], x: RODA.x + (i % 2 ? .5 : -.5) * RODA.lado, z: RODA.z + (i > 1 ? .5 : -.5) * RODA.lado }));
export const tapeteEm = (x, z) => TAPETES.findIndex(t => Math.abs(x - t.x) < RODA.lado / 2 && Math.abs(z - t.z) < RODA.lado / 2);

// y: quanto o corpo sobe ao sentar. mesaY: altura do apoio do notebook e da xícara; colo: sem mesa na frente.
export const ASSENTOS = [];
const poe = (x, z, r, tipo, mesa, o = {}) => ASSENTOS.push({ x, z, r, tipo, mesa, y: 0, mesaY: .77, frente: .52, sai: [x - Math.sin(r) * .62, z - Math.cos(r) * .62], ...o });
MESAS.forEach((m, k) => { for (let i = 0; i < m.n; i++) { const a = i / m.n * Math.PI * 2 + Math.PI / 4; poe(m.x + Math.sin(a) * .93, m.z + Math.cos(a) * .93, a + Math.PI, 'cadeira', k); } });
for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) poe(MESAO.x + i * 1.2, MESAO.z + s * .74, s > 0 ? Math.PI : 0, 'cadeira', 4);
for (let i = 0; i < 4; i++) poe(.15 + i * .95, -4.02, Math.PI, 'banco', 5, { y: .24, mesaY: 1.1, frente: .55, sai: [.15 + i * .95, -3.4] });
for (let i = -1; i <= 1; i++) poe(SOFA.x + i * .78, SOFA.z + .02, 0, 'sofa', 6, { y: .02, colo: 1, sai: [SOFA.x + i * .78, SOFA.z + .95] });
for (const p of POLTRONAS) poe(p.x, p.z, p.r, 'poltrona', 6, { y: .02, colo: 1, sai: [p.x + Math.sin(p.r) * .85, p.z + Math.cos(p.r) * .85] });

// Lugares com alguma coisa para fazer. "caixa" é a área clicável: x0,y0,z0,x1,y1,z1.
export const ZONAS = [
  { id: 'checkin', nome: 'Fazer check-in', x: -2.5, z: -3.95, alvo: [-2.45, 1.75, -4.9], caixa: [-3.2, 0, -5.3, -1.6, 1.75, -4.4] },
  { id: 'cardapio', nome: 'Pedir um café', x: -.95, z: -3.95, alvo: [-.9, 1.75, -4.9], caixa: [-1.6, 0, -7.5, 3.4, 3.4, -4.4] },
  { id: 'trilhas', nome: 'Abrir as trilhas de estudo', x: -6.3, z: -6.45, alvo: [-6.3, 2.5, -7.2], caixa: [-9.5, 0, -7.5, -5.1, 4.2, -7] },
  { id: 'mural', nome: 'Ler o mural', x: 4.7, z: -6.5, alvo: [4.7, 2.85, -7.3], caixa: [3.7, .9, -7.5, 5.7, 2.8, -7.2] },
  { id: 'ranking', nome: 'Ver o placar da semana', x: 6.9, z: -5.5, alvo: [6.9, 2.35, -6.2], caixa: [6, .4, -6.5, 7.9, 2.3, -6.1] },
  { id: 'vitrola', nome: 'Escolher a música', x: -8.3, z: .65, alvo: [-9.1, 1.9, .65], caixa: [-9.5, 0, 0, -8.8, 1.8, 1.3] },
  { id: 'loja', nome: 'Entrar na lojinha', x: -8.15, z: 6.25, alvo: [-9.1, 2.5, 6.25], caixa: [-9.5, 0, 5.2, -8.7, 2.3, 7.3] },
  { id: 'roda', nome: 'Começar a Roda de Perguntas', x: RODA.x, z: RODA.z, alvo: [RODA.x, 1, RODA.z], caixa: null, raio: 2 },
];

export const OBSTACULOS = [
  { x0: BALCAO.x0, x1: BALCAO.x1, z0: SALA.z0, z1: BALCAO.z1 }, { x0: SALA.x0, x1: -5.05, z0: SALA.z0, z1: -7.05 }, { x0: SALA.x0, x1: -9.05, z0: SALA.z0, z1: -4.2 },
  { x0: ESCADA.x0 - .05, x1: SALA.x1, z0: SALA.z0, z1: ESCADA.z1 }, { x0: SALA.x0, x1: SALA.x0 + LAREIRA.d + .1, z0: LAREIRA.z - LAREIRA.w / 2, z1: LAREIRA.z + LAREIRA.w / 2 },
  { x0: MESAO.x - MESAO.w / 2, x1: MESAO.x + MESAO.w / 2, z0: MESAO.z - MESAO.d / 2, z1: MESAO.z + MESAO.d / 2 }, { x0: SOFA.x - SOFA.w / 2, x1: SOFA.x + SOFA.w / 2, z0: SOFA.z - .46, z1: SOFA.z + .42 },
  { x0: SALA.x0, x1: -8.9, z0: .02, z1: 1.28 }, { x0: SALA.x0, x1: -9.05, z0: JANELA.z0 - .1, z1: JANELA.z1 + .1 }, { x0: SALA.x0, x1: -8.8, z0: 5.2, z1: 7.3 },
  { x: -6.3, z: -1.75, raio: .62 }, { x: -8.75, z: -4.75, raio: .24 }, { x: -4.6, z: -7.2, raio: .4 }, { x: 9, z: -5.55, raio: .32 }, { x: -8.95, z: -3.45, raio: .3 }, { x: 9, z: 7, raio: .32 }, { x: -2, z: 7.05, raio: .32 }, { x: 2.75, z: 6.95, raio: .42 },
  ...POLTRONAS.map(p => ({ x: p.x, z: p.z, raio: .42 })), ...MESAS.map(m => ({ x: m.x, z: m.z, raio: m.raio })), ...ASSENTOS.filter(a => a.tipo === 'cadeira' || a.tipo === 'banco').map(a => ({ x: a.x, z: a.z, raio: .19 })),
];
