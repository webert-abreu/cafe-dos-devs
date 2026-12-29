// O jogo: junta a cafeteria, as pessoas, a rede e a interface.
import * as THREE from 'three';
import { ASSENTOS, ENTRADA, MESAS, TAPETES, ZONAS, tapeteEm } from './planta.js';
import { livre, noCaminho, rota } from './caminho.js';
import { CARDAPIO, TEMAS, arrumaAvatar, sorteiaAvatar } from './regras.js';
import { criaCena } from './cena.js';
import { Molde, cone, esf } from './modelos.js';
import { Pessoa, geoPet, geoXicara, pele } from './pessoas.js';
import { conecta, guarda, temServidor } from './rede.js';
import { criaMusica, som } from './musica.js';
import { $, avisa, criaPaineis, criador, graos, h, ico } from './interface.js';

const PI = Math.PI, VEL = 3.1, toque = matchMedia('(pointer: coarse)').matches, digitando = () => /INPUT|TEXTAREA/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range';
const suave = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };
const J = { perfil: null, casa: { min: 0 }, placar: [], mural: [], bonus: null, toque, aoFechar() { previa(null); }, chave: () => guarda.le('chave', '') };
const gente = new Map(); let C, net, eu = null, caminho = null, depois = null, paineis, roda = null, proximaZona = null, seta;

// ---------- quem está na sala ----------
class Alguem {
  constructor(d) {
    Object.assign(this, { id: d.id, nome: d.nome, av: d.av, usa: d.usa, n: d.n, x: d.x, z: d.z, r: d.r, s: d.s, foco: d.foco, alvo: null, vel: 0, eu: d.id === eu?.id });
    this.p = new Pessoa(d.av, d.usa); C.cena.add(this.p.raiz); this.p.raiz.position.set(d.x, 0, d.z); this.p.raiz.rotation.y = d.r; if (d.s >= 0) { this.p.sentaEm(ASSENTOS[d.s]); this.p.senta = 1; } if (d.xic) this.p.daXicara(d.xic); this.p.mostraNote(!!d.foco && d.s >= 0); this.pet();
    this.el = h('div', { className: 'nome' }); this.fala = h('p', { hidden: true }); this.st = h('small'); this.b = h('b'); this.el.append(this.fala, this.b); $('#nomes').append(this.el); this.rotulo(); this.passo = 0;
  }
  rotulo() { this.b.replaceChildren(this.nome, h('em', {}, `${this.n}`), this.foco ? this.st : ''); this.el.classList.toggle('eu', this === eu); if (this.foco) { this.st.className = this.foco.tema; this.st.textContent = { prog: 'código', ia: 'IA', livre: 'foco' }[this.foco.tema]; } }
  pet() { const t = this.usa.pet; if (this.bicho) { this.bicho.removeFromParent(); this.bicho.geometry.dispose(); this.bicho = null; } if (t) { this.bicho = new THREE.Mesh(geoPet(t), pele); this.bicho.castShadow = true; this.bicho.position.set(this.x - Math.sin(this.r) * .8, 0, this.z - Math.cos(this.r) * .8); C.cena.add(this.bicho); } }
  veste(av, usa) { this.av = av; this.usa = usa; this.p.veste(av, usa); this.pet(); }
  diz(t) { this.fala.textContent = t; this.fala.hidden = true; void this.fala.offsetWidth; this.fala.hidden = false; clearTimeout(this.cala); this.cala = setTimeout(() => { this.fala.hidden = true; }, Math.min(9000, 2800 + t.length * 60)); }
  anda(dt, t) {
    if (this !== eu && this.alvo && this.s < 0) { const dx = this.alvo[0] - this.x, dz = this.alvo[1] - this.z, d = Math.hypot(dx, dz), v = d > 3 ? 1e3 : Math.min(d * 9, VEL * 1.25); if (d > .01) { const k = Math.min(1, v * dt / d); this.x += dx * k; this.z += dz * k; } this.vel += ((d > .03 ? Math.min(v, VEL) : 0) - this.vel) * Math.min(1, dt * 10); this.r = suave(this.r, this.alvo[2], Math.min(1, dt * 12)); }
    const R = this.p.raiz, k = Math.min(1, dt * (this.s >= 0 ? 10 : 30)); R.position.x += (this.x - R.position.x) * k; R.position.z += (this.z - R.position.z) * k; R.rotation.y = suave(R.rotation.y, this.r, Math.min(1, dt * 14)); this.p.anima(dt, t, this.s >= 0 ? 0 : this.vel);
    if (this.bicho) { const b = this.bicho.position, sent = this.s >= 0, ax = sent ? ASSENTOS[this.s].sai[0] : this.x, az = sent ? ASSENTOS[this.s].sai[1] : this.z, dx = ax - b.x, dz = az - b.z, d = Math.hypot(dx, dz), perto = sent ? .1 : .75; if (d > 4) b.set(ax, 0, az); if (d > perto) { const q = Math.min(1, dt * 4.2 * (d - perto) / d); b.x += dx * q; b.z += dz * q; this.bicho.rotation.y = suave(this.bicho.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 9)); this.pula = 1; } else this.pula = Math.max(0, (this.pula || 0) - dt * 4); b.y = Math.abs(Math.sin(t * 11)) * .09 * (this.pula || 0) + (this.usa.pet === 'fantasma' ? .14 + Math.sin(t * 2.4) * .06 : 0); this.bicho.rotation.z = Math.sin(t * 11) * .06 * (this.pula || 0); }
    const ra = this.usa.rastro; if (ra && this.vel > 1 && this.s < 0 && (this.passo -= dt) < 0) { this.passo = ra === 'vapor' ? .1 : .2; const f = ra === 'vapor' ? 'vapor' : ra === 'coracoes' ? 'coracao' : 'c' + (Math.random() * 4 | 0); C.solta(f, this.x - Math.sin(this.r) * .3 + Math.random() * .2 - .1, .3, this.z - Math.cos(this.r) * .3 + Math.random() * .2 - .1, { vy: .55, vida: 1.2, s: ra === 'vapor' ? .42 : .26, cresce: ra === 'vapor' ? 1 : 0 }); }
    const alto = (this.s >= 0 ? 1.62 + this.p.alt() : 1.72) + (this.usa.chapeu ? .28 : 0), [x, y, ok] = C.naTela(R.position.x, alto, R.position.z); this.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; this.el.style.visibility = ok ? '' : 'hidden';
  }
  fim() { clearTimeout(this.cala); this.p.fim(); this.bicho?.removeFromParent(); this.el.remove(); }
}

