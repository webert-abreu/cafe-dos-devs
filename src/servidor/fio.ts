// WebSocket (RFC 6455), só o necessário. Tudo aqui tem limite: o outro lado pode ser qualquer programa.
import type { Duplex } from 'node:stream';
import { criaFreio } from './freio.js';

const PEDACOS = 64, // em quantos pedaços uma mensagem pode vir
  ENTRADA = 131072,
  SAIDA = 1 << 20;
export class Fio {
  /** O maior tamanho de uma mensagem. A primeira pode trazer a cópia do progresso; depois ele diminui. */
  max = 60000;
  /** Respondeu desde a última pergunta. */
  vivo = true;
  private aberto = true;
  private acabou = false;
  private b: Buffer = Buffer.alloc(0);
  private partes: Buffer[] = [];
  private tamanho = 0;
  private lendo = false;
  private readonly freio = criaFreio(60, 200); // quadros por segundo, contando os vazios e os pings

  constructor(
    private readonly s: Duplex,
    private readonly aoTexto: (t: string) => void,
    aoFechar: () => void,
  ) {
    s.on('data', (d: Buffer) => {
      if (!this.aberto) return;
      this.b = this.b.length ? Buffer.concat([this.b, d]) : d;
      if (this.b.length > ENTRADA) return this.fecha(1009);
      this.le();
    });
    s.on('end', () => s.destroy());
    s.on('error', () => s.destroy());
    s.on('close', () => {
      if (this.acabou) return;
      this.acabou = true;
      this.aberto = false;
      aoFechar();
    });
  }
  private le(): void {
    while (this.aberto && this.b.length >= 2) {
      const b0 = this.b.readUInt8(0),
        b1 = this.b.readUInt8(1),
        op = b0 & 15,
        fim = (b0 & 128) !== 0;
      let n = b1 & 127,
        i = 2;
      if (!(b1 & 128) || b0 & 0x70) return this.fecha(1002);
      if (op >= 8 && (!fim || n > 125)) return this.fecha(1002); // controle é sempre curto e inteiro
      if (n === 126) {
        if (this.b.length < 4) return;
        n = this.b.readUInt16BE(2);
        i = 4;
      } else if (n === 127) return this.fecha(1009);
      if (n > this.max) return this.fecha(1009);
      if (this.b.length < i + 4 + n) return;
      if (!this.freio.pode('')) return this.fecha(1008);
      const mascara = this.b.readUInt32BE(i),
        d = Buffer.from(this.b.subarray(i + 4, i + 4 + n));
      for (let k = 0; k < n; k++) d[k]! ^= (mascara >>> (24 - 8 * (k & 3))) & 255;
      this.b = this.b.subarray(i + 4 + n);
      this.vivo = true;
      if (op === 8) return this.fecha(1000);
      if (op === 9) this.quadro(10, d);
      else if (op === 1 || op === 0) {
        if ((op === 1) === this.lendo) return this.fecha(1002);
        this.lendo = true;
        this.tamanho += n;
        if (this.partes.push(d) > PEDACOS || this.tamanho > this.max) return this.fecha(1009);
        if (fim) {
          const t = Buffer.concat(this.partes).toString('utf8');
          this.partes = [];
          this.tamanho = 0;
          this.lendo = false;
          this.aoTexto(t);
        }
      } else if (op !== 10) return this.fecha(1003);
    }
  }
  private quadro(op: number, d: Buffer): void {
    if (!this.aberto || this.s.destroyed) return;
    if (this.s.writableLength > SAIDA) {
      this.s.destroy(); // o outro lado parou de ler
      return;
    }
    const n = d.length,
      c = Buffer.alloc(n < 126 ? 2 : n < 65536 ? 4 : 10);
    c[0] = 128 | op;
    if (n < 126) c[1] = n;
    else if (n < 65536) {
      c[1] = 126;
      c.writeUInt16BE(n, 2);
    } else {
      c[1] = 127;
      c.writeUInt32BE(n, 6);
    }
    this.s.write(Buffer.concat([c, d]));
  }
  manda(o: object): void {
    this.quadro(1, Buffer.from(JSON.stringify(o)));
  }
  /** Pergunta se ainda tem alguém aí. Sem resposta desde a última vez, desliga. */
  pergunta(): void {
    if (!this.vivo) {
      this.s.destroy();
      return;
    }
    this.vivo = false;
    this.quadro(9, Buffer.alloc(0));
  }
  fecha(cod = 1000): void {
    if (!this.aberto) return;
    this.quadro(8, Buffer.from([cod >> 8, cod & 255]));
    this.aberto = false;
    this.b = Buffer.alloc(0);
    this.partes = [];
    this.s.end();
    setTimeout(() => this.s.destroy(), 1500).unref();
  }
}
