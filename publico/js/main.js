// O jogo: junta a cafeteria, as pessoas, a rede e a interface.
import { ASSENTOS, CANTOS, MESAS_L, MESOES, TAPETES, TRAJETO, ZONAS, alturaEm, tapeteEm } from './planta.js';
import { livre, mede, noCaminho, rota } from './caminho.js';
import { CARDAPIO, TEMAS, arrumaAvatar, pe, sorteiaAvatar } from './regras.js';
import { criaCena } from './cena.js';
import { BARISTA, Pessoa } from './pessoas.js';
import { achaServidor, conecta, conta, guarda, vaiLogin, voltaDoLogin } from './rede.js';
import { criaMusica, som } from './musica.js';
import { criaRelogio } from './relogio.js';
import { criaTour } from './tour.js';
import { fotoDe } from './cracha.js';
import { CONVITE, daPrevia } from './letreiros.js';
import { $, avisa, criaPaineis, criador, graos, h, ico } from './interface.js';

const PREVIA = daPrevia(new URLSearchParams(location.search).get('previa')); // uma empresa vendo o próprio anúncio na cidade
const PI = Math.PI, VEL = 2.35, toque = matchMedia('(pointer: coarse)').matches, digitando = () => /INPUT|TEXTAREA/.test(document.activeElement?.tagName) && document.activeElement.type !== 'range';
const suave = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };
const J = { perfil: null, casa: { min: 0 }, placar: [], mural: [], bonus: null, toque, aoFechar() { previa(null); }, chave: () => guarda.le('chave', ''), conta: () => J.solo ? null : J.comLogin ? conta() : null, troca() { const sai = () => { guarda.poe('passe', ''); location.reload(); }; if (!eu) return sai(); J.aoCopiar = sai; J.manda('copia'); setTimeout(sai, 1200); } };
const ondeCopia = () => J.comLogin && conta() ? 'copia@' + conta().login : 'copia'; // uma cópia do progresso para cada conta usada neste navegador
Object.assign(J, { sentado: () => eu?.s >= 0, focado: () => !!eu?.foco, extras: [], fimDaSessao: null, querSentar: null,
  // do painel direto para o relógio: marca presença, acha uma cadeira, senta e começa
  comeca({ min, tema, obj }) {
    const c = J.perfil.checkin; if (!c || c.tema !== tema || c.obj !== obj) J.manda('checkin', { tema, meta: c?.meta ?? min, obj }); relogio.fimDescanso(); if (eu.foco) return; if (eu.s >= 0) return J.manda('foco', { min, tema });
    const i = cadeiraLivre(); if (i < 0) return avisa('A casa está cheia. Tente daqui a pouco.'); sentaPerto(i); J.querSentar = { min, tema };
  },
  descansa: min => relogio.descansa(min), voltaDoDescanso() { relogio.fimDescanso(); paineis.abre('estudar'); }, acabouDescanso() { avisa('Descanso feito. Bora para mais uma?'); if (!paineis.aberto && !digitando()) paineis.abre('estudar'); }, passeia: () => tour.comeca() });
const gente = new Map(); let C, net, relogio, tour, eu = null, caminho = null, depois = null, paineis, roda = null, proximaZona = null, travado = false;
const zonaRoda = ZONAS.find(z => z.id === 'roda'), escadaDe = an => ZONAS.find(z => z.id === (an ? 'descer' : 'subir')), painelDe = z => z.abre ?? z.id;
const festa = (g, y, n) => { if (g.an === eu?.an) C.festa(g.x, y, g.z, n); };

// ---------- quem está na sala ----------
class Alguem {
  constructor(d) {
    Object.assign(this, { id: d.id, nome: d.nome, foto: d.foto, av: d.av, usa: d.usa, n: d.n, an: d.an ?? 0, x: d.x, z: d.z, r: d.r, s: d.s, foco: d.foco, alvo: null, vel: 0, eu: d.id === eu?.id });
    this.p = new Pessoa(d.av, d.usa); C.cena.add(this.p.raiz); this.p.raiz.position.set(d.x, alturaEm(this.an, d.x, d.z), d.z); this.p.raiz.rotation.y = d.r; if (d.s >= 0) { this.p.sentaEm(ASSENTOS[d.s]); this.p.senta = 1; } if (d.xic) this.p.daXicara(d.xic); this.p.mostraEstudo(!!d.foco && !d.foco.pausa && d.s >= 0);
    this.el = h('div', { className: 'nome' }); this.fala = h('p', { hidden: true }); this.st = h('small'); this.b = h('b'); this.el.append(this.fala, this.b); $('#nomes').append(this.el); this.rotulo();
  }
  rotulo() { this.b.replaceChildren(this.foto ? h('img', { className: 'rosto', alt: '', src: fotoDe(this.foto, 48), onerror: e => e.target.remove() }) : '', h('span', { className: 'quem' }, this.nome), h('em', {}, `${this.n}`), this.foco ? this.st : ''); this.el.className = 'nome ' + (this.usa?.placa ?? ''); this.el.classList.toggle('eu', this === eu); if (this.foco) { this.st.className = this.foco.pausa ? 'pausa' : this.foco.tema; this.st.textContent = this.foco.pausa ? 'pausa' : { prog: 'código', ia: 'IA', livre: 'foco' }[this.foco.tema]; } }
  veste(av, usa) { this.av = av; this.usa = usa; this.p.veste(av, usa); this.rotulo(); }
  diz(t) { this.fala.textContent = t; this.fala.hidden = true; void this.fala.offsetWidth; this.fala.hidden = false; clearTimeout(this.cala); this.cala = setTimeout(() => { this.fala.hidden = true; }, Math.min(9000, 2800 + t.length * 60)); }
  anda(dt, t) {
    if (this !== eu && this.alvo && this.s < 0) { const dx = this.alvo[0] - this.x, dz = this.alvo[1] - this.z, d = Math.hypot(dx, dz), v = d > 3 ? 1e3 : Math.min(d * 9, VEL * 1.25); if (d > .01) { const k = Math.min(1, v * dt / d); this.x += dx * k; this.z += dz * k; } this.vel += ((d > .03 ? Math.min(v, VEL) : 0) - this.vel) * Math.min(1, dt * 10); this.r = suave(this.r, this.alvo[2], Math.min(1, dt * 12)); }
    const R = this.p.raiz, k = Math.min(1, dt * (this.s >= 0 ? 10 : 30)), aqui = this.an === eu.an; R.visible = aqui; if (!aqui) { R.position.set(this.x, 0, this.z); this.el.style.visibility = 'hidden'; return; } R.position.y += ((this.s >= 0 ? 0 : alturaEm(this.an, this.x, this.z)) - R.position.y) * Math.min(1, dt * 16); R.position.x += (this.x - R.position.x) * k; R.position.z += (this.z - R.position.z) * k; R.rotation.y = suave(R.rotation.y, this.r, Math.min(1, dt * 14)); this.p.anima(dt, t, this.s >= 0 ? 0 : this.vel);
    const alto = this.s >= 0 ? 1.42 + this.p.alt() : 1.88, [x, y, ok] = C.naTela(R.position.x, alto + R.position.y, R.position.z); this.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; this.el.style.visibility = ok ? '' : 'hidden';
  }
  fim() { clearTimeout(this.cala); this.p.fim(); this.el.remove(); }
}

