// O álbum: 24 figurinhas sobre gente e momentos da computação. Saem nas surpresas do estudo.
// "ano" é o número grande da figurinha. "tipo" escolhe a cor: gente, marco, ia ou cafe.
export const ALBUM: {
  id: string;
  ano: number;
  tipo: 'gente' | 'marco' | 'ia' | 'cafe';
  nome: string;
  texto: string;
}[] = [
  {
    id: 'ada',
    ano: 1843,
    tipo: 'gente',
    nome: 'Ada Lovelace',
    texto:
      'Publicou um algoritmo para a Máquina Analítica, que nem chegou a ser construída. É lembrada como a primeira programadora.',
  },
  {
    id: 'turing',
    ano: 1936,
    tipo: 'gente',
    nome: 'Alan Turing',
    texto:
      'Imaginou uma máquina simples, com fita e cabeçote, que resolve qualquer conta que possa ser feita passo a passo.',
  },
  {
    id: 'mariposa',
    ano: 1947,
    tipo: 'marco',
    nome: 'A mariposa no relé',
    texto:
      'A equipe do Harvard Mark II achou uma mariposa presa na máquina e colou o inseto no diário: "primeiro bug encontrado de verdade".',
  },
  {
    id: 'shannon',
    ano: 1948,
    tipo: 'gente',
    nome: 'Claude Shannon',
    texto: 'Mostrou como medir informação. A palavra bit apareceu impressa pela primeira vez no artigo dele.',
  },
  {
    id: 'hopper',
    ano: 1952,
    tipo: 'gente',
    nome: 'Grace Hopper',
    texto: 'Fez o A-0, um dos primeiros compiladores, e abriu caminho para o COBOL.',
  },
  {
    id: 'dijkstra',
    ano: 1956,
    tipo: 'cafe',
    nome: 'Edsger Dijkstra',
    texto: 'Inventou o algoritmo do caminho mais curto em uns vinte minutos, sentado num café em Amsterdã. Sem papel.',
  },
  {
    id: 'perceptron',
    ano: 1958,
    tipo: 'ia',
    nome: 'Perceptron',
    texto:
      'Frank Rosenblatt apresentou um neurônio artificial que aprendia com exemplos. Ele separava cartões marcados à esquerda ou à direita.',
  },
  {
    id: 'johnson',
    ano: 1962,
    tipo: 'gente',
    nome: 'Katherine Johnson',
    texto:
      'Conferiu à mão as contas do computador antes do voo que pôs John Glenn em órbita. Foi o próprio Glenn quem pediu.',
  },
  {
    id: 'eliza',
    ano: 1966,
    tipo: 'ia',
    nome: 'ELIZA',
    texto:
      'Um programa que conversava como terapeuta, trocando as frases da pessoa de lugar. Muita gente se abriu com ele.',
  },
  {
    id: 'knuth',
    ano: 1968,
    tipo: 'gente',
    nome: 'Donald Knuth',
    texto:
      'Lançou o primeiro volume de The Art of Computer Programming. Quem acha um erro nos livros dele ganha um cheque de US$ 2,56.',
  },
  {
    id: 'hamilton',
    ano: 1969,
    tipo: 'gente',
    nome: 'Margaret Hamilton',
    texto:
      'Liderou a equipe do software de voo da Apollo. Minutos antes do pouso na Lua, ele soube largar tarefas menos urgentes e seguiu firme.',
  },
  {
    id: 'idf',
    ano: 1972,
    tipo: 'ia',
    nome: 'Karen Spärck Jones',
    texto:
      'Percebeu que palavra rara diz mais sobre um texto do que palavra comum. A ideia, o IDF, ainda vive dentro dos buscadores.',
  },
  {
    id: 'ritchie',
    ano: 1972,
    tipo: 'gente',
    nome: 'Dennis Ritchie',
    texto: 'Criou a linguagem C e, com Ken Thompson, o Unix. O "hello, world" ficou famoso no livro sobre C.',
  },
  {
    id: 'backprop',
    ano: 1986,
    tipo: 'ia',
    nome: 'Retropropagação',
    texto:
      'Rumelhart, Hinton e Williams popularizaram o jeito de treinar redes com várias camadas: levar o erro de volta, peso por peso.',
  },
  {
    id: 'liskov',
    ano: 1987,
    tipo: 'gente',
    nome: 'Barbara Liskov',
    texto: 'O L de SOLID é dela: quem usa um tipo deve poder trocar por um subtipo sem levar susto.',
  },
  {
    id: 'web',
    ano: 1989,
    tipo: 'marco',
    nome: 'A Web',
    texto: 'Tim Berners-Lee propôs a ideia no CERN. O chefe dele anotou na capa: "vago, mas empolgante".',
  },
  {
    id: 'cafeteira',
    ano: 1991,
    tipo: 'cafe',
    nome: 'A cafeteira de Cambridge',
    texto: 'A primeira webcam vigiava uma cafeteira, para ninguém andar até a cozinha à toa.',
  },
  {
    id: 'linux',
    ano: 1991,
    tipo: 'marco',
    nome: 'Linux',
    texto:
      'Linus Torvalds avisou num fórum que estava fazendo um sistema, "só por hobby". Em 2005 ele ainda criou o Git.',
  },
  {
    id: 'python',
    ano: 1991,
    tipo: 'marco',
    nome: 'Python',
    texto:
      'Guido van Rossum começou a escrever a linguagem nas férias de Natal. O nome vem do grupo Monty Python, não da cobra.',
  },
  {
    id: 'js',
    ano: 1995,
    tipo: 'marco',
    nome: 'JavaScript',
    texto: 'Brendan Eich fez a primeira versão em dez dias. Hoje ela roda em quase todo navegador do mundo.',
  },
  {
    id: 'java',
    ano: 1995,
    tipo: 'cafe',
    nome: 'Java',
    texto: 'A linguagem se chamava Oak, mas o nome já tinha dono. O novo veio do café, e a xícara virou o logotipo.',
  },
  {
    id: 'bule',
    ano: 1998,
    tipo: 'cafe',
    nome: 'Erro 418: sou um bule',
    texto:
      'Num 1º de abril, saiu um protocolo oficial de brincadeira para controlar cafeteiras. Bule que recebe pedido de café responde 418.',
  },
  {
    id: 'alexnet',
    ano: 2012,
    tipo: 'ia',
    nome: 'AlexNet',
    texto:
      'Uma rede treinada em duas placas de vídeo venceu com folga o desafio ImageNet e pôs o aprendizado profundo no centro da IA.',
  },
  {
    id: 'transformer',
    ano: 2017,
    tipo: 'ia',
    nome: 'Transformer',
    texto:
      'O artigo Attention Is All You Need trouxe a arquitetura que está por trás dos modelos de linguagem de hoje.',
  },
];