// ---------- andar ----------
let ultimoEnvio = 0, sujo = false;
function levanta() { if (eu.s < 0) return; const s = ASSENTOS[eu.s]; eu.s = -1; [eu.x, eu.z] = s.sai; eu.p.sentaEm(null); net.manda('levantar'); mudaAcoes(); }
function vaiPara(x, z, fim) { levanta(); const r = rota(eu.x, eu.z, x, z); if (!r) return; caminho = { r, d: 0 }; depois = fim ?? null; }
const vaiZona = z => vaiPara(z.x, z.z, () => { olha(z.alvo[0], z.alvo[2]); if (z.id !== 'roda' || !roda) paineis.abre(z.id); });
const olha = (x, z) => { eu.r = Math.atan2(x - eu.x, z - eu.z); sujo = true; };
function sentaPerto(i) { const a = ASSENTOS[i]; if ([...gente.values()].some(g => g.s === i)) return avisa('Esse lugar já está ocupado.'); vaiPara(...a.sai, () => net.manda('sentar', { s: i })); }
function cadeiraLivre() { const o = new Set([...gente.values()].map(g => g.s)), q = [...gente.values()].filter(g => g !== eu && g.foco).map(g => ASSENTOS[g.s]?.mesa); let m = -1, d = 1e9; ASSENTOS.forEach((a, i) => { if (o.has(i)) return; const k = Math.hypot(a.x - eu.x, a.z - eu.z) - (q.includes(a.mesa) ? 6 : 0); if (k < d) { d = k; m = i; } }); return m; }
const teclas = new Set();
function move(dt) {
  let dx = 0, dz = 0; if (!digitando()) { if (teclas.has('w') || teclas.has('arrowup')) dz--; if (teclas.has('s') || teclas.has('arrowdown')) dz++; if (teclas.has('a') || teclas.has('arrowleft')) dx--; if (teclas.has('d') || teclas.has('arrowright')) dx++; }
  let andou = false;
  if (dx || dz) { if (eu.s >= 0) levanta(); caminho = depois = null; const y = C.cam.yaw, L = Math.hypot(dx, dz), vx = (dx * Math.cos(y) + dz * Math.sin(y)) / L, vz = (-dx * Math.sin(y) + dz * Math.cos(y)) / L, p = VEL * dt; if (livre(eu.x + vx * p, eu.z + vz * p)) { eu.x += vx * p; eu.z += vz * p; andou = true; } else if (livre(eu.x + vx * p, eu.z)) { eu.x += vx * p; andou = Math.abs(vx) > .2; } else if (livre(eu.x, eu.z + vz * p)) { eu.z += vz * p; andou = Math.abs(vz) > .2; } eu.r = Math.atan2(vx, vz); sujo = true; }
  else if (caminho) { caminho.d += VEL * dt; const [x, z, r] = noCaminho(caminho.r, caminho.d); eu.x = x; eu.z = z; eu.r = r; andou = sujo = true; if (caminho.d >= caminho.r.total) { caminho = null; const f = depois; depois = null; f?.(); } }
  const quer = andou ? VEL : 0; eu.vel += (quer - eu.vel) * Math.min(1, dt * 14); const t = performance.now(); if (sujo && t - ultimoEnvio > 95 && eu.s < 0) { ultimoEnvio = t; if (!andou) sujo = false; net.manda('p', { x: eu.x, z: eu.z, r: eu.r, a: andou ? 1 : 0 }); }
}