// ---------- andar ----------
let ultimoEnvio = 0, sujo = false;
function levanta() { if (eu.s < 0) return; const s = ASSENTOS[eu.s]; eu.s = -1; [eu.x, eu.z] = s.sai; eu.p.sentaEm(null); net.manda('levantar'); mudaAcoes(); }
// anda até um ponto; se for no outro andar, passa antes pela escada
function vaiPara(x, z, fim, an = eu.an) { if (travado || caminho?.escada) return; levanta(); C.centra(); if (an !== eu.an) return vaiEscada(() => vaiPara(x, z, fim, an)); const r = rota(eu.x, eu.z, x, z, an); if (!r) return; caminho = { r, d: 0 }; depois = fim ?? null; }
function vaiEscada(fim) { const z = escadaDe(eu.an); vaiPara(z.x, z.z, () => { caminho = { r: mede([[eu.x, eu.z], ...TRAJETO[eu.an].sai]), d: 0, escada: true }; depois = async () => { if (await atravessa(1 - eu.an)) depois = fim ?? null; }; }); }
async function atravessa(an) {
  const pano = $('#cortina'), poe = ([x, z]) => { eu.x = x; eu.z = z; eu.p.raiz.position.set(x, alturaEm(eu.an, x, z), z); }; travado = true; pano.textContent = an ? 'Subindo…' : 'Descendo…'; pano.classList.add('sim'); const demora = setTimeout(() => pano.classList.add('lento'), 700); let ok = true;
  try { await Promise.all([C.prepara(an), new Promise(r => setTimeout(r, 280))]); const t = TRAJETO[1 - an].chega; eu.an = an; net.manda('escada'); poe(t[0]); caminho = { r: mede(t.map(p => [...p])), d: 0, escada: true }; C.mostra(an); hud(); mudaAcoes(); if (roda) $('#quiz').hidden = quizLonge(); }
  catch (e) { ok = false; console.warn(e); const z = escadaDe(eu.an); poe([z.x, z.z]); avisa('Não consegui abrir o outro andar. Tente de novo.'); }
  clearTimeout(demora); C.segue(eu.x, eu.p.raiz.position.y, eu.z, 0, true); pano.classList.remove('sim', 'lento'); travado = false; return ok;
}
const vaiZona = z => (J.querSentar = null, z.id === 'subir' || z.id === 'descer' ? z.an === eu.an && vaiEscada() : vaiPara(z.x, z.z, () => { olha(z.alvo[0], z.alvo[2]); if (z.id !== 'roda' || !roda) paineis.abre(painelDe(z)); }, z.an));
const olha = (x, z) => { eu.r = Math.atan2(x - eu.x, z - eu.z); sujo = true; };
function sentaPerto(i) { const a = ASSENTOS[i]; if ([...gente.values()].some(g => g.s === i)) return avisa('Esse lugar já está ocupado.'); vaiPara(...a.sai, () => net.manda('sentar', { s: i }), a.an); }
function cadeiraLivre() { const o = new Set([...gente.values()].map(g => g.s)), q = [...gente.values()].filter(g => g !== eu && g.foco).map(g => ASSENTOS[g.s]?.mesa); let m = -1, d = 1e9; ASSENTOS.forEach((a, i) => { if (o.has(i)) return; const k = Math.hypot(a.x - eu.x, a.z - eu.z) - (q.includes(a.mesa) ? 6 : 0) + (a.colo ? 3 : 0) + (a.an === eu.an ? 0 : 60); if (k < d) { d = k; m = i; } }); return m; }
const teclas = new Set();
function move(dt) {
  if (travado || J.tour) return; let dx = 0, dz = 0; if (!digitando() && !caminho?.escada) { if (teclas.has('w') || teclas.has('arrowup')) dz--; if (teclas.has('s') || teclas.has('arrowdown')) dz++; if (teclas.has('a') || teclas.has('arrowleft')) dx--; if (teclas.has('d') || teclas.has('arrowright')) dx++; }
  let andou = false;
  if (dx || dz) { J.querSentar = null; if (eu.s >= 0) levanta(); C.centra(); caminho = depois = null; const y = C.cam.yaw, L = Math.hypot(dx, dz), vx = (dx * Math.cos(y) + dz * Math.sin(y)) / L, vz = (-dx * Math.sin(y) + dz * Math.cos(y)) / L, p = VEL * dt; const pode = (x, z) => livre(x, z, undefined, eu.an); if (pode(eu.x + vx * p, eu.z + vz * p)) { eu.x += vx * p; eu.z += vz * p; andou = true; } else if (pode(eu.x + vx * p, eu.z)) { eu.x += vx * p; andou = Math.abs(vx) > .2; } else if (pode(eu.x, eu.z + vz * p)) { eu.z += vz * p; andou = Math.abs(vz) > .2; } eu.r = Math.atan2(vx, vz); sujo = true; }
  else if (caminho) { caminho.d += VEL * (caminho.escada ? .8 : 1) * dt; const [x, z, r] = noCaminho(caminho.r, caminho.d); eu.x = x; eu.z = z; eu.r = r; andou = sujo = true; if (caminho.d >= caminho.r.total) { caminho = null; const f = depois; depois = null; f?.(); } }
  const quer = andou ? VEL : 0; eu.vel += (quer - eu.vel) * Math.min(1, dt * 14); const t = performance.now(); if (sujo && t - ultimoEnvio > 95 && eu.s < 0) { ultimoEnvio = t; if (!andou) sujo = false; net.manda('p', { x: eu.x, z: eu.z, r: eu.r, a: andou ? 1 : 0 }); }
}

