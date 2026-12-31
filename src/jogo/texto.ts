// Conferências pequenas para tudo o que vem de fora: mensagens, links e resultados.
export type Bruto = Record<string, unknown>;
export const objeto = (v: unknown): v is Bruto => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Texto de gente: sem caractere invisível, sem espaço sobrando e com tamanho máximo. O que não é texto vira vazio. */
export const limpa = (v: unknown, max: number): string =>
  typeof v !== 'string'
    ? ''
    : v
        .slice(0, max * 8)
        .normalize('NFC')
        .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, max);
/** O valor guardado ainda tem o formato do modelo? Versões antigas do jogo guardavam outras coisas com o mesmo nome. */
export const parecido = (v: unknown, modelo: unknown): boolean =>
  modelo === null ||
  (Array.isArray(modelo)
    ? Array.isArray(v)
    : objeto(modelo)
      ? objeto(v) && Object.entries(modelo).every(([k, m]) => parecido(v[k], m))
      : typeof v === typeof modelo);