// ---------- mensagens da cafeteria ----------
const M = {
  bemvindo(m) {
    for (const g of gente.values()) g.fim(); gente.clear(); eu = null; if (m.chave) guarda.poe('chave', m.chave); guarda.poe('nome', m.eu.nome); guarda.poe('av', m.eu.av); prev?.fim(); prev = null;
    Object.assign(J, { perfil: m.perfil, casa: m.casa, placar: m.placar, mural: m.mural, bonus: null }); eu = { id: m.eu.id }; eu = new Alguem(m.eu); gente.set(eu.id, eu); eu.rotulo(); for (const g of m.gente) if (g.id !== eu.id) gente.set(g.id, new Alguem(g));
    $('#linhas').replaceChildren(); m.conversa.forEach(linha); $('#entrada').hidden = true; $('#hud').hidden = false; $('#rede').hidden = true; modo = 'jogo'; C.cam.quer = innerWidth < innerHeight ? 17 : 15.5; C.mural(J.mural); C.placar(J.placar, J.casa); mudaRoda(m.roda); hud(); mudaAcoes(); if (!m.perfil.total && !m.perfil.checkin && !guarda.le('viu')) { guarda.poe('viu', 1); paineis.abre('ajuda'); }
  },
  erro(m) { if (modo === 'jogo') { $('#rede').textContent = m.m + ' Recarregue para entrar de novo.'; $('#rede').hidden = false; return; } const e = $('#erro'); e.textContent = m.m; e.hidden = false; $('#entrar').disabled = false; if (m.codigo) guarda.poe('chave', ''); },
  apagado() { for (const k of ['chave', 'nome', 'av', 'solo']) localStorage.removeItem('cafe:' + k); location.reload(); },
  entrou(m) { gente.get(m.p.id)?.fim(); gente.set(m.p.id, new Alguem(m.p)); som.toca('clique'); hud(); }, saiu(m) { gente.get(m.id)?.fim(); gente.delete(m.id); hud(); },
  ps(m) { for (const [id, x, z, r] of m.l) { const g = gente.get(id); if (g && g !== eu) g.alvo = [x, z, r]; } },
  sentou(m) { const g = gente.get(m.id); if (!g) return; const a = ASSENTOS[m.s]; Object.assign(g, { s: m.s, x: a.x, z: a.z, r: a.r, vel: 0, alvo: null }); g.p.sentaEm(a); if (g === eu) { caminho = depois = null; mudaAcoes(); hud(); if (!eu.foco && J.perfil.checkin) paineis.abre('estudar'); } },
  levantou(m) { const g = gente.get(m.id); if (!g || g === eu) return; g.s = -1; g.x = m.x; g.z = m.z; g.alvo = null; g.p.sentaEm(null); },
  foco(m) { const g = gente.get(m.id); if (!g) return; g.foco = m.foco; g.p.mostraNote(!!m.foco && g.s >= 0); g.rotulo(); if (g === eu) { mudaAcoes(); hud(); if (m.foco) som.toca('sino'); } },
  fimfoco(m) { if (m.motivo === 'tempo') { som.toca('sino'); C.festa(eu.x, 1.6, eu.z); } if (m.min >= 1 || m.cheio) paineis.fimfoco(m); },
  chat(m) { linha(m); const g = gente.get(m.id); g?.diz(m.m); if (g && g !== eu) som.toca('clique'); }, aviso: m => avisa(m.m),
  emote(m) { gente.get(m.id)?.p.emote(m.e); }, checkin(m) { const g = gente.get(m.id); if (!g) return; C.festa(g.x, 1.6, g.z, 22, ['grao', 'estrela', 'f1']); if (g !== eu) avisa(`${g.nome} fez check-in: ${m.seq} ${m.seq === 1 ? 'dia' : 'dias'}`); },
  festa(m) { const g = gente.get(m.id); if (!g) return; g.n = m.n; g.rotulo(); C.festa(g.x, 1.7, g.z, 34); }, subiu(m) { som.toca('nivel'); avisa(`Nível ${m.n}! Agora você é ${m.titulo}`); },
  ganhou(m) { som.toca('moeda'); avisa(m.por, h('em', {}, m.xp ? `+${m.xp} XP` : ''), m.graos ? graos('+' + m.graos) : ''); }, perfil(m) { J.perfil = m.p; hud(); paineis.atualiza(); },
  casa(m) { J.casa = m.casa; J.placar = m.placar; C.placar(J.placar, J.casa); paineis.atualiza(); }, metacasa() { avisa('A cafeteria bateu a meta do dia!'); for (const m of MESAS) C.festa(m.x, 1.8, m.z, 20); },
  mural(m) { J.mural = m.mural; C.mural(J.mural); paineis.atualiza(); }, licao(m) { J.aoLicao?.(m); }, bonus(m) { J.bonus = m.bonus; },
  visual(m) { const g = gente.get(m.id); g?.veste(m.av, m.usa); if (g === eu) guarda.poe('av', m.av); }, preparo(m) { barista.fila.push(m); }, xic(m) { const g = gente.get(m.id); if (g) voa(g, m.i); },
  roda: m => mudaRoda(m.r), votos(m) { for (const [id, t] of m.v) { const g = gente.get(id); if (!g) continue; if (t === m.certa) { C.festa(g.x, 1.6, g.z, 14); g.p.emote('dancar'); } } const v = m.v.find(x => x[0] === eu.id); if (v) som.toca(v[1] === m.certa ? 'certo' : 'errado'); },
};
function linha(m) { const l = $('#linhas'), p = h('p', { className: m.aviso ? 'a' : '' }); if (m.aviso) { p.textContent = m.m; /* avisos seguidos viram um só */ const u = l.lastElementChild; if (u?.className === 'a') u.remove(); } else p.append(h('b', {}, m.nome), ' ' + m.m); l.append(p); while (l.childElementCount > 40) l.firstChild.remove(); l.scrollTop = 1e6; }