// ---------- mensagens da cafeteria ----------
let juntos = [], juntaEm = 0; const estudando = () => !!eu?.foco || !!J.fimDaSessao;
function mostraGanhos() { const l = juntos; juntos = []; if (!l.length) return; const s = k => l.reduce((a, m) => a + (m[k] || 0), 0), xp = s('xp'), g = s('graos'); som.toca('moeda'); avisa(l.length > 1 ? `${l[0].por} e mais ${l.length - 1}` : l[0].por, h('em', {}, xp ? `+${xp} XP` : ''), g ? graos('+' + g) : ''); }
const M = {
  bemvindo(m) {
    for (const g of gente.values()) g.fim(); gente.clear(); eu = null; if (m.chave) guarda.poe('chave', m.chave); guarda.poe('nome', m.eu.nome); guarda.poe('av', m.eu.av); C.retrato(null); prev?.fim(); prev = null; document.body.classList.remove('carregando');
    Object.assign(J, { perfil: m.perfil, casa: m.casa, placar: m.placar, mural: m.mural, bonus: null }); travado = false; caminho = depois = null; if (C.andar !== (m.eu.an ?? 0)) C.mostra(m.eu.an ?? 0); C.centra(); eu = { id: m.eu.id, an: m.eu.an ?? 0 }; eu = new Alguem(m.eu); gente.set(eu.id, eu); eu.rotulo(); for (const g of m.gente) if (g.id !== eu.id) gente.set(g.id, new Alguem(g));
    $('#linhas').replaceChildren(); m.conversa.forEach(linha); $('#entrada').hidden = true; $('#hud').hidden = false; $('#rede').hidden = true; modo = 'jogo'; J.dono = !!m.dono; C.cam.quer = 8.6; C.zoom(1); C.segue(m.eu.x, 0, m.eu.z, 0, true); C.chega(); setTimeout(() => C.prepara(1).catch(() => {}), 4000); C.mural(J.mural); C.placar(J.placar, J.casa); mudaRoda(m.roda); hud(); mudaAcoes(); relogio.refaz(); if (PREVIA) mostraPrevia(); else if (!guarda.le('tour')) { guarda.poe('tour', 1); tour.comeca(); }
  },
  erro(m) { if (modo === 'jogo') { $('#rede').textContent = m.m + ' Recarregue para entrar de novo.'; $('#rede').hidden = false; return; } J.escolhe(); const e = $('#erro'); e.textContent = m.m; e.hidden = false; $('#entrar').disabled = false; if (m.codigo) guarda.poe('chave', ''); if (m.login) { guarda.poe('passe', ''); J.pinta(); } },
  copia(m) { guarda.poe(ondeCopia(), m.c); if (m.n) guarda.poe('numeros', m.n); J.aoCopiar?.(); }, audiencia(m) { paineis.abre('audiencia', m.r); },
  apagado() { for (const k of ['chave', 'passe', ondeCopia(), 'nome', 'av', 'solo', 'passos', 'tour', 'tema', 'numeros']) localStorage.removeItem('cafe:' + k); location.reload(); },
  entrou(m) { gente.get(m.p.id)?.fim(); gente.set(m.p.id, new Alguem(m.p)); som.toca('clique'); hud(); }, saiu(m) { gente.get(m.id)?.fim(); gente.delete(m.id); hud(); },
  andar(m) { const g = gente.get(m.id); if (!g || g === eu) return; Object.assign(g, { an: m.an, x: m.x, z: m.z, alvo: null, vel: 0 }); g.p.raiz.position.set(m.x, alturaEm(m.an, m.x, m.z), m.z); },
  surpresa() { if (!eu?.foco) som.toca('certo'); hud(); }, premio(m) { som.toca(m.tipo === 'dourado' || m.carta && !m.repetida ? 'nivel' : 'moeda'); festa(eu, 1.6, 24); paineis.premio(m); }, conquista() {},
  ps(m) { for (const [id, x, z, r] of m.l) { const g = gente.get(id); if (g && g !== eu) g.alvo = [x, z, r]; } },
  sentou(m) { const g = gente.get(m.id); if (!g) return; const a = ASSENTOS[m.s]; Object.assign(g, { s: m.s, an: a.an, x: a.x, z: a.z, r: a.r, vel: 0, alvo: null }); g.p.sentaEm(a); if (g === eu) { caminho = depois = null; mudaAcoes(); hud(); const q = J.querSentar; J.querSentar = null; if (q) net.manda('foco', q); } },
  levantou(m) { const g = gente.get(m.id); if (!g || g === eu) return; g.s = -1; g.x = m.x; g.z = m.z; g.alvo = null; g.p.sentaEm(null); },
  foco(m) { const g = gente.get(m.id); if (!g) return; const antes = g.foco; g.foco = m.foco; g.p.mostraEstudo(!!m.foco && !m.foco.pausa && g.s >= 0); g.rotulo(); if (g === eu) { mudaAcoes(); hud(); if (m.foco && !antes) { J.extras = []; som.toca('sino'); } } },
  fimfoco(m) { if (m.motivo === 'tempo') { som.toca('sino'); festa(eu, 1.6); } J.fimDaSessao = m; }, // o painel espera o perfil novo, que chega logo atrás
  colheita(m) { som.toca('nivel'); festa(eu, 1.6, 40); setTimeout(() => paineis.colheita(m), 60); },
  chat(m) { linha(m); const g = gente.get(m.id); g?.diz(m.m); if (g && g !== eu) som.toca('clique'); }, aviso(m) { if (J.querSentar && /ocupado/.test(m.m)) { const q = J.querSentar; sentaPerto(cadeiraLivre()); J.querSentar = q; return; } avisa(m.m); },
  emote(m) { gente.get(m.id)?.p.emote(m.e); }, checkin(m) { const g = gente.get(m.id); if (!g) return; festa(g, 1.6, 22); if (g !== eu) avisa(`${g.nome} fez check-in: ${m.seq} ${m.seq === 1 ? 'dia' : 'dias'}`); },
  festa(m) { const g = gente.get(m.id); if (!g) return; g.n = m.n; g.rotulo(); festa(g, 1.7, 34); }, subiu(m) { if (estudando()) return J.extras.push(m); som.toca('nivel'); avisa(`Você chegou ao nível ${m.n}: ${m.titulo}`); },
  // prêmios que chegam juntos viram um aviso só; no meio do estudo eles esperam o fim da sessão
  ganhou(m) { if (estudando() && !paineis.aberto) return J.extras.push(m); juntos.push(m); clearTimeout(juntaEm); juntaEm = setTimeout(mostraGanhos, 350); },
  perfil(m) { J.perfil = m.p; hud(); paineis.atualiza(); const f = J.fimDaSessao; if (!f) return; J.fimDaSessao = null; const l = J.extras; J.extras = []; relogio.fecha(); if (f.min >= 1) paineis.fimfoco(f, l); else { juntos.push(...l.filter(x => x.t === 'ganhou')); if (juntos.length) mostraGanhos(); } },
  casa(m) { J.casa = m.casa; J.placar = m.placar; C.placar(J.placar, J.casa); paineis.atualiza(); }, metacasa() { avisa('A cafeteria bateu a meta do dia! Tem fogos na cidade.'); C.ceu.fogos(45); for (const m of [...MESOES, ...MESAS_L, ...CANTOS]) festa({ an: 0, ...m }, 1.8, 14); },
  cracha(m) { const g = gente.get(m.id); if (!g) return; paineis.abre('cracha', { d: m.d, acena() { if (g.s < 0 && g.an === eu.an) vaiPara(g.x + .8, g.z + .3, () => { olha(g.x, g.z); net.manda('emote', { e: 'acenar' }); }); else net.manda('emote', { e: 'acenar' }); } }); }, link(m) { J.aoLink?.(m.c); },
  mural(m) { J.mural = m.mural; C.mural(J.mural); paineis.atualiza(); }, licao(m) { J.aoLicao?.(m); }, bonus(m) { J.bonus = m.bonus; },
  visual(m) { const g = gente.get(m.id); g?.veste(m.av, m.usa); if (g === eu) guarda.poe('av', m.av); }, preparo(m) { barista.fila.push(m); }, xic(m) { const g = gente.get(m.id); if (!g) return; g.p.daXicara(m.i); if (g === eu) avisa(`${CARDAPIO.find(c => c.id === m.i).nome} na mão!`); },
  roda: m => mudaRoda(m.r), votos(m) { for (const [id, t] of m.v) { const g = gente.get(id); if (!g) continue; if (t === m.certa) { festa(g, 1.6, 14); g.p.emote('dancar'); } } const v = m.v.find(x => x[0] === eu.id); if (v) som.toca(v[1] === m.certa ? 'certo' : 'errado'); },
};
function linha(m) { const l = $('#linhas'), p = h('p', { className: m.aviso ? 'a' : '' }); if (m.aviso) { p.textContent = m.m; /* avisos seguidos viram um só */ const u = l.lastElementChild; if (u?.className === 'a') u.remove(); } else p.append(h('b', {}, m.nome), ' ' + m.m); l.append(p); while (l.childElementCount > 40) l.firstChild.remove(); l.scrollTop = 1e6; }

