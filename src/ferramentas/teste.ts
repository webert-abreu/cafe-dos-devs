// npm test: confere o jogo de ponta a ponta. Os grupos não dependem um do outro e rodam ao mesmo tempo.
//   node pronto/ferramentas/teste.js login     só um grupo
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const GRUPOS = ['ataques', 'estudo', 'tempo', 'copia', 'login', 'regras'],
  pedidos = process.argv.slice(2);
const roda = (nome: string): Promise<{ certos: number; erros: number }> =>
  new Promise(r => {
    const p = spawn(process.execPath, [fileURLToPath(new URL(`./testes/${nome}.js`, import.meta.url))], {
      stdio: ['ignore', 'pipe', 'inherit'],
    });
    let t = '';
    p.stdout.on('data', (d: Buffer) => (t += d.toString()));
    p.on('close', cod => {
      const [, certos, erros] = /^#(\d+) (\d+)$/m.exec(t) ?? [];
      console.log(`\n${nome}\n` + t.replace(/^#.*\n?/m, '').trimEnd());
      // um grupo que morreu no meio conta como problema, mesmo que nada tenha falhado antes
      if (certos === undefined) console.log(`FALHA o grupo parou no meio (código ${cod})`);
      r({ certos: Number(certos ?? 0), erros: Number(erros ?? 1) });
    });
  });
const l = await Promise.all(GRUPOS.filter(g => !pedidos.length || pedidos.includes(g)).map(roda)),
  soma = (k: 'certos' | 'erros'): number => l.reduce((s, x) => s + x[k], 0);
console.log(`\n${soma('certos')} certos, ${soma('erros')} com problema`);
process.exit(soma('erros') || !l.length ? 1 : 0);
