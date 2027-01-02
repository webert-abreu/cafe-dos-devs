// As contas do jogo, sem servidor.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { ASSENTOS, ENTRADA, TAPETES, TRAJETO, ZONAS } from '../../jogo/planta.js';
import { livre, rota } from '../../jogo/caminho.js';
import { LICOES, PERGUNTAS } from '../../jogo/licoes.js';
import { DESAFIOS } from '../../jogo/desafios.js';
import { ALBUM } from '../../jogo/album.js';
import { CONQUISTAS, missoesDe, nivel, sorteiaPremio } from '../../jogo/regras.js';
import { segundaDe } from '../../jogo/casa.js';
import { criaRotas, type Veiculo } from '../../jogo/rotas.js';
import {
  ANUNCIOS,
  ARTES,
  CONVITE,
  LUGARES,
  confere,
  daPrevia,
  eDeDentro,
  endereco,
  paraPrevia,
  valendo,
  type Anuncio,
  type LugarDeAnuncio,
} from '../../jogo/letreiros.js';
import { CANTOS, FOTO, FOTOS } from '../../jogo/vitrine.js';
import { criaNumeros, type Cofre, type Numeros } from '../../jogo/numeros.js';
import type { Par } from '../../jogo/tipos.js';
import { parecido } from '../../jogo/texto.js';
import { testa, PUBLICO, fim } from './comum.js';

