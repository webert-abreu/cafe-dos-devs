// Os cabeçalhos que dizem ao navegador o que cada página pode fazer.
// A regra principal (de onde vêm os scripts, as imagens e as conexões) está dentro de cada HTML, porque assim
// ela vale também no GitHub Pages. Aqui entra o que só funciona como cabeçalho.
export const HTML = 'text/html; charset=utf-8';
export function cabecalhosDe(caminho: string, https: boolean): Record<string, string> {
  const c: Record<string, string> = {
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    ...(https && { 'strict-transport-security': 'max-age=31536000' }),
  };
  if (!caminho.endsWith('.html')) return c;
  // a caixa onde roda o código dos desafios fica isolada até de nós mesmos
  const caixa = caminho === '/caixa.html';
  return {
    ...c,
    'x-frame-options': 'SAMEORIGIN',
    'content-security-policy': `frame-ancestors 'self'${caixa ? '; sandbox allow-scripts' : ''}`,
    'cross-origin-opener-policy': 'same-origin',
    'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  };
}
