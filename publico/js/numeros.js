// A audiência do café: quantas pessoas, quantos minutos e quantas vezes cada anúncio foi visto e aberto.
// São só somas por dia. Nenhum nome, nenhuma conta e nada do que a pessoa escreveu entra aqui.
//
// Hospedagem gratuita apaga os arquivos quando reinicia. Por isso cada vez que o servidor liga ele conta
// numa linha só dele (dia.vez), e quem está no café guarda uma cópia fechada. Na volta as linhas se juntam:
// a mesma linha fica com o maior valor, e linhas diferentes se somam. Nada conta duas vezes.
const DIAS = 40, LINHAS = 100, CHAVE = /^\d{4}-\d\d-\d\d\.[a-z0-9]{1,8}$/;
const n = v => Number.isFinite(v) && v > 0 ? Math.min(1e9, Math.round(v)) : 0;
export function criaNumeros(tudo, hoje, cofre = null, vez = Math.random().toString(36).slice(2, 7) || '0') {
  const volta = (d, k) => new Date(Date.parse(d + 'T12:00:00Z') - k * 864e5).toISOString().slice(0, 10);
  const linha = () => { const k = `${hoje()}.${vez}`; if (!tudo[k]) { tudo[k] = { p: 0, n: 0, m: 0, a: {} }; poda(); } return tudo[k]; };
  function poda() { const corte = volta(hoje(), DIAS), l = Object.keys(tudo).sort(); l.forEach((k, i) => { if (k.slice(0, 10) < corte || i < l.length - LINHAS) delete tudo[k]; }); }
  return {
    /** antes: o último dia em que a pessoa veio */
    chegou(antes) { const h = hoje(); if (antes === h) return; const l = linha(); l.p++; if ((antes ?? '').slice(0, 7) !== h.slice(0, 7)) l.n++; },
    estudou(min) { linha().m += min; },
    anuncio(id, clique) { const a = (linha().a[id] ??= [0, 0]); a[clique ? 1 : 0]++; },
    copia: () => cofre?.fecha(JSON.stringify(tudo)) ?? undefined,
    junta(c) {
      let o = null; try { o = typeof c === 'string' && c.length < 12000 ? JSON.parse(cofre?.abre(c) ?? 'null') : null; } catch {} if (!o) return false;
      for (const [k, v] of Object.entries(o)) { if (!CHAVE.test(k)) continue; const l = (tudo[k] ??= { p: 0, n: 0, m: 0, a: {} }); for (const q of ['p', 'n', 'm']) l[q] = Math.max(l[q], n(v[q])); for (const [id, x] of Object.entries(v.a ?? {})) if (/^[a-z0-9-]{2,30}$/.test(id)) { const a = Object.hasOwn(l.a, id) ? l.a[id] : (l.a[id] = [0, 0]); a[0] = Math.max(a[0], n(x[0])); a[1] = Math.max(a[1], n(x[1])); } }
      poda(); return true;
    },
    resumo() {
      const h = hoje(), ini = volta(h, 29), dias = {}, an = {}; let mes = 0, desde = h;
      for (const [k, v] of Object.entries(tudo)) { const d = k.slice(0, 10); if (d < desde) desde = d; if (d.slice(0, 7) === h.slice(0, 7)) mes += v.n; if (d < ini) continue; const q = (dias[d] ??= [0, 0]); q[0] += v.p; q[1] += v.m; for (const [id, [a, b]] of Object.entries(v.a)) { const s = (an[id] ??= [0, 0]); s[0] += a; s[1] += b; } }
      return { desde, mes, dias: Array.from({ length: 30 }, (_, i) => { const d = volta(h, 29 - i); return [d, dias[d]?.[0] ?? 0, Math.round(dias[d]?.[1] ?? 0)]; }), anuncios: Object.entries(an).map(([id, [v, c]]) => ({ id, v, c })) };
    },
  };
}
