// Cliente WebSocket mínimo, só para os testes e figurantes (sem dependências).
import net from 'node:net';
import crypto from 'node:crypto';
import type { NomeDeRecado, Recado } from '../jogo/tipos.js';

export type De<K extends NomeDeRecado> = Extract<Recado, { t: K }>;
export interface Cliente {
  recebidas: Recado[];
  fechou: boolean;
  /** O código da resposta: 101 quando a conexão foi aceita. */
  status: string;
  /** Manda um quadro com esta operação. fim falso: a mensagem continua no próximo. */
  quadro: (op: number, d: string, fim?: boolean) => Buffer;
  escreve: (b: Buffer) => void;
  /** Manda um texto do jeito que está, mesmo que não seja JSON. */
  cru: (texto: string) => void;
  /** Os testes também mandam coisa errada de propósito, por isso aqui vale qualquer nome e qualquer dado. */
  manda: (t: string, o?: object) => void;
  fecha: () => void;
  espera: <K extends NomeDeRecado>(t: K, quando?: (m: De<K>) => unknown, ms?: number) => Promise<De<K>>;
  todas: <K extends NomeDeRecado>(t: K) => De<K>[];
  /** A última mensagem com esse nome. */
  ultima: <K extends NomeDeRecado>(t: K) => De<K>;
}
export function cliente(
  porta: number,
  {
    origem = `http://localhost:${porta}`,
    aoReceber = (): void => {},
  }: { origem?: string; aoReceber?: (m: Recado) => void } = {},
): Promise<Cliente> {
  return new Promise((ok, erro) => {
    const s = net.connect(porta, '127.0.0.1');
    let b: Buffer = Buffer.alloc(0),
      pronto = false;
    const c: Cliente = {
      recebidas: [],
      fechou: false,
      status: '',
      quadro(op, texto, fim = true) {
        const d = Buffer.from(texto),
          m = crypto.randomBytes(4),
          b0 = (fim ? 128 : 0) | op,
          h =
            d.length < 126 ? Buffer.from([b0, 128 | d.length]) : Buffer.from([b0, 254, d.length >> 8, d.length & 255]);
        for (let i = 0; i < d.length; i++) d[i]! ^= m[i & 3]!;
        return Buffer.concat([h, m, d]);
      },
      escreve(d) {
        if (!s.destroyed) s.write(d);
      },
      cru: texto => c.escreve(c.quadro(1, texto)),
      manda: (t, o = {}) => c.cru(JSON.stringify({ t, ...o })),
      fecha: () => s.destroy(),
      todas: <K extends NomeDeRecado>(t: K) => c.recebidas.filter((m): m is De<K> => m.t === t),
      ultima<K extends NomeDeRecado>(t: K) {
        const m = c.todas(t).at(-1);
        if (!m) throw new Error('não chegou: ' + t);
        return m;
      },
      espera: (t, quando = () => true, ms = 3000) =>
        new Promise((r, x) => {
          const ini = Date.now(),
            v = (): void => {
              const m = c.todas(t).find(quando);
              if (m) r(m);
              else if (Date.now() - ini > ms) x(new Error('não chegou: ' + t));
              else setTimeout(v, 15);
            };
          v();
        }),
    };
    s.on('error', erro);
    s.on('close', () => {
      c.fechou = true;
    });
    s.write(
      `GET /ws HTTP/1.1\r\nHost: localhost:${porta}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nOrigin: ${origem}\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${crypto.randomBytes(16).toString('base64')}\r\n\r\n`,
    );
    s.on('data', (d: Buffer) => {
      b = Buffer.concat([b, d]);
      if (!pronto) {
        const i = b.indexOf('\r\n\r\n');
        if (i < 0) return;
        c.status = b.subarray(9, 12).toString();
        pronto = true;
        b = b.subarray(i + 4);
        ok(c);
        if (c.status !== '101') return;
      }
      while (b.length >= 2) {
        let n = b.readUInt8(1) & 127,
          i = 2;
        if (n === 126) {
          if (b.length < 4) return;
          n = b.readUInt16BE(2);
          i = 4;
        } else if (n === 127) {
          if (b.length < 10) return;
          n = Number(b.readBigUInt64BE(2));
          i = 10;
        }
        if (b.length < i + n) return;
        const op = b.readUInt8(0) & 15,
          p = b.subarray(i, i + n);
        b = b.subarray(i + n);
        if (op === 1) {
          const m = JSON.parse(p.toString()) as Recado;
          c.recebidas.push(m);
          aoReceber(m);
        }
        if (op === 9) c.escreve(Buffer.from([138, 128, 0, 0, 0, 0]));
      }
    });
  });
}
