// Servidor do Café dos Devs: páginas, WebSocket e um arquivo de dados. Sem nenhuma dependência.
//   node servidor.js              só neste computador: http://localhost:51980
//   REDE=1 node servidor.js       abre para a sua rede local
//   PORT, HOST, DADOS, MAX_PESSOAS e FUSO também podem ser definidos
//   Para a internet: ORIGENS, SEGREDO, PROXY e o login com o GitHub (veja o README)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { criaCasa } from './publico/js/casa.js';
import { criaLogin } from './login.js';
import { daLista, resumo as resumoDe } from './publico/js/cracha.js';

const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.join(AQUI, 'publico');
const PORTA = Number(process.env.PORT || 51980);
const HOST = process.env.HOST || (process.env.REDE ? '0.0.0.0' : '127.0.0.1');
const MAX = Number(process.env.MAX_PESSOAS || 40);
const ORIGENS = new Set((process.env.ORIGENS || '').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean)); // outros sites que podem usar este servidor
const PROXY = !!process.env.PROXY, MAX_POR_IP = Math.max(4, Math.ceil(MAX / 2)); // atrás de um proxy dá para saber de onde a pessoa vem: ninguém ocupa a casa toda sozinho

// ---------- dados: um JSON gravado no máximo a cada 2 segundos ----------
const ARQ = path.resolve(process.env.DADOS || path.join(AQUI, 'dados', 'cafe.json'));
let dados = {};
try { dados = JSON.parse(fs.readFileSync(ARQ, 'utf8')); } catch (e) {
  if (e.code !== 'ENOENT') { console.error(`Não consegui ler ${ARQ}: ${e.message}. Arrume ou mova o arquivo antes de abrir a cafeteria.`); process.exit(1); }
}
let espera = null;
function salva() { clearTimeout(espera); espera = null; try { fs.mkdirSync(path.dirname(ARQ), { recursive: true }); fs.writeFileSync(ARQ + '.novo', JSON.stringify(dados)); fs.renameSync(ARQ + '.novo', ARQ); } catch (e) { console.error('Não consegui salvar:', e.message); } }
const gravar = () => { espera ??= setTimeout(salva, 2000); };

