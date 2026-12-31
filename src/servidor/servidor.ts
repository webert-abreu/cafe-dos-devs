// Servidor do Café dos Devs: páginas, WebSocket e um arquivo de dados. Sem nenhuma dependência para rodar.
//   npm start            só neste computador: http://localhost:51980
//   REDE=1 npm start     abre para a sua rede local
//   PORT, HOST, DADOS, MAX_PESSOAS e FUSO também podem ser definidos
//   Para a internet: ORIGENS, SEGREDO, PROXY e o login com o GitHub (veja o README)
import http from 'node:http';
import type { Socket } from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { criaCasa, type Dados, type Lacre, type Ligacao } from '../jogo/casa.js';
import { daLista, resumo as resumoDe } from '../jogo/cracha.js';
import type { Cofre } from '../jogo/numeros.js';
import { objeto } from '../jogo/texto.js';
import type { Perfil } from '../jogo/tipos.js';
import { Fio } from './fio.js';
import { criaLogin } from './login.js';
import { cabecalhosDe, HTML } from './portas.js';

// este arquivo roda de pronto/servidor; o projeto fica duas pastas acima
const AQUI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'),
  RAIZ = path.join(AQUI, 'publico');
const PORTA = Number(process.env.PORT || 51980);
const HOST = process.env.HOST || (process.env.REDE ? '0.0.0.0' : '127.0.0.1');
const MAX = Number(process.env.MAX_PESSOAS || 40);
const ORIGENS = new Set(
  (process.env.ORIGENS || '')
    .split(',')
    .map(s => s.trim().replace(/\/$/, ''))
    .filter(Boolean),
); // outros sites que podem usar este servidor
const PROXY = !!process.env.PROXY,
  MAX_POR_IP = Math.max(4, Math.ceil(MAX / 2)); // atrás de um proxy dá para saber de onde a pessoa vem: ninguém ocupa a casa toda sozinho

// ---------- dados: um JSON gravado no máximo a cada 2 segundos ----------
const ARQ = path.resolve(process.env.DADOS || path.join(AQUI, 'dados', 'cafe.json'));
const mensagem = (e: unknown): string => (e instanceof Error ? e.message : String(e)),
  codigoDe = (e: unknown): unknown => (e instanceof Error && 'code' in e ? e.code : undefined);
let dados: Partial<Dados> = {};
try {
  const o: unknown = JSON.parse(fs.readFileSync(ARQ, 'utf8'));
  if (!objeto(o)) throw new Error('não é um arquivo de dados do café');
  dados = o as Partial<Dados>;
} catch (e) {
  if (codigoDe(e) !== 'ENOENT') {
    console.error(`Não consegui ler ${ARQ}: ${mensagem(e)}. Arrume ou mova o arquivo antes de abrir a cafeteria.`);
    process.exit(1);
  }
}
let espera: NodeJS.Timeout | undefined;
function salva(): void {
  clearTimeout(espera);
  espera = undefined;
  try {
    fs.mkdirSync(path.dirname(ARQ), { recursive: true });
    fs.writeFileSync(ARQ + '.novo', JSON.stringify(dados), { mode: 0o600 }); // só o dono do servidor lê
    fs.renameSync(ARQ + '.novo', ARQ);
  } catch (e) {
    console.error('Não consegui salvar:', mensagem(e));
  }
}
const gravar = (): void => {
  espera ??= setTimeout(salva, 2000);
};

// A chave fica só com a pessoa. No arquivo entra o hash dela.
const resumo = (c: string): string =>
  crypto
    .createHash('sha256')
    .update('cafe:' + c)
    .digest('base64url')
    .slice(0, 32);
const identifica = (chave: string): [string, string, boolean] => {
  const nova = !/^[\w-]{16,64}$/.test(chave),
    c = nova ? crypto.randomBytes(15).toString('base64url') : chave;
  return [resumo(c), c, nova];
};
// Em hospedagem que apaga os arquivos ao reiniciar, cada pessoa guarda uma cópia do próprio progresso.
// A assinatura garante que ela volta como saiu daqui.
const SEGREDO = process.env.SEGREDO || '',
  assina = (t: string): string => crypto.createHmac('sha256', SEGREDO).update(t).digest('base64url');