// ---------- barista ----------
const barista = { p: null, fila: [], x: -.9, z: -5.75, vel: 0, alvo: null, passos: [], faz: 0, t: 0 };
function animaBarista(dt, t) {
  const b = barista, R = b.p.raiz; if (!b.alvo && b.fila.length) { b.fila.shift(); b.passos = [[1.05, -5.72, 0, 1.6], [-.5, -5.72, 0, .5]]; b.alvo = b.passos.shift(); }
  if (!b.alvo && (b.t -= dt) < 0) { b.t = 6 + Math.random() * 8; const fundo = Math.random() < .35; b.alvo = [-2.2 + Math.random() * 4.6, fundo ? -6.35 : -5.75, fundo ? PI : 0, 2]; b.passos = []; }
  let v = 0; b.p.trabalha = false; if (b.alvo) { const dx = b.alvo[0] - b.x, dz = b.alvo[1] - b.z, d = Math.hypot(dx, dz); if (d > .04) { v = 1.25; const k = Math.min(1, v * dt / d); b.x += dx * k; b.z += dz * k; R.rotation.y = suave(R.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 8)); } else { b.faz += dt; b.p.trabalha = b.alvo[3] > 1; R.rotation.y = suave(R.rotation.y, b.alvo[2], Math.min(1, dt * 7)); if (b.faz > b.alvo[3]) { b.faz = 0; b.alvo = b.passos.shift() ?? null; } } }
  b.vel += (v - b.vel) * Math.min(1, dt * 9); R.position.set(b.x, 0, b.z); b.p.anima(dt, t, b.vel);
}

// ---------- anúncios ----------
// um telão conta como visto quando fica dois segundos na tela, em tamanho que dá para ler
let tTelao = 0; const vistos = new Map();
function contaTeloes(dt) {
  if ((tTelao -= dt) > 0) return; tTelao = 1; if (J.solo || document.hidden || J.tour || !C.cidade) return; const ids = new Set();
  for (const q of C.ceu.vistos()) { if (!q.anuncio) continue; const [x, y, ok] = C.naTela(...q.em); if (ok && x > 0 && x < innerWidth && y > 0 && y < innerHeight && q.alt * innerHeight / C.cam.alto > 34) ids.add(q.anuncio.id); }
  for (const id of ids) { const n = (vistos.get(id) ?? 0) + 1; vistos.set(id, n); if (n % 600 === 2) net.manda('anuncio', { id }); }
}
J.contaAnuncio = (id, clique) => net?.manda('anuncio', { id, c: clique ? 1 : 0 });
function mostraPrevia() { document.body.classList.add('emprevia'); C.ceu.anuncia(PREVIA); C.rua(); document.body.append(h('section', { id: 'previa' }, h('p', {}, 'Prévia: ', h('b', {}, PREVIA.marca), ' em Nova York'), h('a', { className: 'principal', href: J.paginaAnuncie() + location.search.replace(/&?(teste|hora=\d+)/g, '') }, 'Quero anunciar'), h('button', { className: 'leve', onclick: () => { if (C.cam.rua) C.centra(); else C.rua(); } }, 'Aproximar'))); }