// ---------- barista e xícaras ----------
const barista = { p: null, fila: [], x: -.4, z: -7.1, alvo: null, faz: 0, t: 0 }, voando = [];
function animaBarista(dt, t) { const b = barista; if (!b.alvo && b.fila.length) { b.fila.shift(); b.passos = [[.2, -6.85, 0, 1.1], [-.5, -6.85, 0, .5]]; b.alvo = b.passos.shift(); } if (!b.alvo && (b.t -= dt) < 0) { b.t = 5 + Math.random() * 6; const x = -3 + Math.random() * 6; b.alvo = [x, -6.9 - Math.random() * .4, Math.random() < .5 ? PI : 0, 1.5]; b.passos = []; } let v = 0; if (b.alvo) { const dx = b.alvo[0] - b.x, dz = b.alvo[1] - b.z, d = Math.hypot(dx, dz); if (d > .04) { v = 2.4; const k = Math.min(1, v * dt / d); b.x += dx * k; b.z += dz * k; b.p.raiz.rotation.y = suave(b.p.raiz.rotation.y, Math.atan2(dx, dz), dt * 12); } else { b.faz += dt; b.p.raiz.rotation.y = suave(b.p.raiz.rotation.y, b.alvo[2], dt * 10); if (b.faz > b.alvo[3]) { b.faz = 0; b.alvo = b.passos.shift() ?? null; } } } b.p.estuda = v === 0 && !!b.alvo; b.p.raiz.position.set(b.x, 0, b.z); b.p.anima(dt, t, v); }
function voa(g, i) { const m = new THREE.Mesh(geoXicara(i), pele); m.position.set(-.5, 1.1, -5.9); C.cena.add(m); voando.push({ m, g, i, t: 0 }); }
function animaXicaras(dt) { for (const v of [...voando]) { v.t += dt / 1.1; const k = Math.min(1, v.t), m = v.m.position, e = k * k * (3 - 2 * k); m.set(-.5 + (v.g.x + .5) * e, 1.1 + Math.sin(k * PI) * 1.5, -5.9 + (v.g.z + 5.9) * e); v.m.rotation.y = k * PI * 4; if (Math.random() < .3) C.solta('vapor', m.x, m.y + .15, m.z, { vy: .2, vida: .7, s: .22 }); if (k >= 1) { C.cena.remove(v.m); voando.splice(voando.indexOf(v), 1); if (gente.has(v.g.id)) { v.g.p.daXicara(v.i); if (v.g === eu) avisa(`${CARDAPIO.find(c => c.id === v.i).nome} na mão!`); } } } }

