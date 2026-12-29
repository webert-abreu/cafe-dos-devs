// Editor do desafio: cores enquanto digita e execução isolada (iframe sem acesso à página + Worker que é desligado se travar).
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const PAL = new Set('const let var function return if else for while of in new class extends async await try catch finally throw switch case break continue typeof null undefined true false this'.split(' '));
const RE = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g;
export function colore(t) { let out = '', i = 0; for (const m of t.matchAll(RE)) { out += esc(t.slice(i, m.index)); i = m.index + m[0].length; const c = m[1] ? 'co' : m[2] ? 'st' : m[3] ? 'nu' : PAL.has(m[4]) ? 'pa' : t[i] === '(' ? 'fu' : ''; out += c ? `<i class="${c}">${esc(m[0])}</i>` : esc(m[0]); } return out + esc(t.slice(i)); }

export function roda(codigo, d) { // devolve { testes: [{ ok, veio }], erro, saida }
  return new Promise(fim => {
    const marca = crypto.randomUUID(), q = document.createElement('iframe'); q.sandbox = 'allow-scripts'; q.hidden = true;
    const w = `const L=[];const f=v=>{try{return typeof v==='string'?v:v===undefined?'undefined':JSON.stringify(v)}catch{return String(v)}};for(const k of['log','info','warn','error'])console[k]=(...a)=>{if(L.length<40)L.push(a.map(f).join(' ').slice(0,300))};const igual=(a,b)=>{if(Object.is(a,b))return true;if(typeof a!=='object'||typeof b!=='object'||!a||!b||Array.isArray(a)!==Array.isArray(b))return false;const x=Object.keys(a),y=Object.keys(b);return x.length===y.length&&x.every(k=>Object.hasOwn(b,k)&&igual(a[k],b[k]))};
(()=>{let F;try{F=new Function(${JSON.stringify(codigo)}+'\\n;return typeof ${d.fn}==="function"?${d.fn}:null')()}catch(e){return postMessage({erro:e.name+': '+e.message,saida:L})}if(!F)return postMessage({erro:'Não achei a função ${d.fn}.',saida:L});const r=[];for(const [a,e] of ${JSON.stringify(d.testes)}){try{const v=F(...a);r.push({ok:igual(v,e),veio:f(v)})}catch(x){r.push({ok:false,veio:x.name+': '+x.message})}}postMessage({testes:r,saida:L})})()`;
    const acaba = r => { removeEventListener('message', ouve); clearTimeout(lim); q.remove(); fim(r); }, ouve = e => { if (e.source === q.contentWindow && e.data?.marca === marca) acaba(e.data); }, lim = setTimeout(() => acaba({ erro: 'O código demorou demais e foi parado. Algum laço não termina?', saida: [] }), 4000); addEventListener('message', ouve);
    q.srcdoc = `<script>const w=new Worker(URL.createObjectURL(new Blob([${JSON.stringify(w).replace(/</g, '\\u003c')}],{type:'text/javascript'})));const p=o=>parent.postMessage({marca:'${marca}',...o},'*');w.onmessage=e=>p(e.data);w.onerror=e=>p({erro:e.message,saida:[]})<\/script>`; document.body.append(q);
  });
}
export function editor(inicial, aoRodar) {
  const cx = document.createElement('div'), pre = document.createElement('pre'), ta = document.createElement('textarea'); cx.className = 'editor'; pre.ariaHidden = 'true'; ta.spellcheck = false; ta.autocapitalize = 'off'; ta.setAttribute('autocomplete', 'off'); ta.setAttribute('aria-label', 'Seu código'); ta.value = inicial; cx.append(pre, ta);
  const pinta = () => { pre.innerHTML = colore(ta.value) + '\n'; ta.style.height = 'auto'; ta.style.height = Math.max(220, ta.scrollHeight) + 'px'; }, insere = s => { ta.setRangeText(s, ta.selectionStart, ta.selectionEnd, 'end'); pinta(); };
  ta.addEventListener('input', pinta); ta.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); aoRodar(); } else if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); insere('  '); } else if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const a = ta.value.slice(0, ta.selectionStart), rec = /(^|\n)([ \t]*)[^\n]*$/.exec(a)[2]; insere('\n' + rec + (/[{([]\s*$/.test(a) ? '  ' : '')); } }); requestAnimationFrame(pinta);
  return { cx, get valor() { return ta.value; }, set valor(v) { ta.value = v; pinta(); } };
}
