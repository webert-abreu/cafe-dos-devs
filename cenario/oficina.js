// Servidor da oficina: mostra o editor do cenário e guarda em disco o que ele exporta. Só para desenvolvimento.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const AQUI = path.dirname(fileURLToPath(import.meta.url)), RAIZ = path.join(AQUI, '..');
const TIPO = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', css: 'text/css', gltf: 'model/gltf+json', woff2: 'font/woff2' };
http.createServer((q, r) => {
  const nome = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (q.method === 'POST' && nome.startsWith('/guarda/')) { // só aceita nomes simples, dentro de cenario/saida
    const n = nome.slice(8); if (!/^[\w.-]+$/.test(n) || n.includes('..')) return r.writeHead(400).end();
    const f = fs.createWriteStream(path.join(AQUI, 'saida', n)); q.pipe(f); f.on('finish', () => r.end('ok')); return;
  }
  const f = path.join(RAIZ, nome === '/' ? 'cenario/editor.html' : nome); if (!f.startsWith(RAIZ)) return r.writeHead(403).end();
  fs.stat(f, (e, s) => { if (e || !s.isFile()) return r.writeHead(404).end('nada aqui'); r.writeHead(200, { 'content-type': TIPO[f.split('.').pop()] ?? 'application/octet-stream', 'cache-control': 'no-store', 'content-length': s.size }); fs.createReadStream(f).pipe(r); });
}).listen(51981, '127.0.0.1', () => console.log('Oficina em http://localhost:51981'));
