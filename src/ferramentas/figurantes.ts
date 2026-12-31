// Enche a cafeteria para testar: node pronto/ferramentas/figurantes.js [quantos] [porta] [segundos]
import { cliente } from './cliente.js';
import { ASSENTOS, RODA, TAPETES } from '../jogo/planta.js';
import { sorteiaAvatar } from '../jogo/regras.js';
const [n = 8, porta = 51980, seg = 300] = process.argv.slice(2).map(Number),
  ace = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)]!;
const NOMES = [
    'Bia',
    'Marcos',
    'Helena',
    'Rafa',
    'Dani',
    'Kenzo',
    'Joana',
    'Valter',
    'Kika',
    'Thiago',
    'Laís',
    'Gabriel',
    'Suzi',
    'Dan',
  ],
  FALAS = [
    'bom dia, gente!',
    'hoje é dia de SQL',
    'alguém topa uma Roda?',
    'finalmente entendi embeddings',
    'esse café tá bom demais',
  ];
for (let i = 0; i < n; i++) {
  const c = await cliente(porta);
  c.manda('oi', { nome: (NOMES[i % NOMES.length] ?? 'Dev') + (i > 13 ? i : ''), av: sorteiaAvatar() });
  await c.espera('bemvindo');
  setTimeout(() => c.manda('checkin', { tema: ace(['prog', 'ia', 'livre']), meta: 25 }), 500);
  if (i % 4 === 3) {
    c.manda('escada');
    let x = RODA.x,
      z = RODA.z,
      alvo = ace(TAPETES);
    setInterval(() => {
      const dx = alvo.x - x,
        dz = alvo.z - z,
        d = Math.hypot(dx, dz);
      if (d < 0.2) {
        if (Math.random() < 0.03) alvo = ace(TAPETES);
        return c.manda('p', { x, z, r: 0, a: 0 });
      }
      x += (dx / d) * 0.26;
      z += (dz / d) * 0.26;
      c.manda('p', { x, z, r: Math.atan2(dx, dz), a: 1 });
    }, 100);
  } else {
    const s = (i * 7 + 1) % ASSENTOS.length;
    if (ASSENTOS[s]?.an) c.manda('escada');
    setTimeout(() => c.manda('sentar', { s }), 300);
    setTimeout(() => c.manda('foco', { min: 25, tema: ace(['prog', 'ia']) }), 1200);
    setTimeout(() => c.manda('pedir', { i: ace(['espresso', 'coado']) }), 1500 + i * 500);
  }
  setInterval(
    () => {
      if (Math.random() < 0.3) c.manda('chat', { m: ace(FALAS) });
    },
    9000 + i * 900,
  );
  setInterval(() => {
    if (Math.random() < 0.2) c.manda('emote', { e: ace(['acenar', 'rir', 'palmas', 'dancar']) });
  }, 7000);
}
console.log(`${n} figurantes na cafeteria por ${seg} s`);
setTimeout(() => process.exit(), seg * 1000);
