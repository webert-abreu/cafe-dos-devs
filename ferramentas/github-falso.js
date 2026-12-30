// Um GitHub de mentira para testar o login sem internet e sem conta. Só para testes: aceita qualquer pessoa.
//   node ferramentas/github-falso.js 51985 maria
import http from 'node:http';
import { pathToFileURL } from 'node:url';
export function githubFalso(porta, pessoa = { id: 101, login: 'maria-dev' }) {
  const g = { pessoa, pedidos: [] }, codigos = new Map();
  g.srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), json = o => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(o)); g.pedidos.push(u.pathname);
    if (u.pathname === '/login/oauth/authorize') { const c = 'c' + Math.random().toString(36).slice(2), v = new URL(u.searchParams.get('redirect_uri')); codigos.set(c, g.pessoa); v.search = new URLSearchParams({ code: c, state: u.searchParams.get('state') }); return res.writeHead(302, { location: v.href }).end(); }
    if (u.pathname === '/login/oauth/access_token') { let t = ''; req.on('data', d => t += d); req.on('end', () => { const m = JSON.parse(t), p = codigos.get(m.code); codigos.delete(m.code); json(p && m.client_secret === 'segredo-falso' ? { access_token: 'token-' + p.id + '-' + p.login } : { error: 'bad_verification_code' }); }); return; }
    if (u.pathname === '/user') { const [, id, login] = /^Bearer token-(\d+)-(.+)$/.exec(req.headers.authorization || '') || []; return id ? json({ id: +id, login }) : res.writeHead(401).end(); }
    res.writeHead(404).end();
  });
  return new Promise(r => g.srv.listen(porta, '127.0.0.1', () => r(g)));
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { const [p = 51985, login = 'maria-dev'] = process.argv.slice(2); await githubFalso(+p, { id: 101, login }); console.log(`GitHub de mentira em http://localhost:${p}, todo mundo é ${login}`); }
