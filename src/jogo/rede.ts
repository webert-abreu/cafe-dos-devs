// Conversa com a cafeteria. Com servidor: WebSocket que volta sozinho quando cai.
// Sem servidor (por exemplo, no GitHub Pages): a mesma sala roda dentro do navegador, só para você.
import { criaCasa, type Dados, type Ligacao } from './casa.js';
import { SERVIDOR } from './endereco.js';
import { objeto, parecido } from './texto.js';
import type { Envios, Manda } from './pedidos.js';
import type { Recado } from './tipos.js';

export interface Servidor {
  /** null: modo solo, a sala roda neste navegador */
  url: string | null;
  /** precisa de conta do GitHub */
  login: boolean;
}
export interface Conexao {
  solo: boolean;
  manda: Manda;
  /** a hora do servidor */
  agora: () => number;
  fecha: () => void;
}
interface Ouvinte {
  oi: () => Envios['oi'];
  aoReceber: (m: Recado) => void;
}

const DADOS = 'cafe:solo';
const PREVIA = globalThis.location && new URLSearchParams(location.search).has('previa'); // prévia de anúncio: nada do que acontece ali fica guardado
export const guarda = {
  /** O que está guardado, se ainda tiver o formato do padrão; senão, o padrão. */
  le<T>(k: string, d: T): T {
    try {
      const v: unknown = JSON.parse(localStorage.getItem('cafe:' + k) ?? 'null');
      return v !== null && parecido(v, d) ? (v as T) : d;
    } catch {
      return d;
    }
  },
  poe(k: string, v: unknown): void {
    if (!PREVIA)
      try {
        localStorage.setItem('cafe:' + k, JSON.stringify(v));
      } catch {}
  },
};
const responde = async (url: string, ms: number): Promise<{ login?: string } | null> => {
  try {
    const r = await fetch(new URL('saude', url), { cache: 'no-store', signal: AbortSignal.timeout(ms) });
    return r.ok && (r.headers.get('content-type') || '').includes('json')
      ? ((await r.json()) as { login?: string })
      : null;
  } catch {
    return null;
  }
};
/** { url, login } com o servidor pronto (login: precisa de conta do GitHub), { url: null } no modo solo, ou { espera } enquanto o servidor acorda (vira { url, login }, ou null se não acordar). */
export async function achaServidor(): Promise<Servidor | { espera: Promise<Servidor | null> }> {
  if (PREVIA || new URLSearchParams(location.search).has('solo')) return { url: null, login: false };
  const aqui = await responde(location.href, 6000);
  if (aqui) return { url: location.origin, login: !!aqui.login };
  if (!SERVIDOR) return { url: null, login: false };
  return {
    espera: (async () => {
      for (const fim = Date.now() + 150000; Date.now() < fim; await new Promise(r => setTimeout(r, 2000))) {
        const s = await responde(SERVIDOR + '/', 25000);
        if (s) return { url: SERVIDOR, login: !!s.login };
      }
      return null;
    })(),
  };
}

// ---------- conta do GitHub ----------
/** Quem está com login feito neste navegador: { login, id }, ou null. Quem confere de verdade é o servidor. */
export function conta(): { login: string; id: number } | null {
  try {
    const [t = ''] = guarda.le('passe', '').split('.'),
      o: unknown = JSON.parse(atob(t.replace(/-/g, '+').replace(/_/g, '/')));
    return objeto(o) && Number(o.ate) > Date.now() && typeof o.login === 'string' && typeof o.id === 'number'
      ? { login: o.login, id: o.id }
      : null;
  } catch {
    return null;
  }
}
export function vaiLogin(servidor: string): void {
  const n = crypto.randomUUID(),
    u = new URL(location.href);
  u.hash = '';
  sessionStorage.setItem('cafe:ida', n);
  addEventListener('pageshow', e => {
    if (e.persisted) location.reload();
  });
  location.assign(`${servidor}/entrar?${new URLSearchParams({ volta: u.href, n })}`);
}
/** Na volta do GitHub o passe vem depois do #, que não sai do navegador. Só vale se foi esta aba que pediu. Devolve um recado se deu errado. */
export function voltaDoLogin(): string {
  const q = new URLSearchParams(location.hash.slice(1)),
    n = sessionStorage.getItem('cafe:ida');
  if (!q.has('passe') && !q.has('login')) return '';
  history.replaceState(null, '', location.pathname + location.search);
  sessionStorage.removeItem('cafe:ida');
  if (!n || q.get('n') !== n) return '';
  if (q.has('passe')) {
    guarda.poe('passe', q.get('passe'));
    return '';
  }
  return q.get('login') === 'recusado'
    ? 'Você cancelou o login no GitHub.'
    : 'O GitHub não respondeu direito. Tente entrar de novo.';
}

