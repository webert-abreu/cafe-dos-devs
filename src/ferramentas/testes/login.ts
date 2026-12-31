// O login com o GitHub, com um GitHub de mentira.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { cliente, type Cliente, type De } from '../cliente.js';
import { githubFalso, type ContaFalsa } from '../github-falso.js';
import type { NomeDeRecado, Audiencia } from '../../jogo/tipos.js';
import { type Programa, SERVIDOR, porta, acaba, dorme, testa, pasta, fim } from './comum.js';

const P = await porta(),
  PG = await porta(),
  G = await githubFalso(PG),
  B = `http://localhost:${P}`,
  N = 'numero-da-aba-1';
const liga = async (env: Record<string, string> = {}): Promise<Programa> => {
  const p = spawn(process.execPath, [SERVIDOR], {
    env: {
      ...process.env,
      PORT: String(P),
      HOST: '127.0.0.1',
      REDE: '',
      PROXY: '',
      ORIGENS: 'https://pagina.teste',
      SEGREDO: 'segredo-so-para-o-teste',
      LOGIN: '1',
      GITHUB_ID: 'id-falso',
      GITHUB_SEGREDO: 'segredo-falso',
      GITHUB_SITE: `http://localhost:${PG}`,
      GITHUB_API: `http://localhost:${PG}`,
      DADOS: path.join(pasta, 'login.json'),
      ...env,
    },
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  await new Promise(r => void p.stdout.once('data', r));
  return p;
};
const busca = (url: string, cookie?: string): Promise<Response> =>
    fetch(url, { redirect: 'manual', headers: cookie ? { cookie } : {} }),
  ida = (volta = B + '/', n = N): Promise<Response> => busca(`${B}/entrar?${new URLSearchParams({ volta, n })}`),
  biscoito = (r: Response): string => r.headers.get('set-cookie')?.split(';')[0] ?? '',
  para = (r: Response): string => r.headers.get('location') ?? '';
const loga = async (pessoa: ContaFalsa, volta?: string): Promise<URL> => {
    G.pessoa = pessoa;
    const a = await ida(volta),
      b = await busca(para(a)),
      c = await busca(para(b), biscoito(a));
    return new URL(para(c));
  },
  passeDe = (u: URL): string => new URLSearchParams(u.hash.slice(1)).get('passe') ?? '';
const chegaAte = async <K extends NomeDeRecado>(o: object, espera: K): Promise<Cliente & { m: De<K> }> => {
  const c = await cliente(P);
  c.manda('oi', { nome: 'Nome inventado', ...o });
  return Object.assign(c, { m: await c.espera(espera) });
};
const chega = (o: object): Promise<Cliente & { m: De<'bemvindo'> }> => chegaAte(o, 'bemvindo');
let s = await liga(),
  passe = '';
await testa('com login, ninguém entra só com um nome', async () => {
  assert.equal(((await (await fetch(B + '/saude')).json()) as { login?: string }).login, 'github');
  for (const o of [{}, { passe: 'x.y' }, { passe: 7 }, { chave: 'gh101gh101gh101gh101' }]) {
    const c = await chegaAte(o, 'erro');
    assert.ok(c.m.login);
    c.fecha();
  }
});
await testa('login completo devolve o passe à página certa, e o nome vem do GitHub', async () => {
  const u = await loga({ id: 101, login: 'maria-dev' }, 'https://pagina.teste/cafe/?hora=20');
  assert.equal(u.origin + u.pathname + u.search, 'https://pagina.teste/cafe/?hora=20');
  assert.equal(new URLSearchParams(u.hash.slice(1)).get('n'), N);
  passe = passeDe(u);
  const c = await chega({ passe });
  assert.equal(c.m.eu.nome, 'maria-dev');
  assert.equal(c.m.chave, undefined);
  c.fecha();
});
await testa('login recusa página desconhecida, pedido trocado e passe adulterado', async () => {
  for (const v of ['https://outro.site/', 'javascript:alert(1)', 'https://pagina.teste.outro.site/', ''])
    assert.equal((await ida(v)).status, 400, v);
  assert.equal((await ida(B + '/', 'x')).status, 400);
  const a = await ida(),
    b = await busca(para(a));
  assert.equal((await busca(para(b))).status, 400, 'sem o cookie');
  const outro = await ida();
  assert.equal((await busca(para(b), biscoito(outro))).status, 400, 'cookie de outro pedido');
  const cancelou = await busca(
    `${B}/entrar/volta?error=access_denied&state=${new URL(para(a)).searchParams.get('state')}`,
    biscoito(a),
  );
  assert.match(para(cancelou), /#login=recusado/);
  const ruim = await busca(
    `${B}/entrar/volta?code=inventado&state=${new URL(para(a)).searchParams.get('state')}`,
    biscoito(a),
  );
  assert.match(para(ruim), /#login=falhou/);
  const [t, ass] = passe.split('.'),
    o = JSON.parse(Buffer.from(t ?? '', 'base64url').toString()) as object;
  const c = await chegaAte(
    { passe: Buffer.from(JSON.stringify({ ...o, id: 1 })).toString('base64url') + '.' + ass },
    'erro',
  );
  assert.ok(c.m.login);
  c.fecha();
  const d = await chegaAte({ passe: biscoito(a).split('=')[1] }, 'erro');
  assert.ok(d.m.login, 'o cookie do pedido não serve de passe');
  d.fecha();
});
await testa(
  'a mesma conta reencontra o progresso, outra conta não, e trocar de usuário no GitHub não perde nada',
  async () => {
    const c = await chega({ passe });
    c.manda('checkin', { tema: 'ia', meta: 25 });
    await c.espera('ganhou');
    await dorme(80);
    const copia = c.ultima('copia').c;
    c.fecha();
    await dorme(60);
    const novo = passeDe(await loga({ id: 101, login: 'maria-nova' })),
      d = await chega({ passe: novo });
    assert.equal(d.m.eu.nome, 'maria-nova');
    assert.equal(d.m.perfil.seq, 1);
    d.fecha();
    const e = await chega({ passe: passeDe(await loga({ id: 202, login: 'joao' })), copia });
    assert.equal(e.m.perfil.seq, 0);
    e.fecha();
  },
);
await testa('a cópia sai na hora do check-in e quando a pessoa pede para sair', async () => {
  const c = await chega({ passe: passeDe(await loga({ id: 303, login: 'apressada' })) }),
    l = () => c.todas('copia');
  await dorme(60);
  assert.equal(l().length, 1);
  c.manda('checkin', { tema: 'ia', meta: 25 });
  await dorme(120);
  assert.match(l().at(-1)?.c ?? '', /"seq":1/);
  const n = l().length;
  c.manda('copia');
  await dorme(80);
  assert.ok(l().length > n);
  c.fecha();
});
await testa('o crachá leva a foto da conta, e o link compartilhado só abre se saiu daqui', async () => {
  const c = await chega({ passe: passeDe(await loga({ id: 404, login: 'ana-dev' })) }),
    v = await chega({ passe: passeDe(await loga({ id: 505, login: 'visita' })) });
  assert.equal(c.m.eu.foto, 404);
  assert.equal(v.m.gente.find(g => g.nome === 'ana-dev')?.foto, 404);
  c.manda('frase', { m: '</script><b>oi</b> "aspas"' + 'x'.repeat(90) });
  c.manda('checkin', { tema: 'ia', meta: 25, obj: 'segredo meu' });
  await c.espera('ganhou');
  await dorme(60);
  v.manda('ver', { id: c.m.eu.id });
  const k = await v.espera('cracha');
  assert.equal(k.d.nome, 'ana-dev');
  assert.equal(k.d.seq, 1);
  assert.equal(k.d.cal.length, 28);
  assert.equal(k.d.frase.length, 60);
  assert.ok(!JSON.stringify(k).includes('segredo meu'));
  c.manda('compartilha');
  const { c: link } = await c.espera('link');
  assert.ok(link);
  const r = await fetch(`${B}/perfil/${link}`),
    t = await r.text();
  assert.equal(r.status, 200);
  assert.match(t, /og:title" content="ana-dev no Café dos Devs/);
  assert.match(t, /og:image" content="http[^"]+compartilha\.jpg/);
  assert.ok(!t.includes('</script><b>') && !t.includes('segredo meu'));
  const [d = '', a = ''] = link.split('.'),
    l = JSON.parse(Buffer.from(d, 'base64url').toString()) as unknown[];
  l[3] = 99999;
  for (const ruim of [
    Buffer.from(JSON.stringify(l)).toString('base64url') + '.' + a,
    d,
    d + '.',
    d + '.x',
    link + '.x',
    '',
    '%00',
  ]) {
    const q = await fetch(`${B}/perfil/${ruim}`);
    assert.equal(q.status, 404, ruim);
    assert.ok(!(await q.text()).includes('ana-dev'));
  }
  c.fecha();
  v.fecha();
});
await testa('só quem é dono vê a audiência, e ela sobrevive quando o servidor perde os arquivos', async () => {
  const reinicia = async () => {
      await acaba(s);
      fs.rmSync(path.join(pasta, 'login.json'), { force: true });
      s = await liga({ DONO: '606' });
    },
    ve = async (c: Cliente): Promise<Audiencia> => {
      c.recebidas.length = 0;
      c.manda('audiencia');
      return (await c.espera('audiencia')).r;
    };
  await reinicia();
  const dona = passeDe(await loga({ id: 606, login: 'dona-do-cafe' })),
    outra = passeDe(await loga({ id: 707, login: 'curiosa' })),
    a = await chega({ passe: dona }),
    b = await chega({ passe: outra });
  assert.equal(a.m.dono, true);
  assert.equal(b.m.dono, undefined);
  b.manda('anuncio', { id: 'casa' });
  b.manda('anuncio', { id: 'casa' });
  b.manda('anuncio', { id: 'casa', c: 1 });
  for (const id of ['constructor', '__proto__', 'inventado', 7, null]) b.manda('anuncio', { id });
  b.manda('audiencia');
  await dorme(150);
  assert.ok(!b.recebidas.some(m => m.t === 'audiencia'));
  const r = await ve(a);
  assert.deepEqual(r.anuncios, [{ id: 'casa', v: 1, c: 1 }]);
  assert.equal(r.mes, 2);
  assert.equal(r.dias.length, 30);
  assert.equal(r.dias.at(-1)?.[1], 2);
  assert.ok(!/curiosa|dona/.test(JSON.stringify(r)));
  b.manda('copia');
  await dorme(150);
  const m = b.todas('copia').findLast(m => m.n);
  assert.ok(m?.n && m.n.length < 4000);
  assert.ok(!Buffer.from(m.n, 'base64url').toString('latin1').includes('casa'), 'quem guarda a cópia não consegue ler');
  a.fecha();
  b.fecha();
  await dorme(60);
  await reinicia();
  const c = await chega({ passe: outra, copia: m.c, numeros: m.n.slice(0, -4) + 'AAAA' });
  c.fecha();
  await dorme(60);
  const d = await chega({ passe: dona, numeros: m.n }),
    t = await ve(d);
  assert.deepEqual(t.anuncios, [{ id: 'casa', v: 1, c: 1 }]);
  assert.ok(t.mes >= 2);
  d.fecha();
  await dorme(60);
  const e = await chega({ passe: dona, numeros: m.n });
  assert.deepEqual((await ve(e)).anuncios, t.anuncios, 'a mesma cópia não conta duas vezes');
  e.fecha();
});
await testa('quem insiste no login espera a vez', async () => {
  const r = await Promise.all(Array.from({ length: 90 }, () => ida()));
  assert.ok(r.some(x => x.status === 302) || r.every(x => x.status === 429));
  assert.ok(r.filter(x => x.status === 429).length >= 15);
});
await testa('o passe continua valendo depois que o servidor reinicia', async () => {
  await acaba(s);
  s = await liga();
  const c = await chega({ passe });
  assert.equal(c.m.eu.nome, 'maria-dev');
  c.fecha();
});
await testa('login ligado e sem as chaves do GitHub não deixa ninguém passar', async () => {
  await acaba(s);
  s = await liga({ GITHUB_ID: '', GITHUB_SEGREDO: '' });
  assert.equal((await ida()).status, 503);
  const c = await chegaAte({}, 'erro');
  assert.ok(c.m.login);
  c.fecha();
});
await acaba(s);
G.srv.close();
G.srv.closeAllConnections();
await fim();
