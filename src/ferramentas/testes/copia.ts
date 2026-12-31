// O progresso que viaja com a pessoa quando o servidor perde os arquivos.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { abre, acaba, dorme, testa, entra, perfil, ARQ, fim } from './comum.js';

let srv = await abre();
await testa('cópia assinada devolve o progresso quando o servidor perde os arquivos; adulterada não vale', async () => {
  const c = await entra('Viajante');
  c.manda('checkin', { tema: 'ia', meta: 25 });
  await c.espera('ganhou', m => /Check-in/.test(m.por));
  c.manda('sentar', { s: 10 });
  c.manda('foco', { min: 15, tema: 'ia' });
  await c.espera('fimfoco', () => true, 5000);
  await dorme(200);
  const copia = c.ultima('copia').c,
    xp = perfil(c).xp;
  assert.ok(!copia.includes(c.chave));
  c.fecha();
  await dorme(2300);
  await acaba(srv);
  fs.rmSync(ARQ);
  srv = await abre();
  const falsa = await entra('Viajante', { chave: c.chave, copia: copia.replace(/"xp":\d+/, '"xp":99999') });
  assert.equal(falsa.bv.perfil.xp, 0);
  falsa.fecha();
  const outra = await entra('Outra', { copia });
  assert.equal(outra.bv.perfil.xp, 0);
  outra.fecha();
  await dorme(2300);
  await acaba(srv);
  fs.rmSync(ARQ);
  srv = await abre();
  const v = await entra('Viajante', { chave: c.chave, copia });
  assert.equal(v.bv.perfil.xp, xp);
  assert.equal(v.bv.perfil.seq, 1);
  v.manda('chat', { m: 'oi' });
  await dorme(200);
  const depois = perfil(v).xp;
  v.fecha();
  await dorme(100);
  const w = await entra('Viajante', { chave: c.chave, copia });
  assert.ok(w.bv.perfil.xp >= depois, 'cópia velha não passa por cima');
  w.fecha();
});
await fim(srv);