function solo({ oi, aoReceber }: Ouvinte): Conexao {
  let dados: Partial<Dados> = {};
  if (!PREVIA)
    try {
      const v: unknown = JSON.parse(localStorage.getItem(DADOS) ?? 'null');
      if (objeto(v)) dados = v as Partial<Dados>;
    } catch {}
  const gravar = (): void => {
    if (!PREVIA)
      try {
        localStorage.setItem(DADOS, JSON.stringify(dados));
      } catch {}
  };
  const identifica = (chave: string): [string, string, boolean] => {
    const nova = !/^[\w-]{16,64}$/.test(chave),
      c = nova ? crypto.randomUUID() : chave;
    return [c, c, nova];
  };
  const casa = criaCasa({ dados, gravar, identifica, max: 1, fuso: Intl.DateTimeFormat().resolvedOptions().timeZone }),
    j: Ligacao = {
      id: 0,
      manda: m => {
        const c = structuredClone(m);
        setTimeout(() => aoReceber(c), 0);
      },
      fecha() {},
    };
  casa.recebe(j, { t: 'oi', ...oi() });
  addEventListener('pagehide', () => {
    casa.fecha();
    gravar();
  });
  addEventListener('pageshow', e => {
    if (e.persisted) location.reload();
  });
  return {
    solo: true,
    manda: (t, ...[o]) => casa.recebe(j, { t, ...o }),
    agora: () => Date.now(),
    fecha: () => casa.sai(j),
  };
}
export function conecta({
  servidor,
  oi,
  aoReceber,
  aoCair,
}: Ouvinte & { servidor: string | null; aoCair: (tentativa: number) => void }): Conexao {
  if (!servidor) return solo({ oi, aoReceber });
  let ws: WebSocket,
    tenta = 0,
    parou = false,
    dif = 0;
  const abre = (): void => {
    ws = new WebSocket(servidor.replace(/^http/, 'ws') + '/ws');
    ws.onopen = () => ws.send(JSON.stringify({ t: 'oi', ...oi() }));
    ws.onmessage = (e: MessageEvent<string>) => {
      const m = JSON.parse(e.data) as Recado; // vem do nosso servidor, que manda só o que está em Recados
      if (m.t === 'bemvindo') {
        tenta = 0;
        dif = m.agora - Date.now();
      }
      if (m.t === 'erro' || m.t === 'apagado') parou = true;
      aoReceber(m);
      if (parou) ws.close();
    };
    ws.onclose = () => {
      if (parou) return;
      aoCair(tenta);
      setTimeout(abre, Math.min(8000, 600 * 2 ** tenta++));
    };
  };
  // hospedagens gratuitas dormem quando ninguém manda nada por um tempo
  const vivo = setInterval(() => {
    if (ws.readyState === 1) ws.send('{"t":"vivo"}');
  }, 240000);
  abre();
  return {
    solo: false,
    manda: (t, ...[o]) => {
      if (ws.readyState === 1) ws.send(JSON.stringify({ t, ...o }));
    },
    agora: () => Date.now() + dif,
    fecha: () => {
      parou = true;
      clearInterval(vivo);
      ws.close();
    },
  };
}