/** Compara assinaturas sem revelar, pelo tempo, quantas letras estavam certas. */
const confere = (a: string, b: string): boolean => {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
const lacre: (Lacre & { lido(c: string): unknown[] | null }) | null =
  SEGREDO.length < 16
    ? null
    : {
        fecha(pid, p) {
          p.v = Date.now();
          let t = JSON.stringify({ pid, p });
          if (Buffer.byteLength(t) > 40000)
            t = JSON.stringify({
              pid,
              p: {
                ...p,
                dias: Object.fromEntries(
                  Object.entries(p.dias)
                    .sort(([a], [b]) => (a < b ? -1 : 1))
                    .slice(-45),
                ),
              },
            });
          return assina(t) + '.' + t;
        },
        // crachá para compartilhar: vai inteiro no link, e só vale se saiu daqui
        cartao(lista) {
          const t = Buffer.from(JSON.stringify(lista)).toString('base64url');
          return `${t}.${assina('cartao:' + t).slice(0, 27)}`;
        },
        lido(c) {
          const [t, a, sobra] = c.split('.');
          if (!t || !a || sobra !== undefined || c.length > 2000) return null;
          if (!confere(a, assina('cartao:' + t).slice(0, 27))) return null;
          try {
            const l: unknown = JSON.parse(Buffer.from(t, 'base64url').toString());
            return Array.isArray(l) && l[0] === 1 ? l : null;
          } catch {
            return null;
          }
        },
        abre(pid, c) {
          if (c?.[43] !== '.') return null;
          const t = c.slice(44);
          if (!confere(c.slice(0, 43), assina(t))) return null;
          const o = JSON.parse(t) as { pid: string; p: Perfil }; // a assinatura prova que fomos nós que escrevemos
          return o.pid === pid ? o.p : null;
        },
      };
// A audiência do café também viaja com as pessoas, mas fechada: só este servidor consegue ler.
const chaveCofre = crypto
    .createHash('sha256')
    .update('audiencia:' + SEGREDO)
    .digest(),
  cofre: Cofre = {
    fecha(t) {
      if (!lacre) return null;
      const iv = crypto.randomBytes(12),
        c = crypto.createCipheriv('aes-256-gcm', chaveCofre, iv),
        d = Buffer.concat([c.update(zlib.deflateRawSync(t)), c.final()]);
      return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url');
    },
    abre(t) {
      if (!lacre) return null;
      const b = Buffer.from(t, 'base64url');
      if (b.length < 29) return null;
      const c = crypto.createDecipheriv('aes-256-gcm', chaveCofre, b.subarray(0, 12), { authTagLength: 16 });
      c.setAuthTag(b.subarray(12, 28));
      return zlib
        .inflateRawSync(Buffer.concat([c.update(b.subarray(28)), c.final()]), { maxOutputLength: 200000 })
        .toString();
    },
  };
// Com LOGIN ou GITHUB_ID, só entra quem tem conta no GitHub. Sem eles, a pessoa escolhe um nome e recebe um código.
const { LOGIN, GITHUB_ID = '', GITHUB_SEGREDO = '', GITHUB_SITE, GITHUB_API } = process.env;
if ((LOGIN || GITHUB_ID) && SEGREDO.length < 16) {
  console.error('O login com o GitHub precisa de SEGREDO, um texto só seu com 16 letras ou mais.');
  process.exit(1);
}
const login =
  LOGIN || GITHUB_ID
    ? criaLogin({
        id: GITHUB_ID,
        segredo: GITHUB_SEGREDO,
        segredoPasse: SEGREDO,
        origens: ORIGENS,
        https: PROXY,
        ...(GITHUB_SITE && { site: GITHUB_SITE }),
        ...(GITHUB_API && { api: GITHUB_API }),
      })
    : null;
if (login && !(GITHUB_ID && GITHUB_SEGREDO))
  console.error('Faltam GITHUB_ID e GITHUB_SEGREDO: ninguém consegue entrar ainda.');
const conta =
  login &&
  ((passe: string | undefined): [string, string] | null => {
    const p = login.confere(passe);
    return p && ['gh' + p.id, p.login];
  });
const casa = criaCasa({
  dados,
  gravar,
  identifica,
  login: conta,
  lacre,
  cofre,
  dono: 'gh' + (process.env.DONO || '206464519'), // o número da conta no GitHub, que nunca muda de pessoa
  max: MAX,
  fuso: process.env.FUSO || 'America/Sao_Paulo',
  velocidade: Number(process.env.VELOCIDADE_TESTE || 1),
});
for (const s of ['SIGINT', 'SIGTERM'])
  process.on(s, () => {
    casa.fecha();
    salva();
    for (const j of fios) j.fio.fecha(1012);
    setTimeout(() => process.exit(0), 700);
  });

// ---------- arquivos ----------
const TIPOS: Record<string, string> = {
  '.html': HTML,
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};
const limpo = (s: string): string => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
function paginaPerfil(req: http.IncomingMessage, res: http.ServerResponse, c: string): void {
  // a página já sai daqui com o resumo, para o link aparecer bonito nas redes
  fs.readFile(path.join(RAIZ, 'perfil.html'), 'utf8', (e, t) => {
    if (e) {
      res.writeHead(500).end();
      return;
    }
    const l = lacre?.lido(c),
      aqui = `${PROXY ? 'https' : 'http'}://${req.headers.host}`;
    t = t.replace('<base href="./">', '<base href="/">');
    if (l) {
      const d = daLista(l),
        nome = limpo(`${d.nome} no Café dos Devs`),
        nota = limpo(resumoDe(d)),
        og = (k: string, v: string): string => `<meta property="og:${k}" content="${v}">\n`;
      t = t
        .replace(/<title>.*?<\/title>/, () => `<title>${nome}</title>`)
        .replace(/(<meta name="description" content=")[^"]*/, (_, a: string) => a + nota)
        .replace(
          '<!--SOCIAL-->',
          () =>
            og('type', 'profile') +
            og('site_name', 'Café dos Devs') +
            og('title', nome) +
            og('description', nota) +
            og('image', limpo(`${aqui}/compartilha.jpg`)) +
            og('image:width', '1200') +
            og('image:height', '630') +
            '<meta name="twitter:card" content="summary_large_image">',
        )
        .replace('id="dados">null<', () => `id="dados">${JSON.stringify(l).replace(/</g, '\\u003c')}<`);
    }
    const b = Buffer.from(t);
    res
      .writeHead(l ? 200 : 404, {
        ...cabecalhosDe('/perfil.html', PROXY),
        'content-type': HTML,
        'cache-control': 'no-cache',
        'content-length': b.length,
      })
      .end(req.method === 'HEAD' ? undefined : b);
  });
}
/** De onde veio. Atrás do proxy, quem diz é ele; o endereço da conexão seria sempre o mesmo. */
const ipDe = (req: http.IncomingMessage): string => {
  const v = PROXY ? req.headers['cf-connecting-ip'] : req.socket.remoteAddress;
  return typeof v === 'string' ? v : '';
};
const comprimidos = new Map<string, Buffer>();
const servidor = http.createServer((req, res) => {
  let u: string;
  try {
    u = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (u === '/saude') {
    const o = req.headers.origin ?? '';
    res
      .writeHead(200, {
        'content-type': 'application/json',
        'cache-control': 'no-store',
        vary: 'origin',
        ...(ORIGENS.has(o) && { 'access-control-allow-origin': o }),
      })
      .end(JSON.stringify({ ok: true, pessoas: casa.gente.size, login: login ? 'github' : undefined }));
    return;
  }
  if (login?.atende(req, res, ipDe(req))) return;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end();
    return;
  }
  if (u.startsWith('/perfil/')) return paginaPerfil(req, res, u.slice(8));
  if (u === '/anuncie') u = '/anuncie.html';
  if (u.endsWith('/')) u += 'index.html';
  const arq = path.join(RAIZ, path.normalize(u));
  if (!arq.startsWith(RAIZ + path.sep) || u.includes('\0')) {
    res.writeHead(403).end();
    return;
  }
  fs.stat(arq, (erro, st) => {
    if (erro || !st.isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Não achei esse arquivo.');
      return;
    }
    const ext = path.extname(arq),
      etag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
    const cab: Record<string, string> = {
      ...cabecalhosDe(u, PROXY),
      'content-type': TIPOS[ext] || 'application/octet-stream',
      etag,
      'cache-control': u.startsWith('/musica/') ? 'public, max-age=604800' : 'no-cache',
    };
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, cab).end();
      return;
    }
    const gz = /\.(html|js|css|json|svg|txt)$/.test(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    if (gz) {
      const chave = arq + etag;
      const manda = (b: Buffer): void => {
        res.writeHead(200, { ...cab, 'content-encoding': 'gzip', vary: 'accept-encoding', 'content-length': b.length });
        res.end(req.method === 'HEAD' ? undefined : b);
      };
      const ja = comprimidos.get(chave);
      if (ja) return manda(ja);
      fs.readFile(arq, (e, d) => {
        if (e) return void res.writeHead(500).end();
        zlib.gzip(d, (e2, b) => {
          if (e2) return void res.writeHead(500).end();
          if (comprimidos.size > 80) comprimidos.clear();
          comprimidos.set(chave, b);
          manda(b);
        });
      });
      return;
    }
    cab['accept-ranges'] = 'bytes';
    const faixa = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); // o navegador pede a música em pedaços
    if (faixa && (faixa[1] || faixa[2])) {
      const ini = faixa[1] ? Number(faixa[1]) : Math.max(0, st.size - Number(faixa[2])),
        fim = faixa[1] && faixa[2] ? Math.min(Number(faixa[2]), st.size - 1) : st.size - 1;
      if (ini > fim) {
        res.writeHead(416, { 'content-range': `bytes */${st.size}` }).end();
        return;
      }
      res.writeHead(206, {
        ...cab,
        'content-range': `bytes ${ini}-${fim}/${st.size}`,
        'content-length': fim - ini + 1,
      });
      if (req.method === 'HEAD') return void res.end();
      const f = fs.createReadStream(arq, { start: ini, end: fim });
      f.on('error', () => res.destroy()).pipe(res);
      res.on('close', () => f.destroy());
      return;
    }
    res.writeHead(200, { ...cab, 'content-length': st.size });
    if (req.method === 'HEAD') return void res.end();
    const f = fs.createReadStream(arq);
    f.on('error', () => res.destroy()).pipe(res);
    res.on('close', () => f.destroy());
  });
});

