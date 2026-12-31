// A audiência do café: quantas pessoas, quantos minutos e quantas vezes cada anúncio foi visto e aberto.
// São só somas por dia. Nenhum nome, nenhuma conta e nada do que a pessoa escreveu entra aqui.
//
// Hospedagem gratuita apaga os arquivos quando reinicia. Por isso cada vez que o servidor liga ele conta
// numa linha só dele (dia.vez), e quem está no café guarda uma cópia fechada. Na volta as linhas se juntam:
// a mesma linha fica com o maior valor, e linhas diferentes se somam. Nada conta duas vezes.
import { objeto } from './texto.js';
import type { Audiencia, Dia } from './tipos.js';
/** p: pessoas, n: pessoas novas no mês, m: minutos, a: vistas e cliques de cada anúncio */
export interface Linha {
  p: number;
  n: number;
  m: number;
  a: Record<string, [number, number]>;
}
export type Numeros = Record<string, Linha>;
/** Fecha um texto de um jeito que só quem fechou consegue abrir. */
export interface Cofre {
  fecha(t: string): string | null;
  abre(t: string): string | null;
}
const DIAS = 40,
  LINHAS = 100,
  CHAVE = /^\d{4}-\d\d-\d\d\.[a-z0-9]{1,8}$/;
const n = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.min(1e9, Math.round(v)) : 0;
export function criaNumeros(
  tudo: Numeros,
  hoje: () => Dia,
  cofre: Cofre | null = null,
  vez: string = Math.random().toString(36).slice(2, 7) || '0',
) {
  const volta = (d: Dia, k: number): Dia =>
    new Date(Date.parse(d + 'T12:00:00Z') - k * 864e5).toISOString().slice(0, 10);
  const linha = (): Linha => {
    const k = `${hoje()}.${vez}`;
    let l = tudo[k];
    if (!l) {
      l = tudo[k] = { p: 0, n: 0, m: 0, a: {} };
      poda();
    }
    return l;
  };
  function poda(): void {
    const corte = volta(hoje(), DIAS),
      l = Object.keys(tudo).sort();
    l.forEach((k, i) => {
      if (k.slice(0, 10) < corte || i < l.length - LINHAS) delete tudo[k];
    });
  }
  return {
    /** antes: o último dia em que a pessoa veio */
    chegou(antes?: Dia): void {
      const h = hoje();
      if (antes === h) return;
      const l = linha();
      l.p++;
      if ((antes ?? '').slice(0, 7) !== h.slice(0, 7)) l.n++;
    },
    estudou(min: number): void {
      linha().m += min;
    },
    anuncio(id: string, clique: boolean): void {
      const a = (linha().a[id] ??= [0, 0]);
      a[clique ? 1 : 0]++;
    },
    copia: (): string | undefined => cofre?.fecha(JSON.stringify(tudo)) ?? undefined,
    junta(c: string | undefined): boolean {
      let o: unknown = null;
      try {
        o = typeof c === 'string' && c.length < 12000 ? JSON.parse(cofre?.abre(c) ?? 'null') : null;
      } catch {}
      if (!objeto(o)) return false;
      for (const [k, v] of Object.entries(o)) {
        if (!CHAVE.test(k) || !objeto(v)) continue;
        const l = (tudo[k] ??= { p: 0, n: 0, m: 0, a: {} });
        for (const q of ['p', 'n', 'm'] as const) l[q] = Math.max(l[q], n(v[q]));
        for (const [id, x] of Object.entries(objeto(v.a) ? v.a : {}))
          if (/^[a-z0-9-]{2,30}$/.test(id) && Array.isArray(x)) {
            const a = (Object.hasOwn(l.a, id) && l.a[id]) || (l.a[id] = [0, 0]);
            a[0] = Math.max(a[0], n(x[0]));
            a[1] = Math.max(a[1], n(x[1]));
          }
      }
      poda();
      return true;
    },
    resumo(): Audiencia {
      const h = hoje(),
        ini = volta(h, 29),
        dias = new Map<Dia, [number, number]>(),
        an = new Map<string, [number, number]>();
      let mes = 0,
        desde = h;
      for (const [k, v] of Object.entries(tudo)) {
        const d = k.slice(0, 10);
        if (d < desde) desde = d;
        if (d.slice(0, 7) === h.slice(0, 7)) mes += v.n;
        if (d < ini) continue;
        const q = dias.get(d) ?? [0, 0];
        dias.set(d, q);
        q[0] += v.p;
        q[1] += v.m;
        for (const [id, [a, b]] of Object.entries(v.a)) {
          const s = an.get(id) ?? [0, 0];
          an.set(id, s);
          s[0] += a;
          s[1] += b;
        }
      }
      return {
        desde,
        mes,
        dias: Array.from({ length: 30 }, (_, i): Audiencia['dias'][number] => {
          const d = volta(h, 29 - i);
          const [p, m] = dias.get(d) ?? [0, 0];
          return [d, p, Math.round(m)];
        }),
        anuncios: [...an].map(([id, [v, c]]) => ({ id, v, c })),
      };
    },
  };
}
