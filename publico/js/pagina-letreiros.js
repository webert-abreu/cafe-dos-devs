// A página para quem quer anunciar: a pessoa escreve a marca e vê os telões acesos numa foto da cidade.
import { CONTATO, LUGARES, clara, daPrevia, desenhaAnuncio, paraPrevia } from './letreiros.js';
import { $, h, ico } from './base.js';
import { SERVIDOR } from './endereco.js';
import { CANTOS, FOTO } from './vitrine.js';

const casa = /\/anuncie$/.test(location.pathname) ? location.origin : SERVIDOR, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches; $('#volta').href = casa + '/';
const inicio = daPrevia(new URLSearchParams(location.search).get('previa')); if (inicio) { $('#marca').value = inicio.marca; $('#frase').value = inicio.frase; $('#cor').value = inicio.cor; $('#site').value = inicio.site; }
let logo = null, desde = performance.now(), foco = 'principal';
const dominio = () => $('#site').value.trim().replace(/^https?:\/\//i, '').replace(/[/?#].*$/, '').toLowerCase();
const anuncio = () => ({ id: 'previa', previa: true, marca: $('#marca').value.trim() || 'Sua marca', frase: $('#frase').value.trim() || 'Hospedagem para o seu próximo deploy', cor: $('#cor').value, site: dominio() });

// ---------- os telões em cima da foto ----------
/** Leva o retângulo w × h para quatro cantos quaisquer da foto (transformação de perspectiva). */
function encaixa(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const a = x1 - x2, b = x3 - x2, c = x0 - x1 + x2 - x3, d = y1 - y2, e = y3 - y2, f = y0 - y1 + y2 - y3, k = a * e - b * d, g = (c * e - b * f) / k, i = (a * f - c * d) / k;
  return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + i * x3) / h, (y3 - y0 + i * y3) / h, 0, i / h, 0, 0, 1, 0, x0, y0, 0, 1].map(v => +v.toFixed(8)).join()})`;
}
const palco = $('#palco'), telas = CANTOS.map(({ lugar, cantos }) => { const [w, h2] = lugar === 'vertical' ? [256, 512] : [640, 328], c = h('canvas', { width: w, height: h2, 'aria-hidden': 'true' }); c.style.transform = encaixa(w, h2, cantos); palco.append(c); return { lugar, c, meio: [0, 1].map(k => cantos.reduce((s, p) => s + p[k], 0) / 4), larg: cantos[1][0] - cantos[0][0] }; });
function enquadra() { // aproxima o telão escolhido sem mostrar a borda da foto
  const { clientWidth: L, clientHeight: A } = $('#vitrine'), t = telas.find(t => t.lugar === foco) ?? telas[0], cobre = Math.max(L / FOTO[0], A / FOTO[1]), k = Math.max(cobre, Math.min(L * (L < 700 ? .56 : .24), 300) / t.larg * (foco === 'vertical' ? .55 : 1)), prende = (v, tam, foto) => Math.min(0, Math.max(tam - foto * k, v));
  palco.style.transform = `translate(${prende(L / 2 - t.meio[0] * k, L, FOTO[0])}px, ${prende(A * .46 - t.meio[1] * k, A, FOTO[1])}px) scale(${k})`;
}
function pinta(agora = performance.now()) { const a = anuncio(), t = calmo ? 9 : (agora - desde) / 1000 % 9 + .02; for (const { c } of telas) { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); desenhaAnuncio(g, c.width, c.height, a, t, logo); } const p = $('#lugares .pausa'); if (p) { p.style.setProperty('--c', a.cor); p.style.setProperty('--t', clara(a.cor) ? '#1c100a' : '#fff'); p.querySelector('b').textContent = a.marca; p.querySelector('p').textContent = a.frase; } }

// ---------- formulário ----------
const link = () => `${casa}/?previa=${paraPrevia(anuncio())}&hora=21`, muda = () => { if ((performance.now() - desde) / 1000 % 9 < 1) desde -= 1500; atualiza(); };
const aoVivo = h('a', { className: 'principal', target: '_blank' }, ico('rua'), 'Ver na cidade ao vivo'), quero = h('a', { className: 'leve', target: '_blank', rel: 'noopener' }, 'Quero anunciar'), copia = h('button', { type: 'button', className: 'link', onclick: async () => { try { await navigator.clipboard.writeText(link()); $('#recado').textContent = 'Link copiado. Quem abrir vê a sua marca na cidade.'; } catch { $('#recado').textContent = link(); } } }, 'Copiar link da prévia'); $('#envia').append(aoVivo, quero, copia);
function pedido() {
  const a = anuncio(), texto = `Quero anunciar no Café dos Devs.\n\nMarca: ${a.marca}\nFrase: ${a.frase}\nCor: ${a.cor}\nSite: ${a.site || '(preencher)'}\nPrévia: ${link()}`;
  if (CONTATO.whatsapp) return `https://wa.me/${CONTATO.whatsapp}?` + new URLSearchParams({ text: texto }); if (CONTATO.email) return `mailto:${CONTATO.email}?subject=${encodeURIComponent('Anúncio no Café dos Devs')}&body=${encodeURIComponent(texto)}`;
  return `https://github.com/${CONTATO.github}/issues/new?` + new URLSearchParams({ title: `Anúncio: ${a.marca}`, body: texto + '\n\nEste pedido é público. Não coloque telefone nem outros dados pessoais.' });
}
function atualiza() { aoVivo.href = link(); quero.href = pedido(); $('#recado').textContent = !CONTATO.whatsapp && !CONTATO.email ? '"Quero anunciar" abre um pedido público no GitHub, já preenchido.' : ''; pinta(); }
$('#monta').addEventListener('input', e => { if (e.target.id !== 'logo') muda(); }); $('#monta').onsubmit = e => { e.preventDefault(); aoVivo.click(); };
$('#logo').onchange = e => { const f = e.target.files[0]; if (!f) { logo = null; return pinta(); } const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { logo = i; pinta(); URL.revokeObjectURL(u); }; i.onerror = () => { $('#recado').textContent = 'Não consegui abrir essa imagem. Tente PNG, WebP ou SVG.'; URL.revokeObjectURL(u); }; i.src = u; };
$('#lugares').append(...Object.entries(LUGARES).map(([id, l]) => h('li', {}, h('h3', {}, l.nome), h('p', {}, l.nota), id === 'pausa' ? h('aside', { className: 'pausa' }, h('small', {}, 'Publicidade'), h('b'), h('p')) : h('button', { type: 'button', className: 'leve', onclick: () => { foco = id; enquadra(); $('#vitrine').scrollIntoView({ behavior: calmo ? 'auto' : 'smooth', block: 'nearest' }); } }, 'Ver na foto'))));

atualiza(); enquadra(); addEventListener('resize', enquadra); document.fonts?.ready.then(() => pinta()); Promise.all(['700 60px Lexend', '500 30px Lexend'].map(f => document.fonts?.load(f))).then(() => pinta()).catch(() => {});
if (!calmo) setInterval(() => { if (!document.hidden) pinta(); }, 60);
