// O que todos os grupos de teste usam. Cada grupo abre o próprio servidor, numa porta livre e com o relógio acelerado.
import { spawn, type ChildProcessByStdio } from 'node:child_process';
import type { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cliente, type Cliente, type De } from '../cliente.js';
import type { PerfilVisto, PessoaVista } from '../../jogo/tipos.js';

export type Programa = ChildProcessByStdio<null, Readable, null>;
export const SERVIDOR = fileURLToPath(new URL('../../servidor/servidor.js', import.meta.url)),
  PUBLICO = fileURLToPath(new URL('../../../publico/', import.meta.url));
export const porta = (): Promise<number> =>
  new Promise(r => {
    const s = net.createServer().listen(0, () => {
      const p = s.address();
      s.close(() => r(p && typeof p === 'object' ? p.port : 0));
    });
  });
export const PORTA = await porta(),
  pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'cafe-')),
  ARQ = path.join(pasta, 'cafe.json');
export const abre = async (extra: Record<string, string> = {}): Promise<Programa> => {
  const p = spawn(process.execPath, [SERVIDOR], {
    env: {
      ...process.env,
      PORT: String(PORTA),
      MAX_PESSOAS: '6',
      ORIGENS: 'https://pagina.teste',
      SEGREDO: 'segredo-so-para-o-teste',
      PROXY: '',
      REDE: '',
      LOGIN: '',
      GITHUB_ID: '',
      HOST: '127.0.0.1',
      DADOS: ARQ,
      VELOCIDADE_TESTE: '600',
      ...extra,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise(r => void p.stdout.once('data', r));
  return p;
};
export type Resposta = http.IncomingMessage & { n: number; texto: string };
export const pega = (p: string, h: http.OutgoingHttpHeaders = {}, onde = PORTA): Promise<Resposta> =>
  new Promise((r, x) => {
    http
      .get({ port: onde, path: p, headers: h }, a => {
        const l: Buffer[] = [];
        a.on('data', (d: Buffer) => l.push(d));
        a.on('end', () => {
          const b = Buffer.concat(l);
          r(Object.assign(a, { n: b.length, texto: b.toString() }));
        });
      })
      .on('error', x);
  });
export const acaba = (p: Programa): Promise<void> =>
  new Promise(r => {
    if (p.exitCode !== null || p.signalCode !== null) return r();
    p.once('exit', () => r());
    p.kill();
  });
export const dorme = (ms: number): Promise<void> => new Promise(r => void setTimeout(r, ms));
let certos = 0,
  erros = 0;
export const testa = async (nome: string, fn: () => void | Promise<void>): Promise<void> => {
  try {
    await fn();
    certos++;
    console.log('ok   ', nome);
  } catch (e) {
    erros++;
    console.log('FALHA', nome, '\n     ', e instanceof Error ? e.message : e);
  }
};
export interface Convidado extends Cliente {
  eu: PessoaVista;
  chave: string;
  bv: De<'bemvindo'>;
}
export const entra = async (nome: string, o: object = {}): Promise<Convidado> => {
  const c = await cliente(PORTA);
  c.manda('oi', { nome, ...o });
  const m = await c.espera('bemvindo');
  return Object.assign(c, { eu: m.eu, chave: m.chave ?? '', bv: m });
};
export const perfil = (c: Cliente & { bv: De<'bemvindo'> }): PerfilVisto => c.todas('perfil').at(-1)?.p ?? c.bv.perfil;

/** Desliga o que o grupo abriu, apaga os arquivos e conta como foi. */
export const fim = async (srv?: Programa): Promise<void> => {
  if (srv) await acaba(srv);
  fs.rmSync(pasta, { recursive: true, force: true });
  console.log(`#${certos} ${erros}`);
  process.exit(erros ? 1 : 0);
};
