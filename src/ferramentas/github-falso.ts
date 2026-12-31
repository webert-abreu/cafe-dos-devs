// Um GitHub de mentira para testar o login sem internet e sem conta. Só para testes: aceita qualquer pessoa.
//   node pronto/ferramentas/github-falso.js 51985 maria
import http from 'node:http';
import { pathToFileURL } from 'node:url';

export interface ContaFalsa {
  id: number;
  login: string;
}
export interface GithubFalso {
  /** quem está com a sessão aberta no GitHub de mentira */
  pessoa: ContaFalsa;
  pedidos: string[];
  srv: http.Server;
}
export function githubFalso(porta: number, pessoa: ContaFalsa = { id: 101, login: 'maria-dev' }): Promise<GithubFalso> {
  const codigos = new Map<string, ContaFalsa>();
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url ?? '/', 'http://x'),
      json = (o: object): void => {
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(o));
      };
    g.pedidos.push(u.pathname);
    if (u.pathname === '/login/oauth/authorize') {
      const c = 'c' + Math.random().toString(36).slice(2),
        v = new URL(u.searchParams.get('redirect_uri') ?? '');
      codigos.set(c, g.pessoa);
      v.search = String(new URLSearchParams({ code: c, state: u.searchParams.get('state') ?? '' }));
      res.writeHead(302, { location: v.href }).end();
      return;
    }
    if (u.pathname === '/login/oauth/access_token') {
      let t = '';
      req.on('data', (d: Buffer) => (t += String(d)));
      req.on('end', () => {
        const m = JSON.parse(t) as { code: string; client_secret: string },
          p = codigos.get(m.code);
        codigos.delete(m.code);
        json(
          p && m.client_secret === 'segredo-falso'
            ? { access_token: 'token-' + p.id + '-' + p.login }
            : { error: 'bad_verification_code' },
        );
      });
      return;
    }
    if (u.pathname === '/user') {
      const [, id, login] = /^Bearer token-(\d+)-(.+)$/.exec(req.headers.authorization ?? '') ?? [];
      if (id) json({ id: Number(id), login });
      else res.writeHead(401).end();
      return;
    }
    res.writeHead(404).end();
  });
  const g: GithubFalso = { pessoa, pedidos: [], srv };
  return new Promise(r => srv.listen(porta, '127.0.0.1', () => r(g)));
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [p = '51985', login = 'maria-dev'] = process.argv.slice(2);
  await githubFalso(Number(p), { id: 101, login });
  console.log(`GitHub de mentira em http://localhost:${p}, todo mundo é ${login}`);
}
