// As músicas da casa. Todas são instrumentais e livres para uso; os créditos completos estão em CREDITOS.md.
export const ESTACOES = [{ id: 'noite', nome: 'Nova York à noite', nota: 'sax e piano bem calmos, para estudar sem pressa' }, { id: 'piano', nome: 'Piano clássico', nota: 'Satie, Debussy e Ravel, só no piano' }, { id: 'gershwin', nome: 'Clássicos de Nova York', nota: 'Gershwin e a Rhapsody in Blue, com orquestra e piano' }, { id: 'jazz', nome: 'Jazz da casa', nota: 'big bands gravadas ao vivo e em estúdio' }, { id: 'groove', nome: 'Groove anos 80', nota: 'funk, soul e smooth jazz instrumental' }, { id: 'nada', nome: 'Silêncio', nota: 'só o som da cafeteria' }];
const FMA = 'https://archive.org/details/Live_At_Blues_Alley-13708', AN = 'https://audionautix.com/', EX = { estacao: 'jazz', autor: 'U.S. Army Blues', licenca: 'Domínio público', som: 0.96, fonte: FMA }, JS = { estacao: 'groove', autor: 'Jason Shaw, Audionautix', licenca: 'CC BY 4.0', som: 0.67, fonte: AN };
const PD = 'Domínio público', SA = 'CC BY-SA 4.0', SAX = { autor: 'David Hernando Vitores', licenca: SA }, ACAO = { estacao: 'noite' }, PI = { estacao: 'piano' }, GE = { estacao: 'gershwin' };
// "som" iguala o volume: há gravações bem mais baixas do que outras
export const FAIXAS = [
  { ...ACAO, arq: 'sax-e-piano.mp3', nome: 'Sax and Piano', autor: 'Maarten Schellekens', licenca: 'CC0', dur: 94.2, som: 0.7, fonte: 'https://freemusicarchive.org/music/maarten-schellekens/public-domain-1/sax-and-piano-free-track/' },
  { ...ACAO, ...SAX, arq: 'gymnopedie-1-sax.mp3', nome: 'Gymnopédie nº 1, de Satie', dur: 219.95, som: 1.39, fonte: 'https://commons.wikimedia.org/wiki/File:Erik_Satie_-Gymnopedie_No.1_-_Arr_for_alto_saxophone_and_piano_-_David_Hernando_Vitores.ogg' },
  { ...ACAO, arq: 'the-man-i-love.mp3', nome: 'The Man I Love, de Gershwin', autor: 'Constantin Stephan', licenca: SA, dur: 152.95, som: 1.3, fonte: 'https://commons.wikimedia.org/wiki/File:Gershwin-The_Man_I_Love.ogg' },
  { ...ACAO, ...SAX, arq: 'reverie-sax.mp3', nome: 'Rêverie, de Debussy', dur: 280.76, som: 5.76, fonte: 'https://commons.wikimedia.org/wiki/File:Claude_Debussy_-_R%C3%AAverie_-_Arr_for_Soprano_saxophone_and_piano_-_David_Hernando_Vitores.ogg' },
  { ...ACAO, arq: 'clair-de-lune-metais.ogg', nome: 'Clair de Lune, de Debussy', autor: 'Wright Brass, U.S. Air Force Band of Flight', licenca: PD, dur: 242.08, som: 1.34, fonte: 'https://commons.wikimedia.org/wiki/File:Clair_de_Lune_-_Wright_Brass_-_United_States_Air_Force_Band_of_Flight.mp3' },
  { ...ACAO, ...SAX, arq: 'gymnopedie-3-sax.mp3', nome: 'Gymnopédie nº 3, de Satie', dur: 160.84, som: 0.67, fonte: 'https://commons.wikimedia.org/wiki/File:Erik_Satie_-_Gymnopedie_No.3_-_Arr_for_soprano_saxophone_and_strings_-_David_Hernando_Vitores.ogg' },
  { ...PI, arq: 'gymnopedie-1.mp3', nome: 'Gymnopédie nº 1, de Satie', autor: 'Robin Alciatore, Musopen', licenca: PD, dur: 183.59, som: 3.04, fonte: 'https://commons.wikimedia.org/wiki/File:Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg' },
  { ...PI, arq: 'clair-de-lune.mp3', nome: 'Clair de Lune, de Debussy', autor: 'Laurens Goedhart', licenca: PD, dur: 304.09, som: 1.79, fonte: 'https://commons.wikimedia.org/wiki/File:Clair_de_lune_(Claude_Debussy)_Suite_bergamasque.ogg' },
  { ...PI, arq: 'gnossienne-1.mp3', nome: 'Gnossienne nº 1, de Satie', autor: 'La Pianista', licenca: PD, dur: 218, som: 4.16, fonte: 'https://commons.wikimedia.org/wiki/File:Satie_-_Gnossienne_1.ogg' },
  { ...PI, arq: 'cabelos-de-linho.mp3', nome: 'A Menina dos Cabelos de Linho, de Debussy', autor: 'Patrizia Prati', licenca: SA, dur: 169.33, som: 5.92, fonte: 'https://commons.wikimedia.org/wiki/File:Claude_Debussy_-_I_Livre_Prelude_VIII..._(...La_fille_aux_cheveux_de_lin)_-_Patrizia_Prati.ogg' },
  { ...PI, arq: 'pavane.mp3', nome: 'Pavana para uma Infanta Defunta, de Ravel', autor: 'Thérèse Dussaut', licenca: 'CC BY-SA 2.0', dur: 308.3, som: 2.37, fonte: 'https://commons.wikimedia.org/wiki/File:Maurice_Ravel_-_Th%C3%A9r%C3%A8se_Dussaut_-_Pavane_pour_une_infante_d%C3%A9funte.ogg' },
  { ...PI, arq: 'gnossienne-3.mp3', nome: 'Gnossienne nº 3, de Satie', autor: 'La Pianista', licenca: PD, dur: 162.66, som: 4.48, fonte: 'https://commons.wikimedia.org/wiki/File:Gnossienne_3_(Satie).ogg' },
  { ...PI, arq: 'arabesque-1.mp3', nome: 'Primeiro Arabesco, de Debussy', autor: 'Patrizia Prati', licenca: SA, dur: 292.99, som: 5.12, fonte: 'https://commons.wikimedia.org/wiki/File:Claude_Debussy_-_Premi%C3%A8re_Arabesque_-_Patrizia_Prati.ogg' },
  { ...GE, arq: 'rhapsody-marine-band.mp3', nome: 'Rhapsody in Blue, de Gershwin', autor: 'U.S. Marine Band, com Bramwell Tovey ao piano', licenca: PD, dur: 1089.72, som: 2.24, fonte: 'https://commons.wikimedia.org/wiki/File:US_Marine_Band_Rhapsody_in_Blue.oga' },
  { ...GE, arq: 'the-man-i-love.mp3', nome: 'The Man I Love, de Gershwin', autor: 'Constantin Stephan', licenca: SA, dur: 152.95, som: 1.3, fonte: 'https://commons.wikimedia.org/wiki/File:Gershwin-The_Man_I_Love.ogg' },
  { ...GE, arq: 'rhapsody-1924.mp3', nome: 'Rhapsody in Blue, gravação de 1924', autor: 'George Gershwin e a orquestra de Paul Whiteman', licenca: PD, dur: 261.08, som: 0.9, fonte: 'https://archive.org/details/loc-jukebox-70342-rhapsody-in-blue-part-1' },
  { ...GE, arq: 'preludio-1.mp3', nome: 'Prelúdio nº 1, de Gershwin', autor: 'La Pianista', licenca: PD, dur: 88.6, som: 0.96, fonte: 'https://commons.wikimedia.org/wiki/File:3_Preludes_(Gershwin),_No._1.ogg' },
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