// ---------- HUD ----------
let ultimoPasso = '';
function hud() {
  if (!J.perfil || !eu) return; const p = J.perfil, n = p.nivel; $('#nv').textContent = n.n; $('#meunome').textContent = p.nome; $('#titulo').textContent = n.titulo; $('#xp').style.width = (p.xp - n.de) / (n.ate - n.de) * 100 + '%'; $('#seq').replaceChildren(ico('fogo'), String(p.seq)); $('#graos').replaceChildren(ico('grao'), String(p.graos)); $('#gente').replaceChildren(ico('gente'), J.solo ? 'Modo solo' : `${gente.size} aqui`);
  $('#missoes').replaceChildren(h('h2', {}, 'Missões de hoje'), h('ul', {}, p.missoes.map(m => h('li', { className: m.feita ? 'sim' : '' }, h('span', {}, m.nome), h('span', {}, m.feita ? ico('certo') : m.n > 1 ? `${m.tem}/${m.n}` : ''))))); passo();
}
function passo() {
  const p = J.perfil, z = id => ZONAS.find(q => q.id === id); let s = null; proximaZona = null;
  const falta = p.missoes.find(m => !m.feita && !['min'].includes({ m15: 'min', m25: 'min', m40: 'min' }[m.id]));
  if (roda) s = null; else if (!p.checkin) s = { id: 'c', t: 'Faça seu check-in', d: 'No balcão, conte o que vai estudar hoje.', b: 'Ir até o balcão', f: () => vaiZona(z('checkin')), zona: z('checkin') };
  else if (eu.foco) s = null; else if (p.hoje.min < p.checkin.meta) { if (eu.s < 0) s = { id: 's', t: 'Escolha um lugar', d: `Hoje: ${TEMAS[p.checkin.tema].toLowerCase()}, ${p.checkin.meta} minutos.`, b: 'Achar uma cadeira', f: () => sentaPerto(cadeiraLivre()), cadeira: true }; else s = { id: 'f', t: 'Ligue o relógio', d: p.checkin.obj ? `Objetivo: ${p.checkin.obj}` : 'Os minutos viram XP e grãos.', b: 'Começar a estudar', f: () => paineis.abre('estudar') }; }
  else if (falta) { const alvo = { lic: 'trilhas', rod: 'roda', des: 'trilhas', caf: 'cardapio' }[falta.id]; s = { id: falta.id, t: falta.nome, d: 'Missão de hoje, vale 15 grãos.', b: falta.id === 'fal' ? 'Abrir o chat' : falta.id === 'dia' ? 'Estudar mais um pouco' : 'Ir até lá', f: falta.id === 'fal' ? () => $('#fala').focus() : falta.id === 'dia' ? () => eu.s < 0 ? sentaPerto(cadeiraLivre()) : paineis.abre('estudar') : falta.id === 'des' ? () => vaiPara(z('trilhas').x, z('trilhas').z, () => paineis.abre('desafio')) : () => vaiZona(z(alvo)), zona: alvo && z(alvo) }; }
  else s = { id: 'ok', t: 'Dia completo', d: `Volte amanhã para fazer ${p.seq + 1} dias seguidos.` };
  proximaZona = s?.zona ?? (s?.cadeira ? 'cadeira' : null); const ch = JSON.stringify([s?.t, s?.d]); if (ch !== ultimoPasso) { ultimoPasso = ch; $('#passo').replaceChildren(...(s ? [h('b', {}, s.t), h('p', {}, s.d), s.b ? h('button', { onclick: s.f }, s.b) : ''] : [])); } $('#missoes').style.top = (s ? $('#passo').offsetTop + $('#passo').offsetHeight + 8 : 88) + 'px'; $('#missoes').hidden = !!roda;
}
function mudaAcoes() {
  const b = (i, t, f, c = '') => h('button', { className: c, onclick: f, title: t, 'aria-label': t }, ico(i), h('span', { className: 'rot' }, t)), e = (i, t, k) => h('button', { onclick: () => net.manda('emote', { e: k }), title: t, 'aria-label': t }, ico(i));
  $('#acoes').replaceChildren(...[eu.s >= 0 && !eu.foco && b('relogio', 'Estudar', () => paineis.abre('estudar'), 'principal'), eu.s >= 0 && eu.foco && b('livro', 'Abrir trilhas', () => paineis.abre('trilhas'), 'principal'), eu.s >= 0 ? b('cadeira', 'Levantar', levanta) : b('cadeira', 'Sentar', () => sentaPerto(cadeiraLivre())), e('mao', 'Acenar (1)', 'acenar'), e('riso', 'Rir (2)', 'rir'), e('palmas', 'Aplaudir (3)', 'palmas'), e('danca', 'Dançar (4)', 'dancar')].filter(Boolean));
}
let segundoAntes = -1;
function relogio() {
  const f = eu?.foco, el = $('#timer'); if (!f) { if (!el.hidden) { el.hidden = true; document.title = 'Café dos Devs'; segundoAntes = -1; } return; }
  const s = Math.max(0, Math.ceil((f.fim - net.agora()) / 1000)); if (s === segundoAntes) return; if (segundoAntes < 0 || el.hidden) { el.hidden = false; el.replaceChildren(h('b'), h('span', {}, h('strong', {}, TEMAS[f.tema]), h('span')), h('button', { onclick: () => net.manda('parar') }, 'Encerrar')); }
  segundoAntes = s; const t = `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`, mesa = ASSENTOS[eu.s]?.mesa, junto = [...gente.values()].filter(g => g !== eu && g.foco && ASSENTOS[g.s]?.mesa === mesa).length; el.querySelector('b').textContent = t; el.querySelector('span span').textContent = junto ? `+20% com ${junto} na mesa` : `${Math.floor(J.perfil.hoje.min)} min hoje`; document.title = `${t} · Café dos Devs`;
}
function mudaRoda(r) {
  const antes = roda; roda = r; const q = $('#quiz'); if (!r) { q.hidden = true; C.acende('nada'); if (antes) hud(); return; } q.hidden = false; const longe = !eu || Math.hypot(eu.x - ZONAS.at(-1).x, eu.z - ZONAS.at(-1).z) > 5; C.acende(r.fase === 'resposta' ? 'certa' : 'todos', r.certa); if (r.fase === 'pergunta') som.toca('clique');
  const tempo = h('div', { className: 'tempo' }, h('i')), corpo = [];
  if (r.fase === 'chamada') corpo.push(h('h2', {}, r.por === J.perfil.nome ? 'Chamando a turma' : `${r.por} chamou uma Roda de Perguntas`), h('p', {}, 'Cinco perguntas. Responda andando até um dos tapetes coloridos.'), longe && h('button', { className: 'principal', onclick: () => vaiPara(ZONAS.at(-1).x, ZONAS.at(-1).z) }, 'Quero jogar'));
  if (r.p) corpo.push(h('small', {}, `Pergunta ${r.i + 1} de ${r.n}`), h('h2', {}, r.p.p), h('div', { className: 'op' }, r.p.o.map((o, i) => h('button', { style: `--c:${TAPETES[i].cor}`, className: r.fase === 'resposta' ? i === r.certa ? 'certa' : 'fraca' : '', disabled: r.fase !== 'pergunta', onclick: () => vaiPara(TAPETES[i].x + Math.random() * .8 - .4, TAPETES[i].z + Math.random() * .8 - .4) }, h('b', {}, TAPETES[i].letra), h('span', {}, o)))), r.fase === 'resposta' && h('p', {}, r.x));
  if (r.fase === 'podio') { corpo.length = 0; corpo.push(h('h2', {}, 'Fim da roda'), r.pontos.length ? h('ol', {}, r.pontos.map(p => h('li', {}, h('b', {}, p.nome), ` ${p.pts} pontos`))) : h('p', {}, 'Ninguém pisou nos tapetes desta vez.')); if (r.pontos[0]) { const g = gente.get(r.pontos[0].id); if (g) C.festa(g.x, 1.7, g.z, 30); } }
  q.replaceChildren(tempo, ...corpo.filter(Boolean)); passo();
}
function animaRoda() { if (!roda) return; const k = Math.max(0, Math.min(1, (roda.ate - net.agora()) / (roda.ate - roda.ini))), i = $('#quiz .tempo i'); if (i) i.style.width = k * 100 + '%'; if (roda.fase === 'pergunta') { const t = eu.s >= 0 ? -1 : tapeteEm(eu.x, eu.z);[...document.querySelectorAll('#quiz .op button')].forEach((b, n) => b.classList.toggle('aqui', n === t)); } }

