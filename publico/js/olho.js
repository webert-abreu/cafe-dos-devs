// O ponto de vista do cenário. A imagem foi renderizada daqui, então o jogo precisa olhar exatamente do mesmo lugar.
export const OLHO = { giro: Math.PI / 4, inclina: .59, dist: 36, alvo: [.1, 1, -.1], esq: -13.9, dir: 13.9, baixo: -9.1, cima: 8.9, perto: 12, longe: 70, densidade: 96 };
export const LARGURA = Math.round((OLHO.dir - OLHO.esq) * OLHO.densidade / 16) * 16, ALTURA = Math.round((OLHO.cima - OLHO.baixo) * OLHO.densidade / 16) * 16;
const c = Math.cos(OLHO.inclina), s = Math.sin(OLHO.inclina), sg = Math.sin(OLHO.giro), cg = Math.cos(OLHO.giro);
export const TRAS = [sg * c, s, cg * c], DIREITA = [cg, 0, -sg], ACIMA = [-sg * s, c, -cg * s];
export const POSICAO = OLHO.alvo.map((v, i) => v + TRAS[i] * OLHO.dist);
