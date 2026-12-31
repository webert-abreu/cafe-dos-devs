// Editor do desafio: cores enquanto digita e execução isolada (iframe sem acesso à página + Worker que é desligado se travar).
import { desenho, h, type Desenho } from './base.js';
import { objeto } from './texto.js';
import type { Desafio } from './desafios.js';
const esc = (s: string): string => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c] ?? c);
const PAL = new Set(
  'const let var function return if else for while of in new class extends async await try catch finally throw switch case break continue typeof null undefined true false this'.split(
    ' ',
  ),
);
const RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g;
export function colore(t: string): Desenho {
  let out = '',
    i = 0;
  for (const m of t.matchAll(RE)) {
    out += esc(t.slice(i, m.index));
    i = m.index + m[0].length;
    const c = m[1] ? 'co' : m[2] ? 'st' : m[3] ? 'nu' : PAL.has(m[4] ?? '') ? 'pa' : t[i] === '(' ? 'fu' : '';
    out += c ? `<i class="${c}">${esc(m[0])}</i>` : esc(m[0]);
  }
  return desenho(out + esc(t.slice(i)));
}

export interface Resultado {
  testes?: { ok: boolean; veio: string }[];
  erro?: string;
  saida: string[];
}
/** O que volta da caixa vem de código qualquer: confere o formato antes de usar. */
function leResultado(v: unknown): Resultado {
  if (!objeto(v)) return { erro: 'O código parou no meio.', saida: [] };
  const texto = (x: unknown): string => String(typeof x === 'string' ? x : '').slice(0, 600),
    r: Resultado = { saida: Array.isArray(v.saida) ? v.saida.slice(0, 40).map(texto) : [] };
  if (typeof v.erro === 'string') r.erro = texto(v.erro);
  else if (Array.isArray(v.testes))
    r.testes = v.testes
      .slice(0, 40)
      .map((x: unknown) => ({ ok: objeto(x) && x.ok === true, veio: objeto(x) ? texto(x.veio) : '' }));
  else r.erro = 'O código parou no meio.';
  return r;
}
/** Roda o código da pessoa em caixa.html: um iframe sem acesso à página, à conta e à rede. */
export function roda(codigo: string, d: Desafio): Promise<Resultado> {
  return new Promise(fim => {
    const marca = crypto.randomUUID(),
      q = h('iframe', { src: 'caixa.html', hidden: true, title: 'Execução do código' });
    q.setAttribute('sandbox', 'allow-scripts');
    const acaba = (r: Resultado): void => {
        removeEventListener('message', ouve);
        clearTimeout(lim);
        q.remove();
        fim(r);
      },
      ouve = (e: MessageEvent<unknown>): void => {
        if (e.source !== q.contentWindow || !objeto(e.data)) return;
        if (e.data.pronta === true) q.contentWindow?.postMessage({ marca, codigo, fn: d.fn, testes: d.testes }, '*');
        else if (e.data.marca === marca) acaba(leResultado(e.data));
      },
      lim = setTimeout(
        () => acaba({ erro: 'O código demorou demais e foi parado. Algum laço não termina?', saida: [] }),
        5000,
      );
    addEventListener('message', ouve);
    document.body.append(q);
  });
}
export function editor(inicial: string, aoRodar: () => void) {
  const cx = document.createElement('div'),
    pre = document.createElement('pre'),
    ta = document.createElement('textarea');
  cx.className = 'editor';
  pre.ariaHidden = 'true';
  ta.spellcheck = false;
  ta.autocapitalize = 'off';
  ta.setAttribute('autocomplete', 'off');
  ta.setAttribute('aria-label', 'Seu código');
  ta.value = inicial;
  cx.append(pre, ta);
  const pinta = () => {
      pre.innerHTML = colore(ta.value + '\n');
      ta.style.height = 'auto';
      ta.style.height = Math.max(220, ta.scrollHeight) + 'px';
    },
    insere = (s: string): void => {
      ta.setRangeText(s, ta.selectionStart, ta.selectionEnd, 'end');
      pinta();
    };
  ta.addEventListener('input', pinta);
  ta.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      aoRodar();
    } else if (e.key === 'Tab' && !e.shiftKey) {
      e.preventDefault();
      insere('  ');
    } else if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      const a = ta.value.slice(0, ta.selectionStart),
        rec = /(^|\n)([ \t]*)[^\n]*$/.exec(a)?.[2] ?? '';
      insere('\n' + rec + (/[{([]\s*$/.test(a) ? '  ' : ''));
    }
  });
  requestAnimationFrame(pinta);
  return {
    cx,
    get valor() {
      return ta.value;
    },
    set valor(v: string) {
      ta.value = v;
      pinta();
    },
  };
}