// ---------- retratos da lojinha, desenhados uma vez ----------
const fotos = new Map(); J.retrato = it => { if (it.tipo === 'rastro') return h('img', { alt: '', src: fotoRastro(it.id) }); if (!fotos.has(it.id)) { const c2 = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1.15, .1, 20), alvo = new THREE.WebGLRenderTarget(276, 240, { samples: 4, colorSpace: THREE.SRGBColorSpace }), m = new THREE.Mesh(it.tipo === 'pet' ? geoPet(it.id) : (() => { const p = new Pessoa(J.perfil.av, { chapeu: it.id }); const g = p.corpo.geometry.clone(); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); p.fim(); return g; })(), pele2); c2.add(m, new THREE.HemisphereLight('#fff', '#a98', 2.6)); const d = new THREE.DirectionalLight('#fff', 2.2); d.position.set(2, 4, 4); c2.add(d); m.rotation.y = .45; if (it.tipo === 'pet') { cam.position.set(0, .75, 2.1); cam.lookAt(0, .34, 0); } else { cam.position.set(0, 1.7, 2.35); cam.lookAt(0, 1.4, 0); } const R = C.r, s = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(alvo); R.setClearColor('#1b453e', 1); R.clear(); R.render(c2, cam); const px = new Uint8Array(276 * 240 * 4); R.readRenderTargetPixels(alvo, 0, 0, 276, 240, px); R.setRenderTarget(null); R.shadowMap.autoUpdate = s; const cv = document.createElement('canvas'); cv.width = 276; cv.height = 240; const g = cv.getContext('2d'), im = g.createImageData(276, 240); for (let y = 0; y < 240; y++) im.data.set(px.subarray((239 - y) * 1104, (240 - y) * 1104), y * 1104); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, 0, 0); fotos.set(it.id, cv.toDataURL()); alvo.dispose(); m.geometry.dispose(); } return h('img', { alt: '', src: fotos.get(it.id) }); };
const pele2 = new THREE.MeshLambertMaterial({ vertexColors: true });
const fotoRastro = id => { if (fotos.has(id)) return fotos.get(id); const c = document.createElement('canvas'); c.width = 276; c.height = 240; const g = c.getContext('2d'); g.fillStyle = '#1b453e'; g.fillRect(0, 0, 276, 240); g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 5; i++) { const x = 46 + i * 46, y = 170 - i * 26 + (i % 2) * 22, s = 1 - i * .1; g.globalAlpha = s; if (id === 'vapor') { g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(x, y, 30 * s, 0, 7); g.fill(); } else { g.font = `800 ${52 * s}px "Baloo 2"`; g.fillStyle = id === 'coracoes' ? '#ff5f7e' : ['#5fe0b5', '#ffcf4a', '#ff8f7a', '#8fc8ff'][i % 4]; g.fillText(id === 'coracoes' ? '♥' : ['{ }', '</>', ';', '=>'][i % 4], x, y); } } fotos.set(id, c.toDataURL()); return fotos.get(id); };

// ---------- entrada ----------
let desvio = 0, modo = 'entrada', prev = null, avatar = null;
function previa(av, salvou) { if (modo === 'entrada') { if (prev) prev.veste(avatar, {}); return; } if (av) { eu.p.veste(av, eu.usa); J.vendo = true; } else if (J.vendo) { J.vendo = false; if (!salvou) eu.p.veste(eu.av, eu.usa); } } J.previa = previa;
function telaEntrada(servidor) {
  avatar = guarda.le('av') ? arrumaAvatar(guarda.le('av')) : sorteiaAvatar(); $('#nome').value = guarda.le('nome', ''); prev = new Pessoa(avatar, {}); prev.raiz.position.set(ENTRADA.x, 0, 5.2); C.cena.add(prev.raiz); const c = criador(avatar, () => { previa(); prev.emote('acenar'); }); $('#opcoes').replaceChildren(c.cx); $('#sortear').onclick = () => c.sorteia(); $('#entrada').hidden = false; if (guarda.le('chave')) $('#tenho').hidden = true;
  $('#tenho').onclick = () => { $('#campocodigo').hidden = false; $('#tenho').hidden = true; $('#codigo').focus(); }; if (!toque) $('#nome').focus(); prev.emote('acenar'); C.cam.dist = C.cam.quer = 5.4;
  $('#criar').onsubmit = e => { e.preventDefault(); $('#erro').hidden = true; $('#entrar').disabled = true; som.abre(); J.musica.liga(); const cod = $('#codigo').value.trim(); net?.fecha(); net = conecta({ servidor, oi: () => ({ nome: guarda.le('nome') && eu ? guarda.le('nome') : $('#nome').value, av: eu ? eu.av : avatar, chave: cod && !eu ? cod : guarda.le('chave', ''), codigo: cod && !eu ? 1 : 0 }), aoReceber: m => { try { M[m.t]?.(m); } catch (x) { console.error(m.t, x); } }, aoCair: n => { $('#rede').textContent = n > 2 ? 'Sem conexão com a cafeteria. Tentando de novo…' : 'Reconectando…'; $('#rede').hidden = modo !== 'jogo'; if (modo !== 'jogo') { $('#erro').textContent = 'Não consegui falar com a cafeteria. Tentando de novo…'; $('#erro').hidden = false; } } }); J.solo = net.solo; J.manda = net.manda; };
}