// ---------- HUD ----------
let ultimoPasso = '';
function hud() {
  if (!J.perfil || !eu) return; const p = J.perfil, n = p.nivel; $('#nv').textContent = n.n; { const id = eu.foto, f = $('#rosto'); f.hidden = !id; if (id && f.dataset.id !== String(id)) { f.dataset.id = id; f.onerror = () => { f.hidden = true; $('#eu').classList.remove('comfoto'); }; f.src = fotoDe(id); $('#eu').classList.add('comfoto'); } } $('#meunome').textContent = p.nome; $('#titulo').textContent = n.titulo; $('#nv').style.setProperty('--k', (p.xp - n.de) / (n.ate - n.de) * 100 + '%'); $('#perfil').title = `Nível ${n.n}, faltam ${n.ate - p.xp} XP`; $('#seq').replaceChildren(ico('fogo'), String(p.seq)); $('#graos').replaceChildren(ico('grao'), String(p.graos)); $('#gente').replaceChildren(ico('gente'), J.solo ? h('span', { className: 'so' }, 'Modo solo') : h('span', {}, String(gente.size), h('span', { className: 'so' }, ' aqui'))); $('#andar').textContent = eu.an ? 'Descer' : 'Subir'; $('#btandar').title = escadaDe(eu.an).nome; $('#btandar').setAttribute('aria-label', escadaDe(eu.an).nome); $('#btandar').classList.toggle('cima', !eu.an);
  { const n = p.surp, b = $('#surpresa'); b.hidden = !n || !!eu.foco; if (n) b.replaceChildren(ico('presente'), n > 1 ? `Abrir surpresa (${n})` : 'Abrir surpresa'); }
  $('#missoes').replaceChildren(h('span', {}, 'Missões de hoje'), h('span', { className: 'bolinhas', 'aria-label': `${p.missoes.filter(m => m.feita).length} de 3` }, p.missoes.map(m => h('i', { className: m.feita ? 'sim' : '' })))); passo();
}
function passo() {
  const p = J.perfil, z = id => ZONAS.find(q => painelDe(q) === id && q.an === eu.an) ?? ZONAS.find(q => q.id === id); let s = null; proximaZona = null;
  const falta = p.missoes.find(m => !m.feita && !['min'].includes({ m15: 'min', m25: 'min', m40: 'min' }[m.id]));
  if (roda) s = null; else if (pe(p).pronto && !eu.foco) s = { id: 'pe', t: 'Seu café amadureceu', d: 'O pé está carregado. É só colher.', b: 'Colher', f: () => net.manda('colhe') };
  else if (!p.checkin) s = { id: 'c', t: 'Pronto para estudar?', d: 'Escolha o assunto e o tempo. A mesa e o relógio são por conta da casa.', b: 'Estudar', f: () => paineis.abre('estudar') };
  else if (eu.foco) s = null; else if (p.hoje.min < p.checkin.meta) s = { id: 's', t: p.hoje.min ? `Faltam ${p.checkin.meta - p.hoje.min} minutos` : 'Hora de começar', d: p.checkin.obj || `Meta de hoje: ${p.checkin.meta} min de ${TEMAS[p.checkin.tema].toLowerCase()}.`, b: p.hoje.min ? 'Continuar' : 'Estudar', f: () => paineis.abre('estudar') };
  else if (falta) { const alvo = { lic: 'trilhas', rod: 'roda', des: 'trilhas', caf: 'cardapio' }[falta.id]; s = { id: falta.id, t: falta.nome, d: 'Missão de hoje, vale 15 grãos.', b: falta.id === 'fal' ? 'Abrir o chat' : falta.id === 'dia' ? 'Estudar mais um pouco' : 'Ir até lá', f: falta.id === 'fal' ? () => $('#fala').focus() : falta.id === 'dia' ? () => paineis.abre('estudar') : falta.id === 'des' ? () => vaiPara(z('trilhas').x, z('trilhas').z, () => paineis.abre('desafio'), z('trilhas').an) : () => vaiZona(z(alvo)), zona: alvo && z(alvo) }; }
  else s = { id: 'ok', t: 'Dia completo', d: `Volte amanhã para fazer ${p.seq + 1} dias seguidos.` };
  proximaZona = s?.zona ?? (s?.cadeira ? 'cadeira' : null); const ch = JSON.stringify([s?.t, s?.d]); if (ch !== ultimoPasso) { ultimoPasso = ch; $('#passo').replaceChildren(...(s ? [h('b', {}, s.t), h('p', {}, s.d), s.b ? h('button', { onclick: s.f }, s.b) : ''] : [])); } $('#missoes').hidden = !!roda || !!eu.foco;
}
function mudaAcoes() {
  const b = (i, t, f, c = '') => h('button', { className: c, onclick: f, title: t, 'aria-label': t }, ico(i), h('span', { className: 'rot' }, t)), e = (i, t, k) => h('button', { onclick: () => net.manda('emote', { e: k }), title: t, 'aria-label': t }, ico(i));
  $('#acoes').replaceChildren(...[!eu.foco && b('foco', 'Estudar', () => paineis.abre('estudar'), 'principal'), eu.foco && b('livro', 'Trilhas', () => paineis.abre('trilhas'), 'principal'), eu.s >= 0 ? b('cadeira', 'Levantar', levanta) : b('cadeira', 'Sentar', () => sentaPerto(cadeiraLivre())), e('mao', 'Acenar (1)', 'acenar'), e('riso', 'Rir (2)', 'rir'), e('palmas', 'Aplaudir (3)', 'palmas'), e('danca', 'Dançar (4)', 'dancar')].filter(Boolean));
}
// quem está no outro andar recebe o convite, mas não as perguntas
const quizLonge = () => !!roda && roda.fase !== 'chamada' && eu?.an !== zonaRoda.an;
function mudaRoda(r) {
  const antes = roda; roda = r; const q = $('#quiz'), rz = zonaRoda; if (!r) { q.hidden = true; C.acende('nada'); if (antes) hud(); return; } q.hidden = quizLonge(); const longe = !eu || eu.an !== rz.an || Math.hypot(eu.x - rz.x, eu.z - rz.z) > 5; C.acende(r.fase === 'resposta' ? 'certa' : 'todos', r.certa); if (r.fase === 'pergunta' && !q.hidden) som.toca('clique');
  const tempo = h('div', { className: 'tempo' }, h('i')), corpo = [];
  if (r.fase === 'chamada') corpo.push(h('h2', {}, r.por === J.perfil.nome ? 'Chamando a turma' : `${r.por} chamou uma Roda de Perguntas na biblioteca`), h('p', {}, 'Cinco perguntas. Responda andando até um dos tapetes coloridos.'), longe && h('button', { className: 'principal', onclick: () => vaiPara(rz.x, rz.z, null, rz.an) }, 'Quero jogar'));
  if (r.p) corpo.push(h('small', {}, `Pergunta ${r.i + 1} de ${r.n}`), h('h2', {}, r.p.p), h('div', { className: 'op' }, r.p.o.map((o, i) => h('button', { style: `--c:${TAPETES[i].cor}`, className: r.fase === 'resposta' ? i === r.certa ? 'certa' : 'fraca' : '', disabled: r.fase !== 'pergunta', onclick: () => vaiPara(TAPETES[i].x + Math.random() * .8 - .4, TAPETES[i].z + Math.random() * .8 - .4, null, rz.an) }, h('b', {}, TAPETES[i].letra), h('span', {}, o)))), r.fase === 'resposta' && h('p', {}, r.x));
  if (r.fase === 'podio') { corpo.length = 0; corpo.push(h('h2', {}, 'Fim da roda'), r.pontos.length ? h('ol', {}, r.pontos.map(p => h('li', {}, h('b', {}, p.nome), ` ${p.pts} pontos`))) : h('p', {}, 'Ninguém pisou nos tapetes desta vez.')); if (r.pontos[0]) { const g = gente.get(r.pontos[0].id); if (g) festa(g, 1.7, 30); } }
  q.replaceChildren(tempo, ...corpo.filter(Boolean)); passo();
}
function animaRoda() { if (!roda) return; const k = Math.max(0, Math.min(1, (roda.ate - net.agora()) / (roda.ate - roda.ini))), i = $('#quiz .tempo i'); if (i) i.style.width = k * 100 + '%'; if (roda.fase === 'pergunta') { const t = eu.s >= 0 ? -1 : tapeteEm(eu.x, eu.z, eu.an);[...document.querySelectorAll('#quiz .op button')].forEach((b, n) => b.classList.toggle('aqui', n === t)); } }

