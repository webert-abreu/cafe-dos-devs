// Cliente WebSocket mínimo, só para os testes e figurantes (sem dependências).
import net from 'node:net';
import crypto from 'node:crypto';
export function cliente(porta, { origem = `http://localhost:${porta}`, aoReceber = () => {} } = {}) {
  return new Promise((ok, erro) => {
    const s = net.connect(porta, '127.0.0.1'), c = { recebidas: [], fechou: false, status: '' }; let b = Buffer.alloc(0), pronto = false;
    s.on('error', erro); s.on('close', () => { c.fechou = true; });
    s.write(`GET /ws HTTP/1.1\r\nHost: localhost:${porta}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nOrigin: ${origem}\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${crypto.randomBytes(16).toString('base64')}\r\n\r\n`);
    c.cru = texto => { const d = Buffer.from(texto), m = crypto.randomBytes(4), h = d.length < 126 ? Buffer.from([129, 128 | d.length]) : Buffer.from([129, 254, d.length >> 8, d.length & 255]); for (let i = 0; i < d.length; i++) d[i] ^= m[i & 3]; if (!s.destroyed) s.write(Buffer.concat([h, m, d])); };
    c.manda = (t, o = {}) => c.cru(JSON.stringify({ t, ...o })); c.fecha = () => s.destroy();
    c.espera = (t, quando = () => true, ms = 3000) => new Promise((r, x) => { const ini = Date.now(), v = () => { const m = c.recebidas.find(m => m.t === t && quando(m)); if (m) r(m); else if (Date.now() - ini > ms) x(new Error('não chegou: ' + t)); else setTimeout(v, 15); }; v(); });
    s.on('data', d => {
      b = Buffer.concat([b, d]);
      if (!pronto) { const i = b.indexOf('\r\n\r\n'); if (i < 0) return; c.status = b.subarray(9, 12).toString(); pronto = true; b = b.subarray(i + 4); ok(c); if (c.status !== '101') return; }
      while (b.length >= 2) { let n = b[1] & 127, i = 2; if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); i = 4; } else if (n === 127) { if (b.length < 10) return; n = Number(b.readBigUInt64BE(2)); i = 10; } if (b.length < i + n) return; const op = b[0] & 15, p = b.subarray(i, i + n); b = b.subarray(i + n); if (op === 1) { const m = JSON.parse(p); c.recebidas.push(m); aoReceber(m); } if (op === 9 && !s.destroyed) s.write(Buffer.from([138, 128, 0, 0, 0, 0])); }
    });
  });
}