// ---------- controles ----------
function controles() {
  const cv = $('#mundo'), dedos = new Map(); let ini = null, abre = 0, mx = -1, my = -1;
  const usa = q => { if (!q) return; if (q.zona) return vaiZona(q.zona); if (q.assento != null) return sentaPerto(q.assento); if (q.pessoa) { if (q.pessoa === eu) return paineis.abre('perfil'); const g = q.pessoa; if (g.s < 0) vaiPara(g.x + .8, g.z + .3, () => { olha(g.x, g.z); net.manda('emote', { e: 'acenar' }); }); else net.manda('emote', { e: 'acenar' }); return; } if (q.chao) { vaiPara(...q.chao); C.solta('estrela', q.chao[0], .15, q.chao[1], { vy: .5, vida: .5, s: .24 }); } };
  cv.addEventListener('pointerdown', e => { if (modo !== 'jogo') return; document.activeElement?.blur(); cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); ini = dedos.size === 1 ? [e.clientX, e.clientY] : null; abre = 0; });
  cv.addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (abre) C.zoom(abre / d); abre = d; } else if (ini && Math.hypot(e.clientX - ini[0], e.clientY - ini[1]) > 14) ini = null; });
  const solta = e => { dedos.delete(e.pointerId); if (ini && e.type === 'pointerup' && eu) usa(C.pega(e.clientX, e.clientY, [...gente.values()])); ini = null; }; cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta); cv.addEventListener('pointerleave', () => { mx = -1; });
  cv.addEventListener('wheel', e => { e.preventDefault(); if (modo === 'jogo') C.zoom(1 + Math.sign(e.deltaY) * .1); }, { passive: false });
  addEventListener('keydown', e => { if (modo !== 'jogo') return; const k = e.key.toLowerCase(); if (k === 'escape') { if (paineis.aberto) paineis.fecha(); else document.activeElement?.blur(); return; } if (digitando() || e.ctrlKey || e.metaKey || e.altKey) return; const botao = document.activeElement?.tagName === 'BUTTON' || document.activeElement?.tagName === 'A'; if (k === 'enter' && !botao) { e.preventDefault(); $('#fala').focus(); return; } if (k.startsWith('arrow')) e.preventDefault(); teclas.add(k); if (e.repeat) return; if (k === 'e' && perto) perto.f(); const em = { 1: 'acenar', 2: 'rir', 3: 'palmas', 4: 'dancar' }[k]; if (em) net.manda('emote', { e: em }); });
  addEventListener('keyup', e => teclas.delete(e.key.toLowerCase())); addEventListener('blur', () => teclas.clear());
  $('#falar').onsubmit = e => { e.preventDefault(); const f = $('#fala'); if (f.value.trim()) { net.manda('chat', { m: f.value }); f.value = ''; } else f.blur(); }; $('#falar button').append(ico('envia')); $('#perfil').onclick = () => paineis.abre('perfil'); $('#btajuda').textContent = '?'; $('#btajuda').onclick = () => paineis.abre('ajuda'); $('#btmusica').onclick = () => paineis.abre('vitrola');
  let perto = null, ult = '', cont = 0;
  return () => { // o que dá para fazer aqui, e a etiqueta de quem está sob o mouse
    if (++cont % 6 === 0) { perto = null; if (eu.s < 0 && !caminho && !paineis.aberto && !roda) { let d = 1.15; for (const z of ZONAS) { const q = Math.hypot(z.x - eu.x, z.z - eu.z); if (q < (z.raio ?? 1.15) && q < d + (z.raio ?? 0)) { d = q; perto = { t: z.nome, em: z.alvo, f: () => { olha(z.alvo[0], z.alvo[2]); paineis.abre(z.id); } }; } } if (!perto) { let i = -1, d2 = .75; const oc = new Set([...gente.values()].map(g => g.s)); ASSENTOS.forEach((a, k) => { const q = Math.min(Math.hypot(a.sai[0] - eu.x, a.sai[1] - eu.z), Math.hypot(a.x - eu.x, a.z - eu.z)); if (q < d2 && !oc.has(k)) { d2 = q; i = k; } }); if (i >= 0) { const a = ASSENTOS[i]; perto = { t: 'Sentar', em: [a.x, a.y + .9, a.z], f: () => sentaPerto(i) }; } } } }
    let et = perto && { ...perto, k: 1 }; if (!toque && mx >= 0 && !dedos.size && cont % 4 === 0) { const q = C.pega(mx, my, [...gente.values()]); J.sob = q?.zona ? { t: q.zona.nome, em: q.zona.alvo } : q?.assento != null && ![...gente.values()].some(g => g.s === q.assento) ? { t: 'Sentar aqui', em: [ASSENTOS[q.assento].x, ASSENTOS[q.assento].y + .9, ASSENTOS[q.assento].z] } : null; cv.style.cursor = q && !q.chao ? 'pointer' : 'default'; } if (mx < 0) J.sob = null; if (J.sob) et = J.sob.t === perto?.t ? et : J.sob;
    const el = $('#etiqueta'); el.hidden = !et || (roda && !J.sob); if (et) { const ch = et.t + (et.k ? 1 : 0); if (ch !== ult) { ult = ch; el.replaceChildren(et.k && !toque ? h('kbd', {}, 'E') : '', et.t); } const [x, y] = C.naTela(...et.em); el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; }
  };
}
function mostraMusica(f) { $('#btmusica').replaceChildren(ico('nota'), h('span', {}, f ? f.nome : 'Sem música')); $('#btmusica').setAttribute('aria-label', f ? `Música: ${f.nome}` : 'Sem música'); C.toca(!!f); }