// ---------- quem está conectado ----------
// quem demora demais para mandar o pedido perde a vez
servidor.headersTimeout = 15000;
servidor.requestTimeout = 30000;
interface Conectado extends Ligacao {
  ip: string;
  fio: Fio;
}
const fios = new Set<Conectado>();
servidor.on('upgrade', (req, sock, comeco) => {
  sock.on('error', () => sock.destroy()); // sem isto, uma conexão que cai aqui derrubaria o servidor
  const nega = (c: string): unknown => sock.end(`HTTP/1.1 ${c}\r\nConnection: close\r\n\r\n`),
    chave = req.headers['sec-websocket-key'];
  if (
    req.url !== '/ws' ||
    !chave ||
    req.headers['sec-websocket-version'] !== '13' ||
    (req.headers.upgrade || '').toLowerCase() !== 'websocket'
  )
    return nega('400 Bad Request');
  let origem = '';
  try {
    origem = new URL(req.headers.origin ?? '').host;
  } catch {}
  if (origem !== req.headers.host && !ORIGENS.has(req.headers.origin ?? '')) return nega('403 Forbidden'); // só a nossa própria página e as da lista
  const ip = PROXY ? ipDe(req) : '';
  if (ip && [...fios].filter(j => j.ip === ip).length >= MAX_POR_IP) return nega('429 Too Many Requests');
  if (fios.size >= MAX * 2) return nega('503 Service Unavailable');
  sock.write(
    'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' +
      crypto
        .createHash('sha1')
        .update(chave + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
        .digest('base64') +
      '\r\n\r\n',
  );
  if ('setNoDelay' in sock) (sock as Socket).setNoDelay(true);
  if (comeco.length) sock.unshift(comeco);
  const fio = new Fio(
    sock,
    t => {
      let m: unknown;
      try {
        m = JSON.parse(t);
      } catch {
        return;
      }
      try {
        casa.recebe(j, m);
      } catch (e) {
        // um erro nosso com a mensagem de uma pessoa não pode fechar a cafeteria para as outras
        console.error('Mensagem que deu errado:', e);
        fio.fecha(1011);
      }
      if (j.id) fio.max = 4096;
    },
    () => {
      fios.delete(j);
      casa.sai(j);
    },
  );
  const j: Conectado = { id: 0, ip, fio, manda: o => fio.manda(o), fecha: c => fio.fecha(c) };
  fios.add(j);
  setTimeout(() => {
    if (!j.id) j.fio.fecha(1008);
  }, 20000).unref();
});
setInterval(() => {
  for (const j of fios) j.fio.pergunta();
}, 25000).unref();

servidor.on('error', e => {
  console.error(
    codigoDe(e) === 'EADDRINUSE' ? `A porta ${PORTA} já está em uso. Tente: PORT=51981 npm start` : e.message,
  );
  process.exit(1);
});
servidor.listen(PORTA, HOST, () => {
  console.log(`Café aberto em http://localhost:${PORTA}`);
  if (HOST === '0.0.0.0')
    for (const r of Object.values(os.networkInterfaces()).flat())
      if (r?.family === 'IPv4' && !r.internal) console.log(`Na sua rede: http://${r.address}:${PORTA}`);
});
