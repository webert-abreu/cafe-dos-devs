/** Quantas vezes cada um pode: "cabe" de uma vez e depois "porSeg" por segundo. Guarda no máximo 5.000 nomes. */
export function criaFreio(porSeg: number, cabe: number) {
  const quem = new Map<string, { f: number; t: number }>();
  return {
    pode(nome: string): boolean {
      const t = Date.now(),
        v = quem.get(nome) ?? { f: cabe, t };
      v.f = Math.min(cabe, v.f + ((t - v.t) / 1000) * porSeg);
      v.t = t;
      quem.delete(nome); // volta para o fim da fila: os mais antigos saem primeiro
      quem.set(nome, v);
      if (quem.size > 5000)
        for (const k of quem.keys())
          if (quem.size > 4000) quem.delete(k);
          else break;
      if (v.f < 1) return false;
      v.f--;
      return true;
    },
  };
}