// ---------- laço ----------
async function comeca() {
  try { await Promise.race([Promise.all([document.fonts.load('800 40px "Baloo 2"'), document.fonts.load('600 20px "Baloo 2"')]), new Promise(r => setTimeout(r, 1500))]); } catch {}
  C = criaCena($('#mundo')); const servidor = await temServidor(); J.musica = criaMusica(() => net?.agora() ?? Date.now(), mostraMusica); paineis = criaPaineis(J); mostraMusica(null);
  barista.p = new Pessoa({ pele: 4, cabelo: 7, corc: 0, roupa: 0, corr: 1, corp: 6, extra: 1 }, {}, true); C.cena.add(barista.p.raiz);
  { const b = new Molde(); b.add(cone(.24, .42, 5), [0, 0, 0], { c: [2.2, 1.5, .25], r: [PI, 0, 0] }); b.add(esf(.11, 10), [0, .34, 0], { c: [2.2, 1.5, .25] }); seta = new THREE.Mesh(b.geo(), pele); seta.visible = false; C.cena.add(seta); }
  const etiqueta = controles(); telaEntrada(servidor); let antes = performance.now(), hora = 0; const fixo = new URLSearchParams(location.search).get('hora');
  const quadro = agora => { requestAnimationFrame(quadro); const dt = Math.min(.05, (agora - antes) / 1000), t = agora / 1000; C.mede((agora - antes) / 1000); antes = agora; if ((hora -= dt) < 0) { hora = 20; const d = new Date(); C.hora(fixo ? +fixo : d.getHours() + d.getMinutes() / 60); }
    animaBarista(dt, t); animaXicaras(dt); C.atualiza(dt, t);
    if (modo === 'entrada') { prev.raiz.rotation.y = C.cam.yaw + Math.sin(t * .6) * .5; prev.anima(dt, t, 0); const p = innerWidth > 820; C.segue(ENTRADA.x, 5.2, dt, true); C.camera.position.y = 1.75; C.camera.lookAt(ENTRADA.x, 1.02, 5.2); C.camera.setViewOffset(innerWidth, innerHeight, p ? innerWidth * .17 : 0, p ? 0 : innerHeight * .28, innerWidth, innerHeight); }
    else if (eu) { const lado = paineis.aberto && innerWidth > 820 ? $('#painel').offsetWidth / 2 : 0; desvio += (lado - desvio) * (1 - Math.exp(-7 * dt)); C.camera.setViewOffset(innerWidth, innerHeight, desvio, 0, innerWidth, innerHeight); move(dt); for (const g of gente.values()) g.anda(dt, t); C.segue(eu.p.raiz.position.x, eu.p.raiz.position.z, dt); etiqueta(); relogio(); animaRoda(); let a = null; if (proximaZona && !caminho && !paineis.aberto) { if (proximaZona === 'cadeira') { if (!(J.cad >= 0) || Math.random() < .02) J.cad = cadeiraLivre(); const s = ASSENTOS[J.cad]; a = s && [s.x, s.y + .85, s.z]; } else if (Math.hypot(proximaZona.x - eu.x, proximaZona.z - eu.z) > 1.3) a = [proximaZona.alvo[0], proximaZona.alvo[1] + .75, proximaZona.alvo[2]]; } seta.visible = !!a; if (a) { seta.position.set(a[0], a[1] + Math.sin(t * 4) * .12, a[2]); seta.rotation.y = t * 1.6; } }
    C.desenha();
  };
  C.segue(ENTRADA.x, 5.2, 0, true); requestAnimationFrame(quadro); document.body.classList.remove('carregando'); if (new URLSearchParams(location.search).has('teste')) globalThis.CAFE = { C, J, gente, get eu() { return eu; }, get net() { return net; }, vaiPara, vaiZona, paineis, ZONAS, barista };
}
comeca().catch(e => { console.error(e); $('#carga p').textContent = 'Não deu para abrir a cafeteria. Seu navegador precisa de WebGL. Recarregue a página para tentar de novo.'; });
