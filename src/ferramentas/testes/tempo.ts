// O que depende do relógio: embalo, pausa, pé de café, baú e a escada.
import path from 'node:path';
import assert from 'node:assert/strict';
import { cliente } from '../cliente.js';
import { ASSENTOS, TRAJETO } from '../../jogo/planta.js';
import { embalo, embaloEntre, pe } from '../../jogo/regras.js';
import { porta, abre, acaba, dorme, testa, entra, perfil, pasta, fim } from './comum.js';

const srv = await abre();
const a = await entra('Ana');
await testa('embalo cresce, aguenta uma pausa curta e some numa longa', async () => {
  assert.deepEqual([0, 5, 12, 25, 90].map(embalo), [0, 10, 20, 35, 50]);
  assert.equal(embaloEntre(0, 10), 5);
  assert.equal(embaloEntre(40, 60), 50);
  const c = await entra('Embalada');
  c.manda('sentar', { s: 6 });
  c.manda('foco', { min: 25, tema: 'ia' });
  const f = await c.espera('fimfoco', () => true, 6000);
  assert.equal(f.embalo, 25);
  c.manda('foco', { min: 15, tema: 'ia' });
  const g = await c.espera('fimfoco', m => m.meta === 15, 5000);
  assert.ok(g.embalo >= 40, 'embalo ' + g.embalo);
  assert.ok(g.xp / g.min > f.xp / f.min);
  await dorme(1400);
  c.manda('foco', { min: 15, tema: 'ia' });
  assert.equal((await c.espera('fimfoco', m => m.meta === 15 && m.embalo === 15, 5000)).embalo, 15);
  c.fecha();
});
await testa('pausa segura o relógio, volta de onde parou e fecha a sessão se a pessoa some', async () => {
  const c = await entra('Pausada');
  c.manda('sentar', { s: 6 });
  c.manda('pausa');
  c.manda('continua');
  const t = Date.now();
  c.manda('foco', { min: 15, tema: 'ia' });
  await dorme(500);
  c.manda('pausa');
  const p = await a.espera('foco', m => m.id === c.eu.id && m.foco?.pausa);
  await dorme(700);
  assert.ok(!c.recebidas.some(m => m.t === 'fimfoco'));
  c.manda('continua');
  const v = await a.espera('foco', m => m.id === c.eu.id && m.foco && !m.foco.pausa && m.foco.ini > (p.foco?.ini ?? 0));
  assert.ok(v.foco && Math.abs(v.foco.fim - v.foco.ini - 1500) < 2);
  const f = await c.espera('fimfoco', () => true, 4000);
  assert.ok(f.cheio);
  assert.equal(f.min, 15);
  assert.ok(Date.now() - t >= 2150, 'a pausa não pode contar como estudo');
  c.manda('foco', { min: 50, tema: 'ia' });
  await dorme(300);
  c.manda('pausa');
  const g = await c.espera('fimfoco', m => m.meta === 50, 3000);
  assert.ok(!g.cheio && g.min > 1 && g.min < 8, 'min ' + g.min);
  c.fecha();
});
await testa('pé de café cresce com o estudo e só dá colheita maduro', async () => {
  assert.deepEqual(
    [0, 5, 25, 50, 80, 119, 120, 500].map(min => pe({ pe: { min, n: 0 } }).i),
    [0, 1, 2, 3, 4, 4, 5, 5],
  );
  assert.equal(pe(null).nome, 'Semente');
  const outra = await porta(),
    s2 = await abre({ PORT: String(outra), DADOS: path.join(pasta, 'horta.json'), VELOCIDADE_TESTE: '6000' });
  try {
    const novo = await cliente(outra);
    novo.manda('oi', { nome: 'Horta' });
    const c = Object.assign(novo, { bv: await novo.espera('bemvindo') });
    assert.deepEqual(c.bv.perfil.pe, { min: 0, n: 0 });
    c.manda('colhe');
    c.manda('sentar', { s: 0 });
    c.manda('foco', { min: 90, tema: 'prog' });
    await c.espera('fimfoco', () => true, 4000);
    c.manda('colhe');
    await dorme(80);
    assert.ok(!c.recebidas.some(m => m.t === 'colheita'));
    c.manda('foco', { min: 50, tema: 'prog' });
    await c.espera('fimfoco', m => m.meta === 50, 4000);
    await dorme(60);
    const antes = perfil(c);
    c.manda('colhe');
    await c.espera('colheita', m => m.n === 1);
    await dorme(60);
    const d = perfil(c);
    assert.equal(Math.round(d.pe.min), 20);
    assert.equal(d.pe.n, 1);
    assert.ok(d.graos >= antes.graos + 60);
    assert.ok(d.conq.includes('colheita'));
    c.fecha();
  } finally {
    await acaba(s2);
  }
});
await testa('baú da semana abre quando os minutos chegam lá', async () => {
  const c = await entra('Baú');
  c.manda('sentar', { s: 8 });
  c.manda('foco', { min: 50, tema: 'ia' });
  await c.espera('fimfoco', () => true, 8000);
  assert.equal(perfil(c).baus, 0);
  c.manda('foco', { min: 15, tema: 'ia' });
  await c.espera('ganhou', m => /Baú/.test(m.por), 5000);
  await dorme(60);
  assert.equal(perfil(c).baus, 1);
  c.fecha();
});
await testa('escada troca de andar; lugar do outro andar é recusado', async () => {
  const c = await entra('Escada'),
    la = ASSENTOS.findIndex(s => s.an === 1);
  assert.equal(c.eu.an, 0);
  c.manda('sentar', { s: la });
  await c.espera('aviso', m => /outro andar/.test(m.m));
  c.manda('escada');
  const m = await a.espera('andar', m => m.id === c.eu.id);
  assert.equal(m.an, 1);
  assert.deepEqual([m.x, m.z], TRAJETO[0].chega[0]);
  c.manda('sentar', { s: la });
  await a.espera('sentou', m => m.id === c.eu.id && m.s === la);
  c.manda('escada');
  await dorme(80);
  assert.equal(a.todas('andar').filter(m => m.id === c.eu.id).length, 1, 'não sobe sentado');
  assert.ok(perfil(c).conq.includes('degrau'));
  c.fecha();
});
await fim(srv);
