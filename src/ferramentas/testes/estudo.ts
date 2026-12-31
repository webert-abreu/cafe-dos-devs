// Um dia de estudo do começo ao fim, com duas pessoas na sala.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { cliente } from '../cliente.js';
import { RODA, TAPETES } from '../../jogo/planta.js';
import { LICOES, PERGUNTAS } from '../../jogo/licoes.js';
import { desafioDe } from '../../jogo/desafios.js';
import { LOJA, numeroDoDia } from '../../jogo/regras.js';
import type { Dados } from '../../jogo/casa.js';
import { PORTA, abre, acaba, dorme, testa, entra, perfil, ARQ, fim } from './comum.js';

let srv = await abre();
let a = await entra('Ana'),
  b = await entra('Ana', { av: { p: 999 } });
await testa('check-in conta uma vez por dia', async () => {
  a.manda('checkin', { tema: 'ia', meta: 25, obj: 'RAG' });
  await a.espera('ganhou', m => /Check-in/.test(m.por));
  a.manda('checkin', { tema: 'prog', meta: 50 });
  await a.espera('perfil', m => m.p.checkin?.tema === 'prog');
  assert.equal(perfil(a).seq, 1);
  assert.equal(a.todas('ganhou').filter(m => /Check-in/.test(m.por)).length, 1);
});
await testa('duas pessoas não sentam no mesmo lugar', async () => {
  a.manda('sentar', { s: 0 });
  await b.espera('sentou', m => m.id === a.eu.id);
  b.manda('sentar', { s: 0 });
  await b.espera('aviso', m => /ocupado/.test(m.m));
  b.manda('sentar', { s: 1 });
  await a.espera('sentou', m => m.id === b.eu.id && m.s === 1);
});
await testa('estudar rende xp, grãos e bônus de mesa; levantar encerra', async () => {
  a.manda('foco', { min: 25, tema: 'ia' });
  b.manda('foco', { min: 25, tema: 'prog' });
  const f = await a.espera('fimfoco', () => true, 6000);
  assert.equal(f.min, 25);
  assert.ok(f.cheio && f.junto, JSON.stringify(f));
  assert.ok(f.xp >= 62 && f.xp <= 80, 'xp ' + f.xp);
  await b.espera('fimfoco', () => true, 4000);
  b.manda('foco', { min: 50 });
  await dorme(120);
  b.manda('levantar');
  const g = await b.espera('fimfoco', m => m.meta === 50);
  assert.equal(g.cheio, false);
  assert.ok(g.min < 50);
});
await testa('estudar traz surpresas; abrir gasta uma e entrega o prêmio', async () => {
  const n = perfil(a).surp;
  assert.ok(n > 0, 'surpresas: ' + n);
  const album = perfil(a).album.length;
  a.manda('abre');
  const m = await a.espera('premio');
  assert.equal(m.resta, n - 1);
  await dorme(60);
  assert.equal(perfil(a).surp, n - 1);
  assert.equal(perfil(a).album.length, album + (m.carta && !m.repetida ? 1 : 0));
  const c = await entra('Sem nada');
  c.manda('abre');
  await dorme(80);
  assert.ok(!c.recebidas.some(m => m.t === 'premio'));
  c.fecha();
});
await testa('conquistas pagam uma vez só', async () => {
  assert.ok(perfil(a).conq.includes('gole'));
  assert.equal(a.todas('conquista').filter(m => m.id === 'gole').length, 1);
  assert.equal(new Set(perfil(a).conq).size, perfil(a).conq.length);
});
await testa('contar o que aprendeu vai para o mural, uma vez, e recebe palmas uma vez', async () => {
  a.manda('diario', { m: 'Entendi embeddings' });
  a.manda('diario', { m: 'de novo não' });
  const n = (await b.espera('mural')).mural.at(-1)!;
  assert.equal(n.m, 'Entendi embeddings');
  b.manda('aplaude', { id: n.id });
  b.manda('aplaude', { id: n.id });
  a.manda('aplaude', { id: n.id });
  await a.espera('mural', m => m.mural.at(-1)?.palmas === 1);
  await dorme(80);
  assert.equal(a.ultima('mural').mural.at(-1)?.palmas, 1);
  assert.equal(a.ultima('mural').mural.length, 1);
});
await testa('lição corrige no servidor e só paga o que melhorou', async () => {
  const l = LICOES.rag!,
    r = l.perguntas.map(q => q.c);
  b.manda('licao', { id: 'rag', r: [r[0], 'x', r[2]] });
  assert.deepEqual((await b.espera('licao')).certas, [true, false, true]);
  const x = perfil(b).xp;
  b.manda('licao', { id: 'rag', r });
  await b.espera('licao', m => m.n === 3);
  await dorme(40);
  const y = perfil(b).xp;
  assert.ok(y >= x + 12);
  b.manda('licao', { id: 'rag', r });
  await dorme(80);
  assert.equal(perfil(b).xp, y);
});
await testa('desafio do dia paga uma vez', async () => {
  const id = desafioDe(numeroDoDia(a.bv.perfil.dia)).id;
  a.manda('desafio', { id: 'nada' });
  a.manda('desafio', { id });
  a.manda('desafio', { id });
  await a.espera('ganhou', m => /Desafio/.test(m.por));
  await dorme(60);
  assert.equal(a.todas('ganhou').filter(m => /^Desafio/.test(m.por)).length, 1);
});
await testa('pedido cobra, demora um pouco e chega; bebida dá bônus', async () => {
  const g = perfil(a).graos;
  a.manda('pedir', { i: 'espresso' });
  a.manda('pedir', { i: 'veneno' });
  assert.equal((await a.espera('bonus')).bonus?.pct, 10);
  assert.equal((await b.espera('xic')).i, 'espresso');
  await dorme(50);
  assert.ok(perfil(a).graos >= g - 5);
});
await testa('lojinha não vende fiado nem duas vezes', async () => {
  const c = await entra('Pobre');
  c.manda('compra', { i: 'busto' });
  await c.espera('aviso', m => /Faltam/.test(m.m));
  c.fecha();
  const g = perfil(a).graos,
    it = LOJA.find(i => i.preco <= g);
  assert.ok(it, 'grãos: ' + g);
  a.manda('compra', { i: it.id });
  await b.espera('visual', m => m.usa[it.tipo] === it.id);
  a.manda('compra', { i: it.id });
  a.manda('usa', { i: it.id });
  await b.espera('visual', m => !m.usa[it.tipo]);
  assert.ok(perfil(a).graos <= g - it.preco + 20);
});
await testa('Roda de Perguntas: anda até a resposta, pontua e chega ao pódio', async () => {
  const certaDe = (p: string): string => PERGUNTAS.find(q => q.p === p)?.c ?? '',
    onde = (i: number): object => ({ x: TAPETES[i]?.x, z: TAPETES[i]?.z, r: 0, a: 0 });
  b.manda('roda', { tema: 'ia' });
  await dorme(60);
  assert.ok(!b.recebidas.some(m => m.t === 'roda' && m.r), 'Roda só na biblioteca');
  b.manda('levantar');
  b.manda('escada');
  b.manda('p', { x: RODA.x, z: RODA.z, r: 0, a: 0 });
  b.manda('roda', { tema: 'ia' });
  for (let i = 0; i < 5; i++) {
    const m = await b.espera('roda', m => m.r?.fase === 'pergunta' && m.r.i === i, 5000);
    const p = m.r?.p;
    assert.ok(p);
    b.manda('p', onde(p.o.indexOf(certaDe(p.p))));
  }
  const f = await a.espera('roda', m => m.r?.fase === 'podio', 5000);
  const primeiro = f.r?.pontos[0];
  assert.equal(primeiro?.id, b.eu.id);
  assert.ok(primeiro && primeiro.pts >= 100, JSON.stringify(f.r?.pontos));
  await a.espera('roda', m => m.r === null);
});
await testa('quem volta com a chave encontra tudo; duas janelas não duplicam', async () => {
  const antes = perfil(b),
    c = await entra('Ana 2', { chave: b.chave });
  await b.espera('erro');
  assert.equal(c.bv.perfil.xp, antes.xp);
  assert.equal(c.eu.nome, 'Ana 2');
  assert.equal(c.bv.gente.length, 1);
  b = c;
  const d = await cliente(PORTA);
  d.manda('oi', { nome: 'Zé', chave: 'chave-que-nao-existe-123', codigo: 1 });
  assert.ok((await d.espera('erro')).codigo);
  d.fecha();
});
await testa('dados sobrevivem ao reinício e não guardam a chave', async () => {
  await dorme(2300);
  const cru = fs.readFileSync(ARQ, 'utf8');
  assert.ok(!cru.includes(a.chave) && !cru.includes(b.chave));
  const xp = perfil(a).xp;
  await acaba(srv);
  srv = await abre();
  a = await entra('Ana', { chave: a.chave });
  assert.equal(a.bv.perfil.xp, xp);
  assert.equal(a.bv.mural.length, 1);
});
await testa('apagar meus dados apaga mesmo', async () => {
  a.manda('apaga');
  await a.espera('apagado');
  await dorme(2300);
  const d = JSON.parse(fs.readFileSync(ARQ, 'utf8')) as Dados;
  assert.ok(!Object.values(d.pessoas).some(p => p.nome === 'Ana'));
  assert.equal(d.mural.length, 0);
});
await fim(srv);
