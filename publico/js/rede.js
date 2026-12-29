// Conversa com a cafeteria. Com servidor: WebSocket que volta sozinho quando cai.
// Sem servidor (por exemplo, no GitHub Pages): a mesma sala roda dentro do navegador, só para você.
import { criaCasa } from './casa.js';

const DADOS = 'cafe:solo';
export const guarda = { le: (k, d = null) => { try { return JSON.parse(localStorage.getItem('cafe:' + k)) ?? d; } catch { return d; } }, poe: (k, v) => { try { localStorage.setItem('cafe:' + k, JSON.stringify(v)); } catch {} } };
export async function temServidor() { if (new URLSearchParams(location.search).has('solo')) return false; try { const r = await fetch('saude', { cache: 'no-store', signal: AbortSignal.timeout(6000) }); return r.ok && (r.headers.get('content-type') || '').includes('json'); } catch { return false; } }

function solo({ oi, aoReceber }) {
  let dados = {}; try { dados = JSON.parse(localStorage.getItem(DADOS)) || {}; } catch {}
  const gravar = () => { try { localStorage.setItem(DADOS, JSON.stringify(dados)); } catch {} };
  const identifica = chave => { const nova = !/^[\w-]{16,64}$/.test(chave), c = nova ? crypto.randomUUID() : chave; return [c, c, nova]; };
  const casa = criaCasa({ dados, gravar, identifica, max: 1, fuso: Intl.DateTimeFormat().resolvedOptions().timeZone }), j = { id: 0, manda: m => { const c = structuredClone(m); setTimeout(() => aoReceber(c), 0); }, fecha() {} };
  casa.recebe(j, { t: 'oi', ...oi() }); addEventListener('pagehide', () => { casa.fecha(); gravar(); }); addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  return { solo: true, manda: (t, o = {}) => casa.recebe(j, { t, ...o }), agora: () => Date.now(), fecha: () => casa.sai(j) };
}
export function conecta({ servidor, oi, aoReceber, aoCair }) {
  if (!servidor) return solo({ oi, aoReceber });
  let ws, tenta = 0, parou = false, dif = 0;
  const abre = () => {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`); ws.onopen = () => ws.send(JSON.stringify({ t: 'oi', ...oi() }));
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.t === 'bemvindo') { tenta = 0; dif = m.agora - Date.now(); } if (m.t === 'erro' || m.t === 'apagado') parou = true; aoReceber(m); if (parou) ws.close(); };
    ws.onclose = () => { if (parou) return; aoCair(tenta); setTimeout(abre, Math.min(8000, 600 * 2 ** tenta++)); };
  };
  abre(); return { solo: false, manda: (t, o = {}) => { if (ws.readyState === 1) ws.send(JSON.stringify({ t, ...o })); }, agora: () => Date.now() + dif, fecha: () => { parou = true; ws.close(); } };
}
