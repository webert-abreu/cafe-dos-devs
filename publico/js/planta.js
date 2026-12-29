// A planta da cafeteria. O servidor e a tela usam este mesmo arquivo.
// x cresce para a direita, z cresce para a frente. "r" é para onde a pessoa olha: 0 = para a frente (+z).
export const SALA = { x0: -11, x1: 11, z0: -8.5, z1: 8.5 };
export const ENTRADA = { x: 1.2, z: 7.5, r: Math.PI };

export const MESAS = [
  { x: 1.6, z: -2.2, raio: .82, n: 4 }, { x: 6.4, z: -3.1, raio: .82, n: 4 },
  { x: 2.6, z: 2.3, raio: .82, n: 4 }, { x: 8, z: 1.4, raio: .82, n: 4 },
];
export const MESAO = { x: 6.6, z: 5.9, w: 4.2, d: 1.15 };
export const BALCAO = { x0: -3.4, x1: 3.8, z0: -6.4, z1: -5.55 };
export const SOFA = { x: -9.95, z: -.6, w: 3.4 };
export const POLTRONAS = [{ x: -6.7, z: -1.75, r: -Math.PI / 2 - .35 }, { x: -6.7, z: .55, r: -Math.PI / 2 + .35 }];

// A Roda de Perguntas: quatro tapetes no chão. Você responde andando até um deles.
export const RODA = { x: -5.1, z: 4.9, lado: 2.5 };
export const TAPETES = ['A', 'B', 'C', 'D'].map((letra, i) => ({ letra, cor: ['#e8503a', '#2f9fe0', '#f5b81f', '#8a5be0'][i], x: RODA.x + (i % 2 ? .5 : -.5) * RODA.lado, z: RODA.z + (i > 1 ? .5 : -.5) * RODA.lado }));
export const tapeteEm = (x, z) => TAPETES.findIndex(t => Math.abs(x - t.x) < RODA.lado / 2 && Math.abs(z - t.z) < RODA.lado / 2);

export const ASSENTOS = [];
const poe = (x, z, r, tipo, mesa, y, sai) => ASSENTOS.push({ x, z, r, tipo, mesa, y, sai: sai ?? [x - Math.sin(r) * .62, z - Math.cos(r) * .62] });
MESAS.forEach((m, k) => { for (let i = 0; i < m.n; i++) { const a = i / m.n * Math.PI * 2 + Math.PI / 4; poe(m.x + Math.sin(a) * 1.22, m.z + Math.cos(a) * 1.22, a + Math.PI, 'cadeira', k, .46); } });
for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) poe(MESAO.x + i * 1.35, MESAO.z + s * .98, s > 0 ? Math.PI : 0, 'cadeira', 4, .46);
for (let i = 0; i < 4; i++) poe(.35 + i * 1.02, -4.98, Math.PI, 'banco', 5, .74);
for (let i = -1; i <= 1; i++) poe(SOFA.x + .1, SOFA.z + i * 1.02, Math.PI / 2, 'sofa', 6, .44, [SOFA.x + .95, SOFA.z + i * 1.02]);
for (const p of POLTRONAS) poe(p.x, p.z, p.r, 'sofa', 6, .44, [p.x + Math.sin(p.r) * .95, p.z + Math.cos(p.r) * .95]);

// Lugares com alguma coisa para fazer. "caixa" é a área clicável: x0,y0,z0,x1,y1,z1.
export const ZONAS = [
  { id: 'checkin', nome: 'Fazer check-in', x: -2.4, z: -4.85, alvo: [-2.4, 1.75, -5.9], caixa: [-3.4, 0, -6.5, -1.3, 2, -5.4] },
  { id: 'cardapio', nome: 'Pedir um café', x: -.55, z: -4.85, alvo: [-.4, 1.75, -5.9], caixa: [-1.3, 0, -8.5, 3.8, 3.4, -5.4] },
  { id: 'trilhas', nome: 'Abrir as trilhas de estudo', x: -7.9, z: -6.9, alvo: [-7.9, 2.9, -8], caixa: [-10.7, 0, -8.5, -5.1, 2.8, -7.6] },
  { id: 'mural', nome: 'Ler o mural', x: 6.3, z: -7.3, alvo: [6.3, 2.95, -8.3], caixa: [4.9, .7, -8.6, 7.7, 2.8, -8.2] },
  { id: 'ranking', nome: 'Ver o placar da semana', x: 9.4, z: -7.3, alvo: [9.4, 2.95, -8.3], caixa: [8.2, .7, -8.6, 10.6, 2.8, -8.2] },
  { id: 'vitrola', nome: 'Escolher a música', x: -9.3, z: -4.4, alvo: [-10.3, 1.9, -4.4], caixa: [-11, 0, -5.1, -9.8, 1.6, -3.7] },
  { id: 'loja', nome: 'Entrar na lojinha', x: -8.7, z: 2.95, alvo: [-10, 2.7, 3], caixa: [-11, 0, 1.9, -9.3, 2.5, 4.1] },
  { id: 'roda', nome: 'Começar a Roda de Perguntas', x: RODA.x, z: RODA.z, alvo: [RODA.x, 1.3, RODA.z], caixa: null, raio: 2.4 },
];

export const OBSTACULOS = [
  { x0: BALCAO.x0, x1: BALCAO.x1, z0: SALA.z0, z1: BALCAO.z1 },
  { x0: -10.7, x1: -5.1, z0: SALA.z0, z1: -7.75 },
  { x0: MESAO.x - MESAO.w / 2, x1: MESAO.x + MESAO.w / 2, z0: MESAO.z - MESAO.d / 2, z1: MESAO.z + MESAO.d / 2 },
  { x0: -11, x1: SOFA.x + .45, z0: SOFA.z - SOFA.w / 2, z1: SOFA.z + SOFA.w / 2 },
  { x0: -11, x1: -9.8, z0: -5, z1: -3.8 }, { x0: -11, x1: -9.35, z0: 2, z1: 4 },
  { x: -8.25, z: -.6, raio: .5 }, ...POLTRONAS.map(p => ({ x: p.x, z: p.z, raio: .42 })),
  ...MESAS.map(m => ({ x: m.x, z: m.z, raio: m.raio })), ...ASSENTOS.filter(a => a.tipo === 'cadeira' || a.tipo === 'banco').map(a => ({ x: a.x, z: a.z, raio: .2 })),
  { x: 10.3, z: -4.9, raio: .42 }, { x: -10.3, z: 7.8, raio: .45 }, { x: 10.3, z: 7.9, raio: .45 }, { x: -4.5, z: -7.9, raio: .4 },
];
