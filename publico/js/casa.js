// A sala: quem está, onde está, quanto estudou e o que ganhou.
// Não sabe nada de rede. No servidor ela conversa por WebSocket; no modo solo, roda dentro do navegador.
import { ASSENTOS, ENTRADA, RODA, SALA, tapeteEm } from './planta.js';
import { CARDAPIO, GRAO_MINUTO, LOJA, META_CASA, METAS, MIN_BONUS, PREMIO_MISSAO, SELOS, TEMAS, XP_MINUTO, arrumaAvatar, missoesDe, nivel, numeroDoDia } from './regras.js';
import { LICOES, PERGUNTAS } from './licoes.js';
import { desafioDe } from './desafios.js';

const EMOTES = new Set(['acenar', 'rir', 'palmas', 'dancar']);
export const limpa = (s, n) => String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);
const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, Math.round(v * 1000) / 1000)) : null;
const somaDias = (dia, n) => new Date(Date.parse(dia + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const segundaDe = dia => { const d = new Date(dia + 'T12:00:00Z').getUTCDay(); return somaDias(dia, -((d + 6) % 7)); };
const sorteia = l => { for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; } return l; };

/**
 * dados: { pessoas: {}, mural: [] }   gravar(): avisa que algo mudou
 * identifica(chave) devolve [idSecreto, chave]; no servidor o id é um hash, para o arquivo não guardar a chave.
 */
export function criaCasa({ dados, gravar = () => {}, identifica, max = 40, fuso = 'America/Sao_Paulo', velocidade = 1 }) {
  dados.pessoas ??= {}; dados.mural ??= []; dados.casa ??= {};
  // quem só passou uma vez, sem estudar nada, sai do arquivo depois de 60 dias
  const corte = somaDias(new Date().toISOString().slice(0, 10), -60);
  for (const [id, p] of Object.entries(dados.pessoas)) if (!p.total && p.xp < 60 && (p.visto || '') < corte) delete dados.pessoas[id];
  const gente = new Map(), conversa = []; let proximo = 1, roda = null, relogios = [];
  const formato = new Intl.DateTimeFormat('sv-SE', { timeZone: fuso });
  const hoje = () => formato.format(new Date());
  const todos = (o, menos) => { for (const j of gente.values()) if (j !== menos) j.manda(o); };
  const depois = (f, ms) => { const t = setTimeout(f, ms / velocidade); t.unref?.(); relogios.push(t); if (relogios.length > 200) relogios = relogios.slice(-60); return t; };

  // ---------- perfil ----------
  const diaDe = (p, dia = hoje()) => (p.dias[dia] ??= { min: 0, lic: 0, rod: 0, des: 0, dia: 0, caf: 0, fal: 0, feitas: [] });
  const novoPerfil = () => ({ nome: '', av: {}, xp: 0, graos: 0, dias: {}, licoes: {}, itens: [], usa: {}, seq: 0, melhor: 0, ultimo: '', folga: '', selos: 0, total: 0, criado: hoje() });
  function placar() {
    const ini = segundaDe(hoje());
    return Object.values(dados.pessoas).map(p => ({ nome: p.nome, n: nivel(p.xp).n, min: Math.floor(Object.entries(p.dias).reduce((s, [d, v]) => d >= ini ? s + v.min : s, 0)) })).filter(p => p.min > 0).sort((a, b) => b.min - a.min).slice(0, 8);
  }
  const casaHoje = () => { const d = hoje(); if (dados.casa.dia !== d) dados.casa = { dia: d, min: 0, ok: false }; return dados.casa; };
  const resumoCasa = () => ({ min: Math.floor(casaHoje().min), meta: META_CASA, ok: casaHoje().ok });
  function perfilPara(p) {
    const h = hoje(), d = diaDe(p, h), viva = p.ultimo === h || p.ultimo === somaDias(h, -1) || (p.ultimo === somaDias(h, -2) && p.folga !== segundaDe(h));
    const { dias, ...resto } = p;
    return { ...resto, nivel: nivel(p.xp), seq: viva ? p.seq : 0, hoje: { ...d, min: Math.floor(d.min) }, dia: h, checkin: d.checkin ?? null, missoes: missoesDe(h).map(m => ({ id: m.id, nome: m.nome, n: m.n, tem: Math.min(m.n, Math.floor(d[m.campo] || 0)), feita: d.feitas.includes(m.id) })),
      calendario: Array.from({ length: 28 }, (_, i) => { const q = somaDias(h, i - 27), v = dias[q]; return { d: q, c: !!v?.checkin, min: Math.floor(v?.min || 0) }; }) };
  }
  const mandaPerfil = j => j.manda({ t: 'perfil', p: perfilPara(j.p) });
  // o que os outros enxergam
  const publico = j => ({ id: j.id, nome: j.nome, av: j.p.av, usa: j.p.usa, n: nivel(j.p.xp).n, x: j.x, z: j.z, r: j.r, a: j.a, s: j.s, foco: j.foco ? { ini: j.foco.ini, fim: j.foco.fim, tema: j.foco.tema } : null, xic: j.xic });

  function ganha(j, { xp = 0, graos = 0, por = '' }) {
    const antes = nivel(j.p.xp).n; j.p.xp += xp; j.p.graos += graos;
    if (por) j.manda({ t: 'ganhou', xp, graos, por });
    const n = nivel(j.p.xp); if (n.n > antes) { j.manda({ t: 'subiu', n: n.n, titulo: n.titulo }); todos({ t: 'festa', id: j.id, n: n.n }); }
    gravar();
  }
  function confere(j) { // missões completas viram prêmio na hora
    const d = diaDe(j.p);
    for (const m of missoesDe(hoje())) if (!d.feitas.includes(m.id) && (d[m.campo] || 0) >= m.n) { d.feitas.push(m.id); ganha(j, { xp: 20, graos: PREMIO_MISSAO, por: `Missão: ${m.nome}` }); if (d.feitas.length === 3) ganha(j, { xp: 30, graos: 20, por: 'As 3 missões do dia!' }); }
    mandaPerfil(j); gravar();
  }
  const conta = (j, campo, n = 1) => { diaDe(j.p)[campo] = (diaDe(j.p)[campo] || 0) + n; confere(j); };

  // ---------- estudo ----------
  // Cada minuto sentado e com o foco ligado vale ponto. Estudar com alguém na mesma mesa rende 20% a mais.
  function credita(j, agora = Date.now()) {
    const f = j.foco; if (!f) return;
    const ate = Math.min(agora, f.fim), min = (ate - f.visto) * velocidade / 60000; if (min <= 0) return; f.visto = ate;
    const mesa = ASSENTOS[j.s]?.mesa, junto = [...gente.values()].some(o => o !== j && o.foco && ASSENTOS[o.s]?.mesa === mesa);
    const doce = Math.min(min, j.bonus?.min ?? 0); let k = 1 + (junto ? .2 : 0) + (doce > 0 ? j.bonus.pct / 100 * doce / min : 0);
    if (j.bonus) { j.bonus.min -= min; if (j.bonus.min <= 0) j.bonus = null; }
    f.min += min; f.junto ||= junto; f.xp += min * XP_MINUTO * k; f.graos += min * GRAO_MINUTO * k; j.p.total += min; diaDe(j.p).min += min;
    const c = casaHoje(); c.min += min;
    if (!c.ok && c.min >= META_CASA) { c.ok = true; todos({ t: 'metacasa' }); for (const o of gente.values()) if (diaDe(o.p).min >= 5) { ganha(o, { graos: 25, por: 'Meta da casa batida!' }); if (o !== j) mandaPerfil(o); } }
    const xp = Math.floor(f.xp), graos = Math.floor(f.graos); if (xp || graos) { f.xp -= xp; f.graos -= graos; f.ganhoXp += xp; f.ganhoGraos += graos; ganha(j, { xp, graos }); }
    confere(j);
  }
  function encerra(j, motivo) {
    const f = j.foco; if (!f) return; credita(j); j.foco = null; clearTimeout(f.alarme);
    const cheio = f.min >= f.meta - .02, extra = cheio ? Math.round(f.meta / 5) : 0; if (extra) ganha(j, { xp: extra, graos: extra });
    j.ultimaSessao = { min: Math.round(f.min), tema: f.tema, contou: false };
    j.manda({ t: 'fimfoco', min: Math.floor(f.min + .02), meta: f.meta, cheio, xp: f.ganhoXp + extra, graos: f.ganhoGraos + extra, junto: f.junto, motivo });
    todos({ t: 'foco', id: j.id, foco: null }); todos({ t: 'casa', casa: resumoCasa(), placar: placar() }); mandaPerfil(j);
  }

  // ---------- Roda de Perguntas ----------
  const estadoRoda = () => roda && { fase: roda.fase, i: roda.i, n: roda.q.length, ate: roda.ate, ini: roda.ini, por: roda.por, p: roda.i >= 0 ? { p: roda.q[roda.i].p, o: roda.q[roda.i].o } : null, certa: roda.fase === 'resposta' ? roda.q[roda.i].o.indexOf(roda.q[roda.i].c) : -1, x: roda.fase === 'resposta' ? roda.q[roda.i].x : '', pontos: Object.values(roda.pontos).sort((a, b) => b.pts - a.pts).slice(0, 6) };
  const fase = (nome, ms, segue) => { roda.fase = nome; roda.ini = Date.now(); roda.ate = roda.ini + ms / velocidade; todos({ t: 'roda', r: estadoRoda() }); depois(segue, ms); };
  function comecaRoda(j, tema) {
    if (roda) return;
    const base = PERGUNTAS.filter(q => tema === 'prog' || tema === 'ia' ? q.tema === tema : true);
    roda = { por: j.nome, i: -1, pontos: {}, q: sorteia([...base]).slice(0, 5).map(q => ({ ...q, o: sorteia([q.c, ...q.e]) })) };
    fase('chamada', 10000, pergunta);
  }
  function pergunta() { roda.i++; fase('pergunta', 15000, responde); }
  function responde() {
    const q = roda.q[roda.i], certa = q.o.indexOf(q.c), votos = [];
    for (const j of gente.values()) {
      const t = j.s >= 0 ? -1 : tapeteEm(j.x, j.z); if (t < 0) continue; votos.push([j.id, t]);
      const pt = (roda.pontos[j.id] ??= { id: j.id, nome: j.nome, pts: 0, seg: 0 });
      if (t === certa) { pt.seg++; pt.pts += 100 + (pt.seg - 1) * 25; const d = diaDe(j.p); d.rod++; const paga = d.rod <= 30; ganha(j, { xp: paga ? 8 : 0, graos: paga ? 3 : 0 }); confere(j); } else pt.seg = 0;
    }
    fase('resposta', 6500, () => roda.i + 1 < roda.q.length ? pergunta() : podio()); todos({ t: 'votos', certa, v: votos });
  }
  function podio() {
    const l = Object.values(roda.pontos).filter(p => p.pts).sort((a, b) => b.pts - a.pts);
    if (l.length > 1) { const j = gente.get(l[0].id); if (j) ganha(j, { xp: 15, graos: 10, por: 'Venceu a Roda de Perguntas!' }); }
    fase('podio', 8000, () => { roda = null; todos({ t: 'roda', r: null }); });
  }

  // ---------- entrada, saída e mensagens ----------
  const VEL = { geral: [40, 90], chat: [.8, 5], emote: [.7, 3], pedir: [.3, 3], licao: [.3, 4], diario: [.05, 2], roda: [.1, 2], compra: [1, 4], avatar: [.3, 3], aplaude: [1, 6], foco: [.5, 5], checkin: [.5, 3], desafio: [.3, 3] };
  function pode(j, tipo) { const [porSeg, cap] = VEL[tipo], t = Date.now(), v = (j.vel[tipo] ??= { f: cap, t }); v.f = Math.min(cap, v.f + (t - v.t) / 1000 * porSeg); v.t = t; if (v.f < 1) return false; v.f--; return true; }
  const aviso = m => todos({ t: 'chat', aviso: true, m });
  const notas = () => dados.mural.slice(-30).map(n => ({ id: n.id, nome: n.nome, m: n.m, min: n.min, tema: n.tema, dia: n.dia, palmas: n.palmas.length }));

  function chega(j, m) {
    const nome = limpa(m.nome, 16); if (nome.length < 2) return j.manda({ t: 'erro', m: 'Escolha um nome com pelo menos 2 letras.' });
    if (gente.size >= max) return j.manda({ t: 'erro', m: 'A cafeteria está lotada. Tente daqui a pouco.' });
    const [id, chave, nova] = identifica(typeof m.chave === 'string' ? m.chave.trim().slice(0, 64) : '');
    let p = dados.pessoas[id];
    if (!p && m.codigo) return j.manda({ t: 'erro', m: 'Não achei esse código. Confira se copiou inteiro.', codigo: true });
    const antigo = [...gente.values()].find(o => o.pid === id); if (antigo) { antigo.manda({ t: 'erro', m: 'Você entrou em outra janela.' }); sai(antigo); antigo.fecha?.(); }
    if (!p) p = dados.pessoas[id] = novoPerfil();
    let n = nome, k = 2; while (Object.entries(dados.pessoas).some(([i, o]) => i !== id && o.nome.toLowerCase() === n.toLowerCase())) n = `${nome.slice(0, 13)} ${k++}`;
    p.nome = n; p.av = arrumaAvatar(m.av); p.visto = hoje(); for (const d of Object.keys(p.dias).sort().slice(0, -120)) delete p.dias[d];
    Object.assign(j, { id: proximo++, pid: id, p, nome: n, x: ENTRADA.x + Math.random() * .8 - .4, z: ENTRADA.z, r: ENTRADA.r, a: 0, s: -1, foco: null, xic: null, bonus: null });
    j.manda({ t: 'bemvindo', id: j.id, chave: nova || chave ? chave : undefined, agora: Date.now(), eu: publico(j), gente: [...gente.values()].map(publico), conversa, perfil: perfilPara(p), casa: resumoCasa(), placar: placar(), mural: notas(), roda: estadoRoda() });
    todos({ t: 'entrou', p: publico(j) }); gente.set(j.id, j); aviso(`${n} entrou na cafeteria`); gravar();
  }
  function sai(j) { if (!j.id || !gente.has(j.id)) return; encerra(j, 'saiu'); gente.delete(j.id); todos({ t: 'saiu', id: j.id }); aviso(`${j.nome} foi embora`); }

  const ACOES = {
    p(j, m) { if (j.s >= 0) return; const x = num(m.x, SALA.x0, SALA.x1), z = num(m.z, SALA.z0, SALA.z1), r = num(m.r, -10, 10); if (x === null || z === null || r === null) return; j.x = x; j.z = z; j.r = r; j.a = m.a ? 1 : 0; j.mexeu = true; },
    sentar(j, m) { const s = ASSENTOS[m.s]; if (!s || j.s === m.s) return; if ([...gente.values()].some(o => o.s === m.s)) return j.manda({ t: 'aviso', m: 'Esse lugar já está ocupado.' }); encerra(j, 'trocou'); j.s = m.s; j.x = s.x; j.z = s.z; j.r = s.r; j.a = 0; todos({ t: 'sentou', id: j.id, s: j.s }); },
    levantar(j) { if (j.s < 0) return; encerra(j, 'levantou'); const s = ASSENTOS[j.s]; j.s = -1; [j.x, j.z] = s.sai; todos({ t: 'levantou', id: j.id, x: j.x, z: j.z }); },
    chat(j, m) { const t = limpa(m.m, 200); if (!t) return; if (!pode(j, 'chat')) return j.manda({ t: 'aviso', m: 'Calma, espere um pouquinho para mandar outra.' }); const o = { t: 'chat', id: j.id, nome: j.nome, m: t }; conversa.push(o); if (conversa.length > 40) conversa.shift(); todos(o); if (!diaDe(j.p).fal) conta(j, 'fal'); },
    emote(j, m) { if (EMOTES.has(m.e) && pode(j, 'emote')) todos({ t: 'emote', id: j.id, e: m.e }); },
    checkin(j, m) {
      if (!pode(j, 'checkin')) return; const h = hoje(), d = diaDe(j.p, h), tema = TEMAS[m.tema] ? m.tema : 'livre', meta = METAS.includes(m.meta) ? m.meta : 25, novo = !d.checkin; d.checkin = { tema, meta, obj: limpa(m.obj, 80) };
      if (novo) {
        const p = j.p, sem = segundaDe(h); // uma falta por semana não quebra a sequência
        if (p.ultimo === somaDias(h, -1)) p.seq++; else if (p.ultimo === somaDias(h, -2) && p.folga !== sem) { p.seq++; p.folga = sem; } else p.seq = 1;
        p.ultimo = h; p.melhor = Math.max(p.melhor, p.seq); p.selos++;
        ganha(j, { xp: 10, graos: 10 + Math.min(10, p.seq), por: p.seq === 1 ? 'Check-in feito! Primeiro dia da sequência' : `Check-in feito! ${p.seq} dias seguidos` });
        if (p.selos >= SELOS) { p.selos = 0; ganha(j, { graos: 50, por: 'Cartão fidelidade completo!' }); }
        todos({ t: 'checkin', id: j.id, seq: p.seq });
      }
      mandaPerfil(j); gravar();
    },
    foco(j, m) {
      if (j.s < 0 || j.foco || !pode(j, 'foco')) return; const min = METAS.includes(m.min) ? m.min : 25, t = Date.now();
      j.foco = { tema: TEMAS[m.tema] ? m.tema : 'livre', meta: min, ini: t, visto: t, fim: t + min * 60000 / velocidade, min: 0, xp: 0, graos: 0, ganhoXp: 0, ganhoGraos: 0, junto: false };
      j.foco.alarme = setTimeout(() => encerra(j, 'tempo'), min * 60000 / velocidade + 60); j.foco.alarme.unref?.();
      todos({ t: 'foco', id: j.id, foco: publico(j).foco });
    },
    parar(j) { encerra(j, 'parou'); },
    diario(j, m) {
      const u = j.ultimaSessao, t = limpa(m.m, 160); if (!u || u.contou || t.length < 4 || !pode(j, 'diario')) return; u.contou = true;
      dados.mural.push({ id: Date.now().toString(36) + j.id, pid: j.pid, nome: j.nome, m: t, min: u.min, tema: u.tema, dia: hoje(), palmas: [] }); if (dados.mural.length > 200) dados.mural.splice(0, dados.mural.length - 200);
      todos({ t: 'mural', mural: notas() }); ganha(j, { xp: 10, graos: 5, por: 'Você contou o que aprendeu' }); conta(j, 'dia');
    },
    aplaude(j, m) {
      const n = dados.mural.find(o => o.id === m.id); if (!n || n.pid === j.pid || n.palmas.includes(j.pid) || !pode(j, 'aplaude')) return; n.palmas.push(j.pid);
      const dono = [...gente.values()].find(o => o.pid === n.pid); if (dono) { ganha(dono, { graos: 1, por: `${j.nome} aplaudiu sua nota` }); mandaPerfil(dono); } else if (dados.pessoas[n.pid]) dados.pessoas[n.pid].graos++;
      todos({ t: 'mural', mural: notas() }); gravar();
    },
    licao(j, m) {
      const l = LICOES[m.id]; if (!l || !Array.isArray(m.r) || !pode(j, 'licao')) return;
      const certas = l.perguntas.map((q, i) => q.c === m.r[i]), n = certas.filter(Boolean).length, antes = j.p.licoes[m.id] || 0, mais = Math.max(0, n - antes);
      if (mais) { j.p.licoes[m.id] = n; ganha(j, { xp: mais * 12, graos: mais * 5, por: n === 3 ? `Lição completa: ${l.nome}` : `Lição: ${n} de 3` }); }
      j.manda({ t: 'licao', id: m.id, certas, n }); if (n >= 2 && mais) conta(j, 'lic'); else mandaPerfil(j);
    },
    desafio(j, m) { const d = diaDe(j.p); if (d.des || m.id !== desafioDe(numeroDoDia(hoje())).id || !pode(j, 'desafio')) return; ganha(j, { xp: 40, graos: 20, por: 'Desafio de código resolvido!' }); conta(j, 'des'); },
    roda(j, m) { if (roda || j.s >= 0 || Math.hypot(j.x - RODA.x, j.z - RODA.z) > 5 || !pode(j, 'roda')) return; comecaRoda(j, m.tema); },
    pedir(j, m) {
      const it = CARDAPIO.find(c => c.id === m.i); if (!it || !pode(j, 'pedir')) return; if (j.p.graos < it.preco) return j.manda({ t: 'aviso', m: 'Faltam grãos. Estude um pouco e volte!' });
      j.p.graos -= it.preco; if (it.bonus) j.bonus = { pct: it.bonus, min: MIN_BONUS }; todos({ t: 'preparo', id: j.id, i: it.id }); j.manda({ t: 'bonus', bonus: j.bonus });
      depois(() => { if (!gente.has(j.id)) return; j.xic = it.id; todos({ t: 'xic', id: j.id, i: it.id }); }, 2600); conta(j, 'caf');
    },
    compra(j, m) { const it = LOJA.find(c => c.id === m.i); if (!it || j.p.itens.includes(it.id) || !pode(j, 'compra')) return; if (j.p.graos < it.preco) return j.manda({ t: 'aviso', m: `Faltam ${it.preco - j.p.graos} grãos.` }); j.p.graos -= it.preco; j.p.itens.push(it.id); j.p.usa[it.tipo] = it.id; todos({ t: 'visual', id: j.id, av: j.p.av, usa: j.p.usa }); mandaPerfil(j); gravar(); },
    usa(j, m) { const it = LOJA.find(c => c.id === m.i); if (!it || !j.p.itens.includes(it.id) || !pode(j, 'compra')) return; if (j.p.usa[it.tipo] === it.id) delete j.p.usa[it.tipo]; else j.p.usa[it.tipo] = it.id; todos({ t: 'visual', id: j.id, av: j.p.av, usa: j.p.usa }); mandaPerfil(j); gravar(); },
    avatar(j, m) { if (!pode(j, 'avatar')) return; j.p.av = arrumaAvatar(m.av); todos({ t: 'visual', id: j.id, av: j.p.av, usa: j.p.usa }); mandaPerfil(j); gravar(); },
    apaga(j) { encerra(j, 'saiu'); delete dados.pessoas[j.pid]; dados.mural = dados.mural.filter(n => n.pid !== j.pid); j.manda({ t: 'apagado' }); gente.delete(j.id); todos({ t: 'saiu', id: j.id }); todos({ t: 'mural', mural: notas() }); j.id = 0; gravar(); },
  };
  function recebe(j, m) {
    j.vel ??= {}; if (!pode(j, 'geral')) return j.fecha?.(1008);
    if (!j.id) { if (m.t === 'oi') chega(j, m); return; }
    if (Object.hasOwn(ACOES, m.t)) ACOES[m.t](j, m);
  }
  const passos = setInterval(() => { const l = []; for (const j of gente.values()) if (j.mexeu) { l.push([j.id, j.x, j.z, j.r, j.a]); j.mexeu = false; } if (l.length) todos({ t: 'ps', l }); }, 100);
  const minutos = setInterval(() => { let algum = false; for (const j of gente.values()) if (j.foco) { credita(j); algum = true; } if (algum) todos({ t: 'casa', casa: resumoCasa(), placar: placar() }); }, 20000 / velocidade);
  passos.unref?.(); minutos.unref?.();
  return { recebe, sai, gente, fecha() { clearInterval(passos); clearInterval(minutos); relogios.forEach(clearTimeout); for (const j of gente.values()) encerra(j, 'fechou'); } };
}