J.retrato = it => it.tipo === 'placa' ? h('div', { className: 'amostra nome ' + it.id }, h('b', {}, J.perfil.nome)) : h('img', { alt: '', src: `enfeites/${it.id}.webp` });

// ---------- entrada ----------
let desvio = 0, modo = 'entrada', prev = null, avatar = null;
function previa(av, salvou) { if (modo === 'entrada') { prev?.veste(avatar, {}); return; } if (av) { eu.p.veste(av, eu.usa); J.vendo = true; } else if (J.vendo) { J.vendo = false; if (!salvou) eu.p.veste(eu.av, eu.usa); } } J.previa = previa;
function telaEntrada(achado, recado) {
  let servidor = achado.url ?? null, pronto = !achado.espera, querendo = false; // o servidor pode estar acordando enquanto a pessoa escolhe quem vai ser
  avatar = guarda.le('av') ? arrumaAvatar(guarda.le('av')) : sorteiaAvatar(); $('#nome').value = guarda.le('nome', '');
  J.escolhe = () => { // a tela de escolher o personagem: só na primeira vez, ou se algo impedir a entrada direta
    if (!$('#entrada').hidden || modo === 'jogo') return; document.body.classList.remove('carregando'); prev = new Pessoa(avatar, {}); C.retrato(prev); const c = criador(avatar, () => { previa(); prev.pronta?.then(() => prev?.emote('acenar')); }); $('#opcoes').replaceChildren(c.cx); $('#sortear').onclick = () => c.sorteia(); $('#entrada').hidden = false; if (!toque) $(J.comLogin ? '#entrar' : '#nome').focus();
  };
  // com login, o nome vem do GitHub; sem login (rodando no seu computador ou sozinho), a pessoa escolhe
  J.comLogin = achado.login ?? !!achado.espera;
  J.pinta = () => {
    const com = J.comLogin, c = com ? conta() : null; $('#entrar').replaceChildren(...(com && !c ? [ico('github'), 'Entrar com o GitHub'] : ['Entrar na cafeteria'])); $('#camponome').hidden = $('#nome').disabled = com; $('#conta').hidden = !com;
    $('#conta').replaceChildren(...(c ? ['Você entra como ', h('b', {}, c.login), '. ', h('button', { type: 'button', className: 'link', onclick: J.troca }, 'Usar outra conta')] : ['Seu nome aqui dentro é o seu usuário do GitHub. O jogo só lê o que já é público no seu perfil.']));
    $('#sozinho').hidden = com; $('#tenho').textContent = com ? 'Jogar sozinho, sem conta' : 'Já tenho um código'; $('#tenho').hidden = !com && (!!guarda.le('chave') || !$('#campocodigo').hidden);
  };
  J.pinta(); if (recado) { $('#erro').textContent = recado; $('#erro').hidden = false; }
  $('#tenho').onclick = () => { if (J.comLogin) return $('#sozinho').onclick(); $('#campocodigo').hidden = false; $('#tenho').hidden = true; $('#codigo').focus(); };
  const mostraEspera = setTimeout(() => { $('#acorda').hidden = pronto; if (!pronto && $('#entrada').hidden) { $('#carga p').textContent = 'A cafeteria está acordando, pode levar 1 minuto…'; $('#semesperar').hidden = false; } }, 2500), acordou = () => { pronto = true; clearTimeout(mostraEspera); $('#acorda').hidden = $('#semesperar').hidden = true; };
  achado.espera?.then(s => { if (pronto) return; servidor = s?.url ?? null; J.comLogin = !!s?.login; acordou(); J.pinta(); if (!s) { $('#erro').textContent = 'A cafeteria não acordou agora. Dá para entrar sozinho e tentar de novo mais tarde.'; $('#erro').hidden = false; $('#entrar').textContent = 'Entrar sozinho'; $('#entrar').disabled = false; J.escolhe(); } else if (querendo) entra(); });
  $('#semesperar').onclick = $('#sozinho').onclick = () => { if (!$('#criar').reportValidity()) return; servidor = null; J.comLogin = false; acordou(); som.abre(); J.musica.liga(); entra(); };
  $('#criar').onsubmit = e => { e.preventDefault(); $('#erro').hidden = true; $('#entrar').disabled = true; som.abre(); J.musica.liga(); if (pronto) return entra(); querendo = true; $('#entrar').textContent = 'Acordando a cafeteria…'; $('#acorda').hidden = false; };
  function entra() { $('#entrar').disabled = true; if (J.comLogin && !conta()) { guarda.poe('av', avatar); $('#entrar').textContent = 'Abrindo o GitHub…'; return vaiLogin(servidor); } $('#entrar').textContent = 'Entrar na cafeteria'; const cod = $('#codigo').value.trim(); net?.fecha(); J.servidor = servidor; net = conecta({ servidor, oi: () => ({ nome: guarda.le('nome') && eu ? guarda.le('nome') : $('#nome').value || conta()?.login || 'Dev', av: eu ? eu.av : avatar, passe: J.comLogin ? guarda.le('passe', '') : undefined, chave: cod && !eu ? cod : guarda.le('chave', ''), codigo: cod && !eu ? 1 : 0, copia: servidor && !(cod && !eu) ? guarda.le(ondeCopia()) ?? undefined : undefined, numeros: servidor ? guarda.le('numeros') ?? undefined : undefined }), aoReceber: m => { try { M[m.t]?.(m); } catch (x) { console.error(m.t, x); } }, aoCair: n => { $('#rede').textContent = n > 2 ? 'Sem conexão com a cafeteria. Tentando de novo…' : 'Reconectando…'; $('#rede').hidden = modo !== 'jogo'; if (modo !== 'jogo') { $('#erro').textContent = 'Não consegui falar com a cafeteria. Tentando de novo…'; $('#erro').hidden = false; J.escolhe(); } } }); J.solo = net.solo; J.manda = net.manda; };
  if (PREVIA) { J.comLogin = false; $('#nome').value = 'Visitante'; entra(); }
  else if (!recado && guarda.le('av') && (J.comLogin ? conta() : guarda.le('nome'))) { // o navegador só solta o som depois do primeiro toque
    const toca = () => { removeEventListener('pointerdown', toca); removeEventListener('keydown', toca); som.abre(); if (!J.musica.tocando) J.musica.liga(); }; addEventListener('pointerdown', toca); addEventListener('keydown', toca);
    if (pronto) entra(); else querendo = true;
  } else J.escolhe();
}

