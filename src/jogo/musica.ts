// Música de fundo: gravações reais, tocadas em sequência pelo relógio. Quem escolhe a mesma estação ouve a mesma parte.
import { ESTACOES, FAIXAS, type Estacao, type Faixa } from './faixas.js';
import type { Par } from './tipos.js';
import { guarda } from './rede.js';

/** O que a pessoa escolheu ouvir. v: versão deste formato. */
interface Gosto {
  estacao: Estacao;
  volume: number;
  v: number;
}
export type Musica = ReturnType<typeof criaMusica>;
export function criaMusica(agora: () => number, aoMudar: (f: Faixa | null) => void) {
  const est = guarda.le<Gosto>('musica', { estacao: 'noite', volume: 0.45, v: 2 }),
    altura = () => Math.min(1, est.volume * (forte ? 1 : (atual?.som ?? 1)));
  if (est.v !== 2) {
    if (est.estacao === 'jazz') est.estacao = 'noite';
    est.v = 2;
  } // o jazz de big band era o padrão antigo
  let audio: HTMLAudioElement | null = null,
    atual: Faixa | null = null,
    ligada = false,
    vez = 0,
    forte = false;
  const podeOgg = !!document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"');
  const lista = (id: Estacao) => FAIXAS.filter(f => f.estacao === id && (podeOgg || !f.arq.endsWith('.ogg')));
  function noAr(): { f: Faixa; t: number } | null {
    const l = lista(est.estacao);
    const primeira = l[0];
    if (!primeira) return null;
    const total = l.reduce((s, f) => s + f.dur, 0);
    let t = (agora() / 1000) % total;
    for (const f of l) {
      if (t < f.dur) return { f, t };
      t -= f.dur;
    }
    return { f: primeira, t: 0 };
  }
  const some = (a: HTMLAudioElement) => {
    const v0 = a.volume;
    let k = 1;
    const i = setInterval(() => {
      k -= 0.1;
      if (k <= 0) {
        clearInterval(i);
        a.pause();
        a.removeAttribute('src');
        a.load();
      } else a.volume = v0 * k;
    }, 60);
  };
  function toca() {
    const n = ++vez;
    if (audio) some(audio);
    audio = null;
    atual = null;
    const x = ligada && noAr();
    if (!x) {
      aoMudar(null);
      return;
    }
    const a = (audio = new Audio('musica/' + x.f.arq));
    a.preload = 'auto';
    a.volume = 0;
    atual = x.f;
    forte = x.f.som > 1 && amplifica(a, x.f.som);
    a.addEventListener(
      'loadedmetadata',
      () => {
        if (x.t > 3 && x.t < a.duration - 8) a.currentTime = x.t;
      },
      { once: true },
    );
    a.addEventListener('ended', () => {
      if (n === vez) toca();
    });
    a.addEventListener('error', () => {
      if (n === vez) setTimeout(() => n === vez && toca(), 15000);
    });
    a.play()
      .then(() => {
        let k = 0;
        const i = setInterval(() => {
          if (n !== vez || (k += 0.06) >= 1) {
            clearInterval(i);
            if (n === vez) a.volume = altura();
          } else a.volume = altura() * k;
        }, 70);
        aoMudar(x.f);
      })
      .catch(() => {
        if (n === vez) {
          ligada = false;
          aoMudar(null);
        }
      });
  }
  const salva = () => guarda.poe('musica', est);
  return {
    liga() {
      ligada = true;
      toca();
    },
    estacao(id: Estacao) {
      est.estacao = id;
      salva();
      ligada = true;
      toca();
    },
    volume(v: number) {
      est.volume = v;
      if (audio) audio.volume = altura();
      salva();
    },
    get est() {
      return est;
    },
    get atual() {
      return atual;
    },
    get tocando() {
      return !!audio && !audio.paused;
    },
    ESTACOES,
  };
}
// gravação antiga ou ao vivo, muito baixa: sobe o som sem estourar
let saida: DynamicsCompressorNode | undefined;
function amplifica(a: HTMLAudioElement, ganho: number) {
  if (!ctx) return false;
  ctx.resume();
  try {
    if (!saida) {
      saida = ctx.createDynamicsCompressor();
      saida.threshold.value = -9;
      saida.ratio.value = 12;
      saida.connect(ctx.destination);
    }
    const g = ctx.createGain();
    g.gain.value = ganho;
    ctx.createMediaElementSource(a).connect(g).connect(saida);
    a.addEventListener('emptied', () => g.disconnect(), { once: true });
    return true;
  } catch {
    return false;
  }
}
// sinais curtos do jogo (moeda, sino, acerto)
let ctx: AudioContext | undefined;
type Som = 'moeda' | 'sino' | 'certo' | 'errado' | 'clique' | 'nivel';
export const som = {
  ligado: true,
  abre() {
    ctx ??= new AudioContext();
    ctx.resume();
  },
  toca(tipo: Som) {
    if (!ctx || !this.ligado) return;
    const NOTAS: Record<Som, Par[]> = {
      moeda: [
        [880, 0],
        [1320, 0.07],
      ],
      sino: [
        [660, 0],
        [990, 0.16],
        [1320, 0.32],
      ],
      certo: [
        [660, 0],
        [880, 0.08],
        [1100, 0.16],
      ],
      errado: [
        [240, 0],
        [200, 0.12],
      ],
      clique: [[520, 0]],
      nivel: [
        [523, 0],
        [659, 0.1],
        [784, 0.2],
        [1047, 0.3],
      ],
    };
    for (const [f, d] of NOTAS[tipo]) {
      const o = ctx.createOscillator(),
        g = ctx.createGain(),
        t = ctx.currentTime + d;
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0005, t + (tipo === 'sino' ? 0.9 : 0.28));
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1);
    }
  },
};
