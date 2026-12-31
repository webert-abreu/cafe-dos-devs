// A página de um perfil compartilhado. Os dados vêm no próprio link, e o servidor confere a assinatura antes de entregar.
import { cracha, daLista } from './cracha.js';
import { $, h, ico } from './base.js';
import type { Cracha } from './tipos.js';
const lugar = $('#cartao');
let d: Cracha | null = null;
try {
  const lido: unknown = JSON.parse($('#dados').textContent ?? '');
  if (Array.isArray(lido)) d = daLista(lido);
} catch {}
if (d)
  lugar.append(
    h('h1', {}, `${d.nome} estuda no Café dos Devs`),
    cracha(d),
    h(
      'div',
      { className: 'botoes' },
      h('a', { className: 'principal', href: './' }, ico('xicara'), 'Entrar no café'),
      h(
        'a',
        { className: 'leve', href: `https://github.com/${d.nome}`, rel: 'noopener' },
        ico('github'),
        'Ver no GitHub',
      ),
    ),
    h(
      'small',
      {},
      `Retrato de ${d.dia.split('-').reverse().join('/')}. Um café virtual e gratuito para estudar programação e IA com outras pessoas.`,
    ),
  );
else
  lugar.append(
    h('h1', {}, 'Esse link não abriu'),
    h('p', {}, 'O endereço está incompleto ou não vale mais. Peça um novo para quem mandou, ou venha conhecer o café.'),
    h('div', { className: 'botoes' }, h('a', { className: 'principal', href: './' }, ico('xicara'), 'Entrar no café')),
  );