// ---------- controles ----------
function controles() {
  const cv = $('#mundo'), dedos = new Map(); let ini = null, abre = null, mx = -1, my = -1, arr = null;
  const usa = q => { if (!q) return; J.querSentar = null; if (caminho?.escada || travado) return; if (q.telao) return paineis.abre('anuncio', q.telao); if (q.zona) return vaiZona(q.zona); if (q.assento != null) return sentaPerto(q.assento); if (q.pessoa) { if (q.pessoa === eu) return paineis.abre('perfil'); return net.manda('ver', { id: q.pessoa.id }); } if (q.chao) { vaiPara(...q.chao); C.marca(...q.chao); } };
  cv.addEventListener('pointerdown', e => { if (modo !== 'jogo' || J.tour) return; document.activeElement?.blur(); cv.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); ini = dedos.size === 1 ? [e.clientX, e.clientY, e.button] : null; abre = arr = null; });
  // um dedo ou o mouse apertado arrasta a tela; dois dedos arrastam e aproximam
  cv.addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY; if (!dedos.has(e.pointerId)) return; dedos.set(e.pointerId, [mx, my]);
    if (dedos.size === 2) { const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; if (abre) { C.arrasta(x - abre[1], y - abre[2]); C.zoom(abre[0] / d, x, y); } abre = [d, x, y]; return; }
    if (ini && Math.hypot(mx - ini[0], my - ini[1]) > (e.pointerType === 'mouse' ? 6 : 12)) { arr = { x: ini[0], y: ini[1], t: e.timeStamp, vx: 0, vy: 0 }; ini = null; cv.style.cursor = 'grabbing'; }
    if (arr) { const dx = mx - arr.x, dy = my - arr.y, dt = Math.max(1, e.timeStamp - arr.t) / 1000, k = Math.min(1, dt * 18); C.arrasta(dx, dy); arr.vx += (dx / dt - arr.vx) * k; arr.vy += (dy / dt - arr.vy) * k; arr.x = mx; arr.y = my; arr.t = e.timeStamp; }
  });
  const solta = e => { dedos.delete(e.pointerId); if (arr) { if (e.timeStamp - arr.t < 60) C.lanca(arr.vx, arr.vy); arr = null; cv.style.cursor = 'grab'; } abre = null; if (ini && !ini[2] && e.type === 'pointerup' && eu) usa(C.pega(e.clientX, e.clientY, [...gente.values()])); ini = null; }; cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta); cv.addEventListener('pointerleave', () => { mx = -1; }); cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { e.preventDefault(); if (modo !== 'jogo' || J.tour) return; const d = e.deltaY * (e.deltaMode ? 33 : 1); C.zoom(Math.exp(Math.max(-140, Math.min(140, d)) * (e.ctrlKey ? .008 : .0016)), e.clientX, e.clientY); }, { passive: false });
  addEventListener('keydown', e => { if (modo !== 'jogo') return; const k = e.key.toLowerCase(); if (J.tour) return tour.tecla(k); if (relogio.cheia) { if (k === 'escape') relogio.fecha(); return; } if (k === 'escape') { if (paineis.aberto) paineis.fecha(); else document.activeElement?.blur(); return; } if (digitando() || e.ctrlKey || e.metaKey || e.altKey) return; const botao = document.activeElement?.tagName === 'BUTTON' || document.activeElement?.tagName === 'A'; if (k === 'enter' && !botao) { e.preventDefault(); $('#fala').focus(); return; } if (k.startsWith('arrow')) e.preventDefault(); teclas.add(k); if (e.repeat) return; if (k === 'e' && perto) perto.f(); if (k === '+' || k === '=') C.zoom(.8); if (k === '-') C.zoom(1.25); if (k === 'c') C.centra(); if (k === 'v') $('#btrua').click(); const em = { 1: 'acenar', 2: 'rir', 3: 'palmas', 4: 'dancar' }[k]; if (em) net.manda('emote', { e: em }); });
  addEventListener('keyup', e => teclas.delete(e.key.toLowerCase())); addEventListener('blur', () => teclas.clear());
  $('#falar').onsubmit = e => { e.preventDefault(); const f = $('#fala'); if (f.value.trim()) { net.manda('chat', { m: f.value }); f.value = ''; } else f.blur(); }; $('#falar button').append(ico('envia')); $('#perfil').onclick = () => paineis.abre('perfil'); $('#missoes').onclick = $('#valores').onclick = () => paineis.abre('hoje'); $('#btajuda').textContent = '?'; $('#btajuda').onclick = () => paineis.abre('ajuda'); $('#btmusica').onclick = () => paineis.abre('vitrola'); $('#surpresa').onclick = () => net.manda('abre');
  for (const [id, i, f] of [['btmais', 'mais', () => C.zoom(.75)], ['btmenos', 'menos', () => C.zoom(1.33)], ['btcentro', 'mira', () => C.centra()], ['btrua', 'rua', () => { if (C.cam.rua) C.centra(); else C.rua(); }], ['btandar', 'escada', () => { if (eu) vaiEscada(); }]]) { $('#' + id).append(ico(i)); $('#' + id).onclick = f; }
  let perto = null, ult = '', cont = 0;
  return () => { // o que dá para fazer aqui, e a etiqueta de quem está sob o mouse
    if (++cont % 6 === 0) { perto = null; if (eu.s < 0 && !caminho && !travado && !paineis.aberto && !roda && !J.tour) { let d = 1.15; for (const z of ZONAS) { if (z.an !== eu.an) continue; const q = Math.hypot(z.x - eu.x, z.z - eu.z); if (q < (z.raio ?? 1.15) && q < d + (z.raio ?? 0)) { d = q; perto = { t: z.nome, em: z.alvo, f: () => { if (z.id === 'subir' || z.id === 'descer') return vaiEscada(); olha(z.alvo[0], z.alvo[2]); paineis.abre(painelDe(z)); } }; } } if (!perto) { let i = -1, d2 = .75; const oc = new Set([...gente.values()].map(g => g.s)); ASSENTOS.forEach((a, k) => { if (a.an !== eu.an) return; const q = Math.min(Math.hypot(a.sai[0] - eu.x, a.sai[1] - eu.z), Math.hypot(a.x - eu.x, a.z - eu.z)); if (q < d2 && !oc.has(k)) { d2 = q; i = k; } }); if (i >= 0) { const a = ASSENTOS[i]; perto = { t: 'Sentar', em: [a.x, a.y + 1, a.z], f: () => sentaPerto(i) }; } } } }
    let et = perto && { ...perto, k: 1 }; if (!toque && !J.tour && mx >= 0 && !dedos.size && cont % 4 === 0) { const q = C.pega(mx, my, [...gente.values()]); J.sob = q?.telao ? { t: !q.telao.anuncio || q.telao.anuncio === CONVITE ? 'Anuncie neste telão' : 'Publicidade: ' + q.telao.anuncio.marca, em: q.telao.em } : q?.zona ? { t: q.zona.nome, em: q.zona.alvo } : q?.assento != null && ![...gente.values()].some(g => g.s === q.assento) ? { t: 'Sentar aqui', em: [ASSENTOS[q.assento].x, ASSENTOS[q.assento].y + .9, ASSENTOS[q.assento].z] } : null; cv.style.cursor = q && !q.chao ? 'pointer' : 'grab'; } if (mx < 0 || J.tour) J.sob = null; if (J.sob) et = J.sob.t === perto?.t ? et : J.sob;
    const el = $('#etiqueta'); el.hidden = !et || (roda && !J.sob); if (et) { const ch = et.t + (et.k ? 1 : 0); if (ch !== ult) { ult = ch; el.replaceChildren(et.k && !toque ? h('kbd', {}, 'E') : '', et.t); } const [x, y] = C.naTela(...et.em); el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; }
  };
}
function mostraMusica(f) { $('#btmusica').replaceChildren(ico('nota'), h('span', {}, f ? f.nome : 'Sem música')); $('#btmusica').setAttribute('aria-label', f ? `Música: ${f.nome}` : 'Sem música'); }