// A chave fica só com a pessoa. No arquivo entra o hash dela.
const resumo = c => crypto.createHash('sha256').update('cafe:' + c).digest('base64url').slice(0, 32);
const identifica = chave => { const nova = !/^[\w-]{16,64}$/.test(chave), c = nova ? crypto.randomBytes(15).toString('base64url') : chave; return [resumo(c), c, nova]; };
// Em hospedagem que apaga os arquivos ao reiniciar, cada pessoa guarda uma cópia do próprio progresso.
// A assinatura garante que ela volta como saiu daqui.
const SEGREDO = process.env.SEGREDO || '', assina = t => crypto.createHmac('sha256', SEGREDO).update(t).digest('base64url');
const lacre = SEGREDO.length < 16 ? null : {
  fecha(pid, p) {
    p.v = Date.now(); let t = JSON.stringify({ pid, p });
    if (Buffer.byteLength(t) > 40000) t = JSON.stringify({ pid, p: { ...p, dias: Object.fromEntries(Object.entries(p.dias).sort(([a], [b]) => a < b ? -1 : 1).slice(-45)) } });
    return assina(t) + '.' + t;
  },
  // crachá para compartilhar: vai inteiro no link, e só vale se saiu daqui
  cartao(lista) { const t = Buffer.from(JSON.stringify(lista)).toString('base64url'); return `${t}.${assina('cartao:' + t).slice(0, 27)}`; },
  lido(c) { const [t, a, sobra] = c.split('.'); if (!t || !a || sobra !== undefined || c.length > 2000) return null; const x = Buffer.from(a), y = Buffer.from(assina('cartao:' + t).slice(0, 27)); if (x.length !== y.length || !crypto.timingSafeEqual(x, y)) return null; try { const l = JSON.parse(Buffer.from(t, 'base64url')); return l[0] === 1 ? l : null; } catch { return null; } },
  abre(pid, c) {
    if (typeof c !== 'string' || c[43] !== '.') return null; const t = c.slice(44), a = Buffer.from(c.slice(0, 43)), b = Buffer.from(assina(t));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null; const o = JSON.parse(t); return o.pid === pid ? o.p : null;
  },
};
// A audiência do café também viaja com as pessoas, mas fechada: só este servidor consegue ler.
const chaveCofre = crypto.createHash('sha256').update('audiencia:' + SEGREDO).digest(), cofre = {
  fecha(t) { if (!lacre) return null; const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', chaveCofre, iv), d = Buffer.concat([c.update(zlib.deflateRawSync(t)), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url'); },
  abre(t) { if (!lacre) return null; const b = Buffer.from(t, 'base64url'); if (b.length < 29) return null; const c = crypto.createDecipheriv('aes-256-gcm', chaveCofre, b.subarray(0, 12), { authTagLength: 16 }); c.setAuthTag(b.subarray(12, 28)); return zlib.inflateRawSync(Buffer.concat([c.update(b.subarray(28)), c.final()]), { maxOutputLength: 200000 }).toString(); },
};
// Com LOGIN ou GITHUB_ID, só entra quem tem conta no GitHub. Sem eles, a pessoa escolhe um nome e recebe um código.
const { LOGIN, GITHUB_ID, GITHUB_SEGREDO, GITHUB_SITE, GITHUB_API } = process.env;
if ((LOGIN || GITHUB_ID) && SEGREDO.length < 16) { console.error('O login com o GitHub precisa de SEGREDO, um texto só seu com 16 letras ou mais.'); process.exit(1); }
const login = LOGIN || GITHUB_ID ? criaLogin({ id: GITHUB_ID, segredo: GITHUB_SEGREDO, segredoPasse: SEGREDO, origens: ORIGENS, https: PROXY, site: GITHUB_SITE, api: GITHUB_API }) : null;
if (login && !(GITHUB_ID && GITHUB_SEGREDO)) console.error('Faltam GITHUB_ID e GITHUB_SEGREDO: ninguém consegue entrar ainda.');
const conta = login && (passe => { const p = login.confere(passe); return p && ['gh' + p.id, p.login]; });
const casa = criaCasa({ dados, gravar, identifica, login: conta, lacre, cofre, dono: process.env.DONO || 'webert-abreu', max: MAX, fuso: process.env.FUSO || 'America/Sao_Paulo', velocidade: Number(process.env.VELOCIDADE_TESTE || 1) });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { casa.fecha(); salva(); for (const j of fios) j.fio.fecha(1012); setTimeout(() => process.exit(0), 700); });

