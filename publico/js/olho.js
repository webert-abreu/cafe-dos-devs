// O ponto de vista do cenário. A imagem foi renderizada daqui, então o jogo precisa olhar exatamente do mesmo lugar.
export const OLHO = { giro: Math.PI / 4, inclina: .59, dist: 36, alvo: [.1, 1, -.1], esq: -13.9, dir: 13.9, baixo: -9.1, cima: 8.9, perto: 12, longe: 420, densidade: 96 };
// O mesmo olho com a janela bem mais aberta e menos pontos por metro: é o bairro em volta do café.
export const LARGO = { esq: -24, dir: 24, baixo: -13, cima: 20, densidade: 44 };
// E a cidade inteira, do asfalto ao céu: é o que aparece por fora do bairro quando a câmera se afasta.
export const HORIZONTE = { esq: -38, dir: 38, baixo: -13, cima: 46, densidade: 26 };
const mede = q => [Math.round((q.dir - q.esq) * q.densidade / 16) * 16, Math.round((q.cima - q.baixo) * q.densidade / 16) * 16];
export const [LARGURA, ALTURA] = mede(OLHO), [LARGURA_B, ALTURA_B] = mede(LARGO), [LARGURA_H, ALTURA_H] = mede(HORIZONTE);
const c = Math.cos(OLHO.inclina), s = Math.sin(OLHO.inclina), sg = Math.sin(OLHO.giro), cg = Math.cos(OLHO.giro);
export const TRAS = [sg * c, s, cg * c], DIREITA = [cg, 0, -sg], ACIMA = [-sg * s, c, -cg * s];
export const POSICAO = OLHO.alvo.map((v, i) => v + TRAS[i] * OLHO.dist);