// ---------- laço ----------
async function comeca() {
  const recado = voltaDoLogin();
  C = await criaCena($('#mundo'), k => { $('#carga i').style.width = k * 100 + '%'; }); const achado = await achaServidor(); J.musica = criaMusica(() => net?.agora() ?? Date.now(), mostraMusica); paineis = criaPaineis(J); mostraMusica(null); J.paineis = paineis;
  relogio = criaRelogio(J, { eu: () => eu, agora: () => net?.agora() ?? Date.now(), estudando: () => [...gente.values()].filter(g => g.foco && !g.foco.pausa).length, mesa: () => { const m = ASSENTOS[eu.s]?.mesa; return [...gente.values()].filter(g => g !== eu && g.foco && !g.foco.pausa && ASSENTOS[g.s]?.mesa === m).length; } });
  tour = criaTour(J, C, comecar => { hud(); if (comecar) paineis.abre('estudar', 15); });
  barista.p = new Pessoa({}, {}, BARISTA); C.cena.add(barista.p.raiz);
  const etiqueta = controles(); telaEntrada(achado, recado); let antes = performance.now(), hora = 0; const fixo = new URLSearchParams(location.search).get('hora');
  const quadro = agora => { requestAnimationFrame(quadro); const dt = Math.min(.05, (agora - antes) / 1000), t = agora / 1000; C.mede((agora - antes) / 1000); antes = agora; if ((hora -= dt) < 0) { hora = 20; const d = new Date(); C.hora(fixo ? +fixo : d.getHours() + d.getMinutes() / 60); }
    if (J.telaCheia && eu) return relogio.atualiza(); // na tela de foco o café descansa, e o computador também
    animaBarista(dt, t); C.atualiza(dt, t);
    barista.p.raiz.visible = modo === 'jogo' && !C.andar; if (modo === 'entrada') { if (prev) { prev.raiz.rotation.y = .18 + Math.sin(t * .5) * .3; prev.anima(dt, t, 0); } }
    else if (eu) { const lado = paineis.aberto && innerWidth > 820 ? $('#painel').offsetWidth / 2 : 0; desvio += (lado - desvio) * (1 - Math.exp(-7 * dt)); C.cam.desvio = desvio; move(dt); for (const g of gente.values()) g.anda(dt, t); C.segue(eu.p.raiz.position.x, eu.p.raiz.position.y, eu.p.raiz.position.z, dt); $('#btcentro').hidden = !C.cam.solta; const lb = C.cam.rua ? 'Voltar ao café' : 'Ver a cidade', eb = $('#btrua span:not(.ico)'); if (eb.textContent !== lb) eb.textContent = lb; $('#btrua').hidden = !C.cidade; etiqueta(); relogio.atualiza(); animaRoda(); contaTeloes(dt); let a = null; if (J.tour) a = tour.alvo; else if (proximaZona && !caminho && !paineis.aberto) { if (proximaZona === 'cadeira') { if (!(J.cad >= 0) || Math.random() < .02) J.cad = cadeiraLivre(); const s = ASSENTOS[J.cad]; a = s && s.an === eu.an && [s.x, s.y + 1.05, s.z]; } else if (proximaZona.an !== eu.an) { const e = escadaDe(eu.an).alvo; a = [e[0], e[1] + .2, e[2]]; } else if (Math.hypot(proximaZona.x - eu.x, proximaZona.z - eu.z) > 1.3) a = [proximaZona.alvo[0], proximaZona.alvo[1] + .2, proximaZona.alvo[2]]; } const pino = $('#pino'); pino.hidden = !a; if (a) { const [x, y] = C.naTela(a[0], a[1], a[2]); pino.style.transform = `translate(${x}px,${y - 6 - Math.abs(Math.sin(t * 2.6)) * 7}px)`; } }
    C.desenha();
  };
  requestAnimationFrame(quadro); if (new URLSearchParams(location.search).has('teste')) globalThis.CAFE = { C, J, gente, get eu() { return eu; }, get net() { return net; }, vaiPara, vaiZona, vaiEscada, sentaPerto, paineis, ZONAS, barista, relogio, tour };
}
comeca().catch(e => { console.error(e); $('#carga p').textContent = 'Não deu para abrir a cafeteria. Seu navegador precisa de WebGL. Recarregue a página para tentar de novo.'; });
