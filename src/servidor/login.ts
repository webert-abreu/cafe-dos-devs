// Login com a conta do GitHub. Ninguém cria senha aqui: o GitHub diz quem é a pessoa, e o servidor
// devolve para a página um passe assinado, que vale 30 dias. Só o usuário público é lido; nada fica do GitHub.
//   /entrar?volta=<página>&n=<número da página>   manda para o GitHub
//   /entrar/volta?code=...&state=...               o GitHub devolve a pessoa aqui
import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { objeto, type Bruto } from '../jogo/texto.js';
import { criaFreio } from './freio.js';

const DIA = 86400000,
  junta = (o: object): string => Buffer.from(JSON.stringify(o)).toString('base64url');

interface Opcoes {
  id: string;
  segredo: string;
  segredoPasse: string;
  origens: ReadonlySet<string>;
  https: boolean;
  site?: string;
  api?: string;
}
export interface Conta {
  id: number;
  login: string;
}
export interface Login {
  /** Quem é o dono deste passe, ou null. */
  confere(passe: string | undefined): Conta | null;
  /** Atende /entrar e /entrar/volta. Devolve false se o pedido não é daqui. */
  atende(req: IncomingMessage, res: ServerResponse, ip: string): boolean;
}
const AO_MESMO_TEMPO = 20; // quantas conversas com o GitHub de uma vez
/** id e segredo são os do aplicativo OAuth do GitHub. segredoPasse assina os passes. origens: páginas de fora que podem pedir login. */
export function criaLogin({
  id,
  segredo,
  segredoPasse,
  origens,
  https,
  site = 'https://github.com',
  api = 'https://api.github.com',
}: Opcoes): Login {
  const freio = criaFreio(1, 40); // por endereço: 40 de uma vez e depois um por segundo. Uma turma inteira pode sair pela mesma internet
  let conversas = 0;
  const assina = (uso: string, t: string): string =>
    crypto.createHmac('sha256', segredoPasse).update(`${uso}:${t}`).digest('base64url');
  const fecha = (uso: string, o: object): string => {
    const t = junta(o);
    return `${t}.${assina(uso, t)}`;
  };
  function abre(uso: string, passe: string | undefined): Bruto | null {
    // devolve o conteúdo só se a assinatura bater e ainda não tiver vencido
    if (!passe || passe.length > 3000) return null;
    const [t, a, sobra] = passe.split('.');
    if (!t || !a || sobra !== undefined) return null;
    const x = Buffer.from(a),
      y = Buffer.from(assina(uso, t));
    if (x.length !== y.length || !crypto.timingSafeEqual(x, y)) return null;
    try {
      const o: unknown = JSON.parse(Buffer.from(t, 'base64url').toString());
      return objeto(o) && typeof o.ate === 'number' && o.ate > Date.now() ? o : null;
    } catch {
      return null;
    }
  }
  const texto = (res: ServerResponse, cod: number, t: string): void => {
    res
      .writeHead(cod, {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      })
      .end(t);
  };
  const vai = (res: ServerResponse, url: string, cookie: string): void => {
    res
      .writeHead(302, {
        location: url,
        'cache-control': 'no-store',
        'referrer-policy': 'no-referrer',
        'set-cookie': cookie,
      })
      .end();
  };
  const biscoito = (v: string, seg: number): string =>
    `cafe_ida=${v}; Path=/entrar; HttpOnly; SameSite=Lax; Max-Age=${seg}${https ? '; Secure' : ''}`;

  async function quemE(code: string, aqui: string): Promise<Conta> {
    const pede = async (url: string, o: RequestInit & { headers: Record<string, string> }): Promise<Bruto> => {
      const r = await fetch(url, {
        ...o,
        signal: AbortSignal.timeout(10000),
        headers: { accept: 'application/json', 'user-agent': 'cafe-dos-devs', ...o.headers },
      });
      if (!r.ok) throw new Error(`GitHub respondeu ${r.status}`);
      const c: unknown = await r.json();
      if (!objeto(c)) throw new Error('GitHub respondeu algo estranho');
      return c;
    };
    const { access_token: t, error } = await pede(`${site}/login/oauth/access_token`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ client_id: id, client_secret: segredo, code, redirect_uri: `${aqui}/entrar/volta` }),
    });
    if (typeof t !== 'string' || !t) throw new Error(`GitHub não aceitou o código (${String(error).slice(0, 60)})`);
    const u = await pede(`${api}/user`, { headers: { authorization: `Bearer ${t}` } });
    if (
      typeof u.id !== 'number' ||
      !Number.isSafeInteger(u.id) ||
      typeof u.login !== 'string' ||
      !/^[\w-]{1,60}$/.test(u.login)
    )
      throw new Error('GitHub devolveu um usuário estranho');
    return { id: u.id, login: u.login };
  }

  return {
    confere(passe) {
      const o = abre('passe', passe);
      return o && typeof o.id === 'number' && typeof o.login === 'string' ? { id: o.id, login: o.login } : null;
    },
    atende(req, res, ip) {
      const u = new URL(req.url ?? '/', 'http://x'),
        aqui = `${https ? 'https' : 'http'}://${req.headers.host ?? ''}`;
      if (u.pathname !== '/entrar' && u.pathname !== '/entrar/volta') return false;
      if (req.method !== 'GET') {
        texto(res, 405, 'Use o botão de entrar da cafeteria.');
        return true;
      }
      if (!freio.pode(ip)) {
        texto(res, 429, 'Muitas tentativas seguidas. Espere um minuto e tente de novo.');
        return true;
      }
      if (!id || !segredo) {
        texto(res, 503, 'O login com o GitHub ainda não foi configurado neste servidor.');
        return true;
      }
      if (u.pathname === '/entrar') {
        let volta: URL | undefined;
        try {
          volta = new URL(u.searchParams.get('volta') ?? '');
        } catch {}
        const n = u.searchParams.get('n') || '';
        if (
          !volta ||
          volta.href.length > 600 ||
          (volta.origin !== aqui && !origens.has(volta.origin)) ||
          !/^[\w-]{8,64}$/.test(n)
        ) {
          texto(res, 400, 'Endereço de volta desconhecido.');
          return true;
        }
        volta.hash = '';
        const estado = crypto.randomBytes(18).toString('base64url');
        const q = new URLSearchParams({ client_id: id, redirect_uri: `${aqui}/entrar/volta`, state: estado });
        vai(
          res,
          `${site}/login/oauth/authorize?${q}`,
          biscoito(fecha('ida', { estado, volta: volta.href, n, ate: Date.now() + 600000 }), 600),
        );
        return true;
      }
      const ida = abre('ida', /(?:^|;\s*)cafe_ida=([\w.-]+)/.exec(req.headers.cookie || '')?.[1]),
        code = u.searchParams.get('code');
      if (
        !ida ||
        typeof ida.volta !== 'string' ||
        typeof ida.n !== 'string' ||
        ida.estado !== u.searchParams.get('state')
      ) {
        texto(res, 400, 'Este pedido de login venceu. Volte para a página da cafeteria e tente de novo.');
        return true;
      }
      const { volta: pagina, n } = ida,
        volta = (o: Record<string, string>): void =>
          vai(res, `${pagina}#${new URLSearchParams({ ...o, n })}`, biscoito('', 0));
      if (!code || code.length > 200) {
        volta({ login: 'recusado' });
        return true;
      }
      if (conversas >= AO_MESMO_TEMPO) {
        texto(res, 503, 'Muita gente entrando agora. Espere um pouquinho e tente de novo.');
        return true;
      }
      conversas++;
      void quemE(code, aqui)
        .then(
          p => volta({ passe: fecha('passe', { ...p, ate: Date.now() + 30 * DIA }) }),
          (e: unknown) => {
            console.error('Login:', e instanceof Error ? e.message : e);
            volta({ login: 'falhou' });
          },
        )
        .finally(() => {
          conversas--;
        });
      return true;
    },
  };
}
