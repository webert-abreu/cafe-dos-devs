// As músicas da casa. Todas são instrumentais e livres para uso; os créditos completos estão em CREDITOS.md.
export const ESTACOES = [{ id: 'jazz', nome: 'Jazz da casa', nota: 'big bands gravadas ao vivo e em estúdio' }, { id: 'groove', nome: 'Groove anos 80', nota: 'funk, soul e smooth jazz instrumental' }, { id: 'nada', nome: 'Silêncio', nota: 'só o som da cafeteria' }];
const FMA = 'https://archive.org/details/Live_At_Blues_Alley-13708', AN = 'https://audionautix.com/', EX = { estacao: 'jazz', autor: 'U.S. Army Blues', licenca: 'Domínio público', fonte: FMA }, JS = { estacao: 'groove', autor: 'Jason Shaw, Audionautix', licenca: 'CC BY 4.0', fonte: AN };
export const FAIXAS = [
  { ...EX, arq: 'walk-that-dog.ogg', nome: 'Walk That Dog', dur: 225.09 },
  { ...EX, arq: 'convergence.mp3', nome: 'Convergence', autor: 'Airmen of Note, U.S. Air Force Band', dur: 366.57, fonte: 'https://archive.org/details/parso-0e46e465b2afd2ea5ede0f9008939a8dcbaca38a' },
  { ...EX, arq: 'kellis-number.ogg', nome: 'Kelli’s Number', dur: 365.39 },
  { ...EX, arq: 'bugablue.ogg', nome: 'BugaBlue', dur: 500.26 },
  { ...EX, arq: 'bayou-farewell.ogg', nome: 'Bayou Farewell', dur: 440.93 },
  { ...EX, arq: 'not-on-the-bus.ogg', nome: 'Not On The Bus', dur: 500.49 },
  { ...JS, arq: 'dat-groove.mp3', nome: 'Dat Groove', dur: 129.6 },
  { ...JS, arq: 'smooth-sailing.mp3', nome: 'Smooth Sailing', dur: 168.3 },
  { ...JS, arq: 'fat-caps.mp3', nome: 'Fat Caps', dur: 178.5 },
  { ...JS, arq: 'funky-junky.mp3', nome: 'Funky Junky', dur: 138.5 },
  { ...JS, arq: 'smooth-jazz-night.mp3', nome: 'Smooth Jazz Night', dur: 109.8 },
  { ...JS, arq: 'groovy-baby.mp3', nome: 'Groovy Baby', dur: 147.9 },
];