// ---------- arquivos ----------
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const limpo = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
function paginaPerfil(req, res, c) { // a página já sai daqui com o resumo, para o link aparecer bonito nas redes
  fs.readFile(path.join(RAIZ, 'perfil.html'), 'utf8', (e, t) => {
    if (e) return res.writeHead(500).end(); const l = lacre?.lido(c), aqui = `${PROXY ? 'https' : 'http'}://${req.headers.host}`; t = t.replace('<base href="./">', '<base href="/">');
    if (l) { const d = daLista(l), nome = limpo(`${d.nome} no Café dos Devs`), nota = limpo(resumoDe(d)), og = (k, v) => `<meta property="og:${k}" content="${v}">\n`; t = t.replace(/<title>.*?<\/title>/, () => `<title>${nome}</title>`).replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + nota).replace('<!--SOCIAL-->', () => og('type', 'profile') + og('site_name', 'Café dos Devs') + og('title', nome) + og('description', nota) + og('image', limpo(`${aqui}/compartilha.jpg`)) + og('image:width', 1200) + og('image:height', 630) + '<meta name="twitter:card" content="summary_large_image">').replace('id="dados">null<', () => `id="dados">${JSON.stringify(l).replace(/</g, '\\u003c')}<`); }
    const b = Buffer.from(t); res.writeHead(l ? 200 : 404, { 'content-type': TIPOS['.html'], 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN', 'referrer-policy': 'strict-origin-when-cross-origin', 'content-length': b.length }).end(req.method === 'HEAD' ? undefined : b);
  });
}
const comprimidos = new Map();
const servidor = http.createServer((req, res) => {
  let u;
  try { u = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (u === '/saude') { const o = req.headers.origin; res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', vary: 'origin', ...(ORIGENS.has(o) && { 'access-control-allow-origin': o }) }).end(JSON.stringify({ ok: true, pessoas: casa.gente.size, login: login ? 'github' : undefined })); return; }
  if (login?.atende(req, res)) return;
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
  if (u.startsWith('/perfil/')) return paginaPerfil(req, res, u.slice(8));
  if (u === '/anuncie') u = '/anuncie.html';
  if (u.endsWith('/')) u += 'index.html';
  const arq = path.join(RAIZ, path.normalize(u));
  if (!arq.startsWith(RAIZ + path.sep) || u.includes('\0')) { res.writeHead(403).end(); return; }
  fs.stat(arq, (erro, st) => {
    if (erro || !st.isFile()) { res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Não achei esse arquivo.'); return; }
    const ext = path.extname(arq), etag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
    const cab = { 'content-type': TIPOS[ext] || 'application/octet-stream', etag, 'cache-control': u.startsWith('/musica/') ? 'public, max-age=604800' : 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' };
    if (ext === '.html') cab['x-frame-options'] = 'SAMEORIGIN';
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, cab).end(); return; }
    const gz = /\.(html|js|css|json|svg|txt)$/.test(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
    if (gz) {
      const chave = arq + etag;
      const manda = b => { res.writeHead(200, { ...cab, 'content-encoding': 'gzip', vary: 'accept-encoding', 'content-length': b.length }); res.end(req.method === 'HEAD' ? undefined : b); };
      if (comprimidos.has(chave)) return manda(comprimidos.get(chave));
      fs.readFile(arq, (e, d) => e ? res.writeHead(500).end() : zlib.gzip(d, (e2, b) => { if (e2) return res.writeHead(500).end(); if (comprimidos.size > 80) comprimidos.clear(); comprimidos.set(chave, b); manda(b); }));
      return;
    }
    cab['accept-ranges'] = 'bytes';
    const faixa = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); // o navegador pede a música em pedaços
    if (faixa && (faixa[1] || faixa[2])) {
      const ini = faixa[1] ? Number(faixa[1]) : Math.max(0, st.size - Number(faixa[2])), fim = faixa[1] && faixa[2] ? Math.min(Number(faixa[2]), st.size - 1) : st.size - 1;
      if (ini > fim) { res.writeHead(416, { 'content-range': `bytes */${st.size}` }).end(); return; }
      res.writeHead(206, { ...cab, 'content-range': `bytes ${ini}-${fim}/${st.size}`, 'content-length': fim - ini + 1 }); if (req.method === 'HEAD') return res.end();
      const f = fs.createReadStream(arq, { start: ini, end: fim }); f.on('error', () => res.destroy()).pipe(res); res.on('close', () => f.destroy()); return;
    }
    res.writeHead(200, { ...cab, 'content-length': st.size });
    if (req.method === 'HEAD') return res.end();
    const f = fs.createReadStream(arq); f.on('error', () => res.destroy()).pipe(res); res.on('close', () => f.destroy());
  });
});

// ---------- WebSocket (RFC 6455, o necessário) ----------
class Fio {
  constructor(sock, aoTexto, aoFechar) {
    this.s = sock; this.b = Buffer.alloc(0); this.vivo = true; this.aberto = true; this.max = 60000; this.partes = null; // a primeira mensagem pode trazer a cópia do progresso
    sock.setNoDelay(true);
    sock.on('data', d => { this.b = Buffer.concat([this.b, d]); if (this.b.length > 131072) return this.fecha(1009); this.le(aoTexto); });
    const fim = () => { if (this.aberto !== null) { this.aberto = null; aoFechar(); } };
    sock.on('end', () => sock.destroy()); sock.on('close', fim); sock.on('error', () => sock.destroy());
  }
  le(aoTexto) {
    while (this.b.length >= 2 && this.aberto) {
      const b0 = this.b[0], b1 = this.b[1]; let n = b1 & 127, i = 2;
      if (!(b1 & 128) || (b0 & 0x70)) return this.fecha(1002);
      if (n === 126) { if (this.b.length < 4) return; n = this.b.readUInt16BE(2); i = 4; } else if (n === 127) return this.fecha(1009);
      if (n > this.max) return this.fecha(1009);
      if (this.b.length < i + 4 + n) return;
      const mk = this.b.subarray(i, i + 4), d = Buffer.from(this.b.subarray(i + 4, i + 4 + n));
      for (let k = 0; k < n; k++) d[k] ^= mk[k & 3];
      this.b = this.b.subarray(i + 4 + n);
      const op = b0 & 15; this.vivo = true;
      if (op === 8) return this.fecha(1000);
      if (op === 9) this.quadro(10, d); else if (op === 1 || op === 0) { // texto, inteiro ou em pedaços
        if ((op === 1) === !!this.partes) return this.fecha(1002); (this.partes ??= []).push(d); if (this.partes.reduce((s, x) => s + x.length, 0) > this.max) return this.fecha(1009);
        if (b0 & 128) { const t = Buffer.concat(this.partes).toString('utf8'); this.partes = null; aoTexto(t); }
      } else if (op !== 10) return this.fecha(1003);
    }
  }
  quadro(op, d) {
    if (!this.aberto || this.s.destroyed) return;
    if (this.s.writableLength > 1 << 20) return this.s.destroy(); // cliente parado
    const n = d.length, c = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([128 | op, 127, 0, 0, 0, 0]), Buffer.from([n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255])]);
    this.s.write(Buffer.concat([c, d]));
  }
  manda(o) { this.quadro(1, Buffer.from(typeof o === 'string' ? o : JSON.stringify(o))); }
  fecha(cod = 1000) { if (!this.aberto) return; this.quadro(8, Buffer.from([cod >> 8, cod & 255])); this.aberto = false; this.s.end(); setTimeout(() => this.s.destroy(), 1500).unref(); }
}

const fios = new Set();
servidor.on('upgrade', (req, sock) => {
  const nega = c => sock.end(`HTTP/1.1 ${c}\r\nConnection: close\r\n\r\n`), chave = req.headers['sec-websocket-key'];
  if (req.url !== '/ws' || !chave || (req.headers.upgrade || '').toLowerCase() !== 'websocket') return nega('400 Bad Request');
  let origem = ''; try { origem = new URL(req.headers.origin).host; } catch {}
  if (origem !== req.headers.host && !ORIGENS.has(req.headers.origin)) return nega('403 Forbidden'); // só a nossa própria página e as da lista
  const ip = PROXY ? req.headers['cf-connecting-ip'] || '' : ''; if (ip && [...fios].filter(j => j.ip === ip).length >= MAX_POR_IP) return nega('429 Too Many Requests');
  if (fios.size >= MAX * 2) return nega('503 Service Unavailable');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(chave + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  const j = { id: 0, ip, manda: o => j.fio.manda(o), fecha: c => j.fio.fecha(c) };
  j.fio = new Fio(sock, t => { let m; try { m = JSON.parse(t); } catch { return; } if (m && typeof m === 'object') casa.recebe(j, m); if (j.id) j.fio.max = 4096; }, () => { fios.delete(j); casa.sai(j); });
  fios.add(j); setTimeout(() => { if (!j.id) j.fio.fecha(1008); }, 20000).unref();
});
setInterval(() => { for (const j of fios) { if (!j.fio.vivo) { j.fio.s.destroy(); continue; } j.fio.vivo = false; j.fio.quadro(9, Buffer.alloc(0)); } }, 25000).unref();

servidor.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `A porta ${PORTA} já está em uso. Tente: PORT=51981 node servidor.js` : e.message); process.exit(1); });
servidor.listen(PORTA, HOST, () => {
  console.log(`Café aberto em http://localhost:${PORTA}`);
  if (HOST === '0.0.0.0') for (const r of Object.values(os.networkInterfaces()).flat()) if (r.family === 'IPv4' && !r.internal) console.log(`Na sua rede: http://${r.address}:${PORTA}`);
});
