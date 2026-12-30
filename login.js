// Login com a conta do GitHub. Ninguém cria senha aqui: o GitHub diz quem é a pessoa, e o servidor
// devolve para a página um passe assinado, que vale 30 dias. Só o usuário público é lido; nada fica do GitHub.
//   /entrar?volta=<página>&n=<número da página>   manda para o GitHub
//   /entrar/volta?code=...&state=...               o GitHub devolve a pessoa aqui
import crypto from 'node:crypto';

const DIA = 86400000, junta = o => Buffer.from(JSON.stringify(o)).toString('base64url');

/** id e segredo são os do aplicativo OAuth do GitHub. segredoPasse assina os passes. origens: páginas de fora que podem pedir login. */
export function criaLogin({ id, segredo, segredoPasse, origens, https, site = 'https://github.com', api = 'https://api.github.com' }) {
  const assina = (uso, t) => crypto.createHmac('sha256', segredoPasse).update(`${uso}:${t}`).digest('base64url');
  const fecha = (uso, o) => { const t = junta(o); return `${t}.${assina(uso, t)}`; };
  function abre(uso, passe) { // devolve o conteúdo só se a assinatura bater e ainda não tiver vencido
    if (typeof passe !== 'string' || passe.length > 3000) return null; const [t, a, sobra] = passe.split('.'); if (!t || !a || sobra !== undefined) return null;
    const x = Buffer.from(a), y = Buffer.from(assina(uso, t)); if (x.length !== y.length || !crypto.timingSafeEqual(x, y)) return null;
    try { const o = JSON.parse(Buffer.from(t, 'base64url')); return o.ate > Date.now() ? o : null; } catch { return null; }
  }
  const texto = (res, cod, t) => res.writeHead(cod, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }).end(t);
  const vai = (res, url, cookie) => res.writeHead(302, { location: url, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'set-cookie': cookie }).end();
  const biscoito = (v, seg) => `cafe_ida=${v}; Path=/entrar; HttpOnly; SameSite=Lax; Max-Age=${seg}${https ? '; Secure' : ''}`;

  async function quemE(code, aqui) {
    const pede = async (url, o) => { const r = await fetch(url, { ...o, signal: AbortSignal.timeout(10000), headers: { accept: 'application/json', 'user-agent': 'cafe-dos-devs', ...o.headers } }); if (!r.ok) throw new Error(`GitHub respondeu ${r.status}`); return r.json(); };
    const { access_token: t, error } = await pede(`${site}/login/oauth/access_token`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_id: id, client_secret: segredo, code, redirect_uri: `${aqui}/entrar/volta` }) });
    if (!t) throw new Error(`GitHub não aceitou o código (${String(error).slice(0, 60)})`);
    const u = await pede(`${api}/user`, { headers: { authorization: `Bearer ${t}` } });
    if (!Number.isSafeInteger(u.id) || !/^[\w-]{1,60}$/.test(u.login)) throw new Error('GitHub devolveu um usuário estranho');
    return { id: u.id, login: u.login };
  }

  return {
    /** Quem é o dono deste passe: { id, login }, ou null. */
    confere: passe => abre('passe', passe),
    /** Atende /entrar e /entrar/volta. Devolve false se o pedido não é daqui. */
    atende(req, res) {
      const u = new URL(req.url, 'http://x'), aqui = `${https ? 'https' : 'http'}://${req.headers.host}`;
      if (u.pathname !== '/entrar' && u.pathname !== '/entrar/volta') return false;
      if (req.method !== 'GET') { texto(res, 405, 'Use o botão de entrar da cafeteria.'); return true; }
      if (!id || !segredo) { texto(res, 503, 'O login com o GitHub ainda não foi configurado neste servidor.'); return true; }
      if (u.pathname === '/entrar') {
        let volta; try { volta = new URL(u.searchParams.get('volta')); } catch {} const n = u.searchParams.get('n') || '';
        if (!volta || volta.href.length > 600 || (volta.origin !== aqui && !origens.has(volta.origin)) || !/^[\w-]{8,64}$/.test(n)) { texto(res, 400, 'Endereço de volta desconhecido.'); return true; }
        volta.hash = ''; const estado = crypto.randomBytes(18).toString('base64url');
        const q = new URLSearchParams({ client_id: id, redirect_uri: `${aqui}/entrar/volta`, state: estado });
        vai(res, `${site}/login/oauth/authorize?${q}`, biscoito(fecha('ida', { estado, volta: volta.href, n, ate: Date.now() + 600000 }), 600)); return true;
      }
      const ida = abre('ida', /(?:^|;\s*)cafe_ida=([\w.-]+)/.exec(req.headers.cookie || '')?.[1]), code = u.searchParams.get('code');
      if (!ida || ida.estado !== u.searchParams.get('state')) { texto(res, 400, 'Este pedido de login venceu. Volte para a página da cafeteria e tente de novo.'); return true; }
      const volta = o => vai(res, `${ida.volta}#${new URLSearchParams({ ...o, n: ida.n })}`, biscoito('', 0));
      if (!code) { volta({ login: 'recusado' }); return true; }
      quemE(code, aqui).then(p => volta({ passe: fecha('passe', { ...p, ate: Date.now() + 30 * DIA }) }), e => { console.error('Login:', e.message); volta({ login: 'falhou' }); });
      return true;
    },
  };
}