await testa('todo lugar é alcançável a pé', () => {
  const partida = (an: number): Par => (an ? TRAJETO[0].chega.at(-1)! : [ENTRADA.x, ENTRADA.z]);
  for (const s of ASSENTOS) {
    const r = rota(...partida(s.an), ...s.sai, s.an);
    const fim = r?.at(-1);
    assert.ok(fim && Math.hypot(fim[0] - s.sai[0], fim[1] - s.sai[1]) < 0.4, `assento ${s.x},${s.z}`);
  }
  for (const z of [...ZONAS, ...TAPETES.map(t => ({ ...t, id: 'tapete ' + t.letra }))]) {
    assert.ok(livre(z.x, z.z, undefined, z.an), z.id);
    assert.ok(rota(...partida(z.an), z.x, z.z, z.an), z.id);
  }
});
await testa('álbum e conquistas estão bem montados', () => {
  assert.equal(new Set(ALBUM.map(c => c.id)).size, 24);
  assert.equal(CONQUISTAS.find(c => c.id === 'album')?.n, ALBUM.length);
  assert.equal(CONQUISTAS.find(c => c.id === 'todas')?.n, Object.keys(LICOES).length);
  assert.equal(new Set(CONQUISTAS.map(c => c.id)).size, CONQUISTAS.length);
  const album: string[] = [];
  for (let i = 0; i < 400; i++) {
    const o = sorteiaPremio(album);
    if (o.carta && !o.repetida) {
      assert.ok(!album.includes(o.carta));
      album.push(o.carta);
    }
  }
  assert.equal(album.length, 24);
});
await testa('perguntas, desafios, níveis e missões estão bem montados', () => {
  for (const q of PERGUNTAS) {
    assert.equal(q.e.length, 3, q.p);
    assert.equal(new Set([q.c, ...q.e]).size, 4, q.p);
    assert.ok(q.x, q.p);
  }
  for (const d of DESAFIOS) {
    const f = new Function(...d.args.split(', '), d.solucao) as (...x: unknown[]) => unknown;
    for (const [x, r] of d.testes) assert.deepEqual(f(...structuredClone(x)), r, d.id);
  }
  let n = 0;
  for (let x = 0; x < 9000; x += 7) {
    const k = nivel(x);
    assert.ok(k.n >= n && x >= k.de && x < k.ate);
    n = k.n;
  }
  for (let i = 1; i < 29; i++) assert.equal(missoesDe(`2026-02-${String(i).padStart(2, '0')}`).length, 3);
  assert.equal(segundaDe('2026-12-27'), '2026-12-21');
  assert.equal(segundaDe('2026-12-28'), '2026-12-28');
});
await testa('os anúncios publicados estão bem montados, e os vencidos somem', () => {
  assert.equal(new Set(ANUNCIOS.map(a => a.id)).size, ANUNCIOS.length);
  for (const a of ANUNCIOS) {
    assert.deepEqual(confere(a), [], a.id);
    if (a.logo) assert.ok(fs.existsSync(path.join(PUBLICO, a.logo)), a.logo);
  }
  const a: Anuncio = {
    id: 'nuvem',
    marca: 'Nuvem',
    frase: 'Oi',
    cor: '#0a84ff',
    url: 'https://nuvem.teste/x?a=1',
    lugares: ['principal'],
    de: '2027-01-10',
    ate: '2027-02-10',
  };
  assert.deepEqual(confere(a), []);
  for (const [k, v] of [
    ['id', 'casa'],
    ['id', 'A b'],
    ['url', 'http://nuvem.teste'],
    ['url', 'javascript:alert(1)'],
    ['cor', 'red'],
    ['lugares', ['constructor']],
    ['ate', '2026-01-01'],
    ['marca', 'x'.repeat(25)],
  ] as [string, unknown][])
    assert.notDeepEqual(confere({ ...a, [k]: v }), [], k);
  assert.deepEqual(
    ['2027-01-09', '2027-01-10', '2027-02-10', '2027-02-11'].map(d => valendo('principal', d, [a]).length),
    [0, 1, 1, 0],
  );
  assert.equal(valendo('pausa', '2027-01-15', [a]).length, 0);
  assert.equal(
    endereco(a, 'principal'),
    'https://nuvem.teste/x?a=1&utm_source=cafe-dos-devs&utm_medium=principal&utm_campaign=nuvem',
  );
  assert.equal(endereco({ ...a, afiliado: true }, 'principal'), a.url);
});
await testa('as peças de dentro do café têm arte, foto e lugar na lista', () => {
  const bom: Anuncio = {
    id: 'nuvem',
    marca: 'Nuvem',
    frase: 'Oi',
    cor: '#0a84ff',
    url: 'https://nuvem.teste/',
    lugares: [],
  };
  for (const { src } of Object.values(FOTOS)) assert.ok(fs.existsSync(path.join(PUBLICO, src)), src);
  for (const [lugar, { w, h }] of Object.entries(ARTES)) {
    assert.ok(Object.hasOwn(LUGARES, lugar) && eDeDentro(lugar), lugar);
    const q = CANTOS.find(c => c.lugar === lugar);
    assert.ok(q && w > 0 && h > 0, lugar);
    for (const [x, y] of q.cantos) assert.ok(x > 0 && x < FOTO[0] && y > 0 && y < FOTO[1], lugar);
    assert.deepEqual(confere({ ...bom, lugares: [lugar as LugarDeAnuncio] }), []);
  }
  for (const l of ['principal', 'pausa', 'constructor']) assert.equal(eDeDentro(l), false);
});
await testa('a prévia de anúncio cabe no link e não aceita nada estranho', () => {
  const p = daPrevia(paraPrevia({ marca: 'Café & Código', frase: 'Ação já ✓', cor: '#0a84ff', site: 'cafe.com.br' }));
  assert.ok(p);
  assert.deepEqual(
    [p.marca, p.frase, p.cor, p.site, p.url],
    ['Café & Código', 'Ação já ✓', '#0a84ff', 'cafe.com.br', undefined],
  );
  const q = daPrevia(
    paraPrevia({ marca: 'x'.repeat(90), frase: 'a\u202Eb', cor: 'url(x)', site: 'javascript:alert(1)' }),
  );
  assert.ok(q);
  assert.equal(q.marca.length, 24);
  assert.equal(q.frase, 'ab');
  assert.match(q.cor, /^#[0-9a-f]{6}$/);
  assert.equal(q.site, '');
  for (const r of [null, '', '%%%', 'e30', 'bnVsbA', 'W10', 'x'.repeat(900)])
    assert.equal(daPrevia(r), null, String(r));
  assert.ok(CONVITE.convite);
});
await testa('o que versões antigas deixaram no navegador não quebra o jogo', () => {
  const passos = { dia: '', l: [] };
  for (const v of [{ sentar: 1 }, { dia: 1, l: [] }, { dia: '', l: {} }, [], 'x', 3, null])
    assert.equal(parecido(v, passos), false, JSON.stringify(v));
  assert.equal(parecido({ dia: '2026-12-31', l: [{ t: 'ler', ok: false }] }, passos), true);
  assert.equal(parecido('abc', ''), true);
  assert.equal(parecido({ a: 1 }, ''), false);
  assert.equal(parecido({ qualquer: 1 }, null), true);
});
await testa('a audiência soma dias e reinícios sem contar em dobro', () => {
  const cofre: Cofre = { fecha: t => t, abre: t => t };
  let dia = '2027-01-31';
  const A = criaNumeros({}, () => dia, cofre, 'a');
  A.chegou(undefined);
  A.chegou('2027-01-30');
  A.chegou('2027-01-31');
  A.estudou(30);
  A.anuncio('casa', false);
  const c1 = A.copia() ?? '';
  A.chegou('2026-12-01');
  A.anuncio('casa', true);
  const c2 = A.copia() ?? '';
  const B = criaNumeros({}, () => dia, cofre, 'b');
  B.chegou('');
  B.junta(c2);
  B.junta(c1);
  B.junta(c2);
  let r = B.resumo();
  assert.equal(r.dias.at(-1)?.[1], 4);
  assert.equal(r.dias.at(-1)?.[2], 30);
  assert.equal(r.mes, 3);
  assert.deepEqual(r.anuncios, [{ id: 'casa', v: 1, c: 1 }]);
  assert.equal(B.junta('lixo'), false);
  assert.equal(B.junta('x'.repeat(20000)), false);
  B.junta(
    JSON.stringify({
      __proto__x: {},
      '2027-01-31.z': { p: -5, n: 'NaN', m: 1e99, a: { constructor: [1, 1], 'Ruim!': [9, 9] } },
    }),
  );
  r = B.resumo();
  assert.equal(r.dias.at(-1)?.[1], 4);
  assert.ok(!r.anuncios.some(a => a.id === 'Ruim!'));
  const T: Numeros = {},
    C = criaNumeros(T, () => dia, cofre, 'c');
  for (let i = 0; i < 90; i++) {
    dia = new Date(Date.UTC(2027, 1, 1 + i)).toISOString().slice(0, 10);
    C.chegou('');
  }
  assert.ok(Object.keys(T).length <= 41);
  assert.equal(C.resumo().dias.filter(d => d[1]).length, 30);
});
await testa('os carros dão a volta sem bater, sem travar e respeitando o sinal', () => {
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
    tipos: [Veiculo, number, true?][] = [
      ['taxi', 4.75, true],
      ['taxi', 4.75, true],
      ['sedan', 4.75, true],
      ['suv', 4.7, true],
      ['taxi', 4.75],
      ['sedan', 4.75],
      ['suv', 4.7],
      ['hatch', 4.05],
      ['furgao', 6.2],
      ['onibus', 10.4],
    ],
    frota = tipos.map(([tipo, L, fixo]) => ({ tipo, L, fixo }));
  for (let k = 0; k < 4; k++) {
    const q = criaRotas(frota, r),
      parado = frota.map(() => 0);
    for (let i = 0; i < 30 * 240; i++) {
      q.anda(1 / 30);
      if (i < 90) continue;
      q.carros.forEach((a, j) => {
        const p = (parado[j] = a.c && a.v < 0.05 ? (parado[j] ?? 0) + 1 / 30 : 0);
        assert.ok(p < 45, a.tipo + ' travado');
      });
      if (i % 6) continue;
      for (let a = 0; a < frota.length; a++)
        for (let b = 0; b < a; b++) {
          const A = q.carros[a]!,
            B = q.carros[b]!;
          if (A.c && B.c)
            for (const u of A.bolas)
              for (const v of B.bolas)
                assert.ok(Math.hypot(u[0] - v[0], u[1] - v[1]) > 1.75, A.tipo + ' bateu em ' + B.tipo);
        }
    }
  }
});
await fim();
