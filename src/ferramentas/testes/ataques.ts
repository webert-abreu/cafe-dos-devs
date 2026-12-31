// O que gente mal-intencionada tentaria: arquivos de fora, mensagens tortas, inundação e páginas falsas.
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { cliente } from '../cliente.js';
import { SALA } from '../../jogo/planta.js';
import { FAIXAS } from '../../jogo/faixas.js';
import { PORTA, abre, pega, dorme, testa, type Convidado, entra, fim } from './comum.js';

const srv = await abre();
let a!: Convidado, b!: Convidado;
await testa('página e arquivos abrem', async () => {
  for (const p of ['/', '/js/main.js', '/estilo.css', '/saude']) assert.equal((await pega(p)).statusCode, 200, p);
  assert.equal((await pega('/nada.js')).statusCode, 404);
});
await testa('não entrega arquivos fora da pasta pública', async () => {
  for (const p of [
    '/../servidor.js',
    '/..%2fservidor.js',
    '/..%5cservidor.js',
    '/js/..%2f..%2fpackage.json',
    '/dados/cafe.json',
  ])
    assert.notEqual((await pega(p)).statusCode, 200, p);
});
await testa('recusa outra página tentando conectar', async () => {
  const c = await cliente(PORTA, { origem: 'http://outro.site' });
  assert.equal(c.status, '403');
});
await testa('músicas existem e aceitam pular para o meio', async () => {
  for (const f of FAIXAS) {
    const r = await pega('/musica/' + f.arq, { range: 'bytes=1000-1999' });
    assert.equal(r.statusCode, 206, f.arq);
    assert.equal(r.n, 1000);
    assert.ok(f.dur > 60 && f.autor && f.licenca && f.fonte, f.arq);
  }
});
await testa('login, nome repetido e nome curto', async () => {
  a = await entra('Ana');
  b = await entra('Ana', { av: { p: 999 } });
  assert.equal(b.eu.nome, 'Ana 2');
  assert.deepEqual(b.eu.av, { p: 0 });
  assert.equal(b.bv.gente[0]?.nome, 'Ana');
  const c = await cliente(PORTA);
  c.manda('oi', { nome: 'x' });
  await c.espera('erro');
  c.fecha();
});
await testa('andar aparece para os outros e posição maluca não quebra', async () => {
  a.manda('p', { x: 1, z: 2, r: 0.5, a: 1 });
  assert.deepEqual((await b.espera('ps')).l[0], [a.eu.id, 1, 2, 0.5, 1]);
  a.manda('p', { x: 'NaN', z: null, r: {} });
  a.manda('p', { x: 1e9, z: -1e9, r: 0 });
  await b.espera('ps', m => m.l.some(l => l[1] === SALA.x1 && l[2] === SALA.z0));
  a.cru('{{{');
  a.cru('null');
  a.cru('[]');
  a.manda('constructor');
  a.manda('__proto__');
  await dorme(50);
  assert.equal(a.fechou, false);
});
const PAGINAS = ['/', '/anuncie', '/perfil.html'];
await testa('cada página diz de onde aceita scripts, e os de dentro dela conferem', async () => {
  for (const p of [...PAGINAS, '/caixa.html']) {
    const r = await pega(p),
      regra = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(r.texto)?.[1] ?? '';
    assert.equal(r.headers['x-content-type-options'], 'nosniff', p);
    assert.match(String(r.headers['content-security-policy']), /frame-ancestors 'self'/, p);
    assert.match(regra, /default-src 'none'/, p);
    if (p === '/caixa.html') {
      assert.match(String(r.headers['content-security-policy']), /sandbox allow-scripts/);
      assert.ok(!/connect-src|'self'/.test(regra), 'a caixa não fala com ninguém');
      continue;
    }
    assert.ok(!/unsafe/.test(regra), p);
    assert.ok(!/<[^>]+\son\w+=/.test(r.texto), p);
    for (const [, atributos = '', dentro = ''] of r.texto.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
      if (/\bsrc=|application\/json/.test(atributos)) continue;
      assert.ok(regra.includes(`'sha256-${crypto.createHash('sha256').update(dentro).digest('base64')}'`), p);
    }
  }
});
await testa('mensagem montada para quebrar o servidor não derruba ninguém', async () => {
  const semTexto = { toString: 1, valueOf: 1 },
    fora = await cliente(PORTA);
  fora.manda('oi', { nome: semTexto, av: semTexto, chave: semTexto, copia: semTexto, passe: semTexto });
  fora.manda('oi', { nome: 'Torto', av: null, copia: 'x'.repeat(43) + '.{', numeros: '%%%' });
  await fora.espera('bemvindo');
  for (const id of ['constructor', '__proto__', 'toString', semTexto, null]) {
    fora.manda('licao', { id, r: [] });
    fora.manda('licao', { id: 'rag', r: id });
    fora.manda('desafio', { id });
    fora.manda('pedir', { i: id });
    fora.manda('compra', { i: id });
    fora.manda('usa', { i: id });
    fora.manda('sentar', { s: id });
    fora.manda('emote', { e: id });
    fora.manda('checkin', { tema: id, meta: id, obj: id });
    fora.manda('foco', { tema: id, min: id });
    fora.manda('avatar', { av: { p: id } });
    fora.manda('ver', { id });
    await dorme(80);
  }
  for (const m of [semTexto, null, [], 7]) {
    fora.manda('chat', { m });
    fora.manda('frase', { m });
    fora.manda('diario', { m });
  }
  await dorme(100);
  assert.equal(fora.fechou, false);
  assert.equal((await pega('/saude')).statusCode, 200);
  assert.equal(a.fechou, false);
  fora.fecha();
});
await testa('quem inunda a conexão é desligado, e o servidor continua rápido', async () => {
  const vazio = await cliente(PORTA),
    ping = await cliente(PORTA),
    grande = await cliente(PORTA),
    nada = vazio.quadro(0, '', false);
  vazio.escreve(vazio.quadro(1, '', false));
  for (let i = 0; i < 30; i++) vazio.escreve(Buffer.concat(Array<Buffer>(2000).fill(nada)));
  ping.escreve(Buffer.concat(Array<Buffer>(3000).fill(ping.quadro(9, 'x'.repeat(100)))));
  grande.escreve(grande.quadro(9, 'x'.repeat(5000)));
  const t = Date.now();
  assert.equal((await pega('/saude')).statusCode, 200);
  assert.ok(Date.now() - t < 1000, `demorou ${Date.now() - t} ms`);
  await dorme(200);
  for (const c of [vazio, ping, grande]) assert.equal(c.fechou, true);
  assert.equal(a.fechou, false);
});
await testa('conversa chega limpa e o excesso é segurado', async () => {
  a.manda('chat', { m: '  oi\u0000\u202E <b>gente</b>  ' });
  assert.equal((await b.espera('chat', m => !m.aviso)).m, 'oi <b>gente</b>');
  for (let i = 0; i < 12; i++) a.manda('chat', { m: 'spam' + i });
  await a.espera('aviso');
  assert.ok(b.todas('chat').filter(m => /spam/.test(m.m)).length <= 5);
});
await testa('outro endereço da lista pode usar o servidor', async () => {
  const c = await cliente(PORTA, { origem: 'https://pagina.teste' });
  c.manda('oi', { nome: 'De fora' });
  await c.espera('bemvindo');
  c.fecha();
  assert.equal(
    (await pega('/saude', { origin: 'https://pagina.teste' })).headers['access-control-allow-origin'],
    'https://pagina.teste',
  );
  assert.equal(
    (await pega('/saude', { origin: 'https://outro.site' })).headers['access-control-allow-origin'],
    undefined,
  );
});
await testa('primeira mensagem grande passa; depois de entrar, não', async () => {
  const c = await entra('Grande', { copia: 'x'.repeat(30000) });
  c.manda('chat', { m: 'y'.repeat(6000) });
  await dorme(150);
  assert.equal(c.fechou, true);
});
await testa('lotação máxima', async () => {
  a.fecha();
  b.fecha();
  await dorme(80);
  const l: Convidado[] = [];
  for (let i = 0; i < 6; i++) l.push(await entra('Extra' + i));
  const c = await cliente(PORTA);
  c.manda('oi', { nome: 'Tarde' });
  assert.match((await c.espera('erro')).m, /lotada/);
  l.forEach(x => x.fecha());
});
await fim(srv);
