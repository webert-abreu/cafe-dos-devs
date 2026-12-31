// Desafio de código do dia. Cada teste é [argumentos, resultado esperado].
export interface Desafio {
  id: string;
  nome: string;
  pede: string;
  fn: string;
  args: string;
  /** argumentos e o resultado esperado */
  testes: [unknown[], unknown][];
  solucao: string;
}
export const DESAFIOS: Desafio[] = [
  {
    id: 'soma',
    nome: 'Total da mesa',
    pede: 'Some os preços da lista. Lista vazia vale 0.',
    fn: 'total',
    args: 'precos',
    testes: [
      [[[5, 8, 10]], 23],
      [[[]], 0],
      [[[7.5]], 7.5],
    ],
    solucao: 'return precos.reduce((s, p) => s + p, 0);',
  },
  {
    id: 'palindromo',
    nome: 'Vai e volta',
    pede: 'Diga se o texto é igual de trás para a frente. Ignore espaços e maiúsculas.',
    fn: 'palindromo',
    args: 'texto',
    testes: [
      [['Ame o poema'], true],
      [['cafe'], false],
      [['Arara'], true],
    ],
    solucao: 'const t = texto.toLowerCase().replaceAll(" ", ""); return t === [...t].reverse().join("");',
  },
  {
    id: 'repetido',
    nome: 'Pedido em dobro',
    pede: 'Devolva o primeiro item que se repete ao percorrer a lista. Se não houver, devolva null.',
    fn: 'repetido',
    args: 'lista',
    testes: [
      [[['latte', 'mocha', 'latte']], 'latte'],
      [[[1, 2, 3]], null],
      [[[3, 1, 1, 3]], 1],
    ],
    solucao: 'const v = new Set(); for (const x of lista) { if (v.has(x)) return x; v.add(x); } return null;',
  },
  {
    id: 'conta',
    nome: 'Contador de cafés',
    pede: 'Devolva um objeto com quantas vezes cada item aparece.',
    fn: 'conta',
    args: 'itens',
    testes: [
      [[['a', 'b', 'a']], { a: 2, b: 1 }],
      [[[]], {}],
    ],
    solucao: 'const r = {}; for (const i of itens) r[i] = (r[i] || 0) + 1; return r;',
  },
  {
    id: 'relogio',
    nome: 'Cronômetro',
    pede: 'Transforme segundos em "mm:ss", sempre com dois dígitos.',
    fn: 'relogio',
    args: 'segundos',
    testes: [
      [[65], '01:05'],
      [[0], '00:00'],
      [[1500], '25:00'],
    ],
    solucao: 'const d = n => String(n).padStart(2, "0"); return d(Math.floor(segundos / 60)) + ":" + d(segundos % 60);',
  },
  {
    id: 'parenteses',
    nome: 'Fecha direito',
    pede: 'Diga se os símbolos ( ) [ ] { } abrem e fecham na ordem certa.',
    fn: 'fecha',
    args: 'texto',
    testes: [
      [['{[()]}'], true],
      [['(]'], false],
      [['(('], false],
      [[''], true],
    ],
    solucao:
      'const p = { ")": "(", "]": "[", "}": "{" }, s = []; for (const c of texto) { if ("([{".includes(c)) s.push(c); else if (p[c] && s.pop() !== p[c]) return false; } return !s.length;',
  },
  {
    id: 'achata',
    nome: 'Caixas dentro de caixas',
    pede: 'Transforme listas dentro de listas em uma lista só, em qualquer profundidade.',
    fn: 'achata',
    args: 'lista',
    testes: [
      [[[1, [2, [3, [4]]]]], [1, 2, 3, 4]],
      [[[]], []],
    ],
    solucao: 'return lista.flat(Infinity);',
  },
  {
    id: 'dupla',
    nome: 'Troco exato',
    pede: 'Devolva as posições de dois números que somam o alvo, em ordem crescente. Sempre existe uma resposta.',
    fn: 'dupla',
    args: 'numeros, alvo',
    testes: [
      [
        [[2, 7, 11, 15], 9],
        [0, 1],
      ],
      [
        [[3, 2, 4], 6],
        [1, 2],
      ],
    ],
    solucao:
      'const v = new Map(); for (let i = 0; i < numeros.length; i++) { const f = alvo - numeros[i]; if (v.has(f)) return [v.get(f), i]; v.set(numeros[i], i); }',
  },
  {
    id: 'pedacos',
    nome: 'Fatias para o RAG',
    pede: 'Divida o texto em pedaços de até n letras.',
    fn: 'pedacos',
    args: 'texto, n',
    testes: [
      [
        ['cafeteria', 4],
        ['cafe', 'teri', 'a'],
      ],
      [['oi', 5], ['oi']],
      [['', 3], []],
    ],
    solucao: 'const r = []; for (let i = 0; i < texto.length; i += n) r.push(texto.slice(i, i + n)); return r;',
  },
  {
    id: 'vizinho',
    nome: 'O vetor mais próximo',
    pede: 'Devolva a posição do vetor com maior produto escalar com o alvo.',
    fn: 'vizinho',
    args: 'vetores, alvo',
    testes: [
      [
        [
          [
            [1, 0],
            [0, 3],
            [1, 1],
          ],
          [0, 2],
        ],
        1,
      ],
      [
        [
          [
            [1, 2],
            [3, 4],
          ],
          [1, 1],
        ],
        1,
      ],
    ],
    solucao:
      'const e = v => v.reduce((s, x, i) => s + x * alvo[i], 0); let m = 0; vetores.forEach((v, i) => { if (e(v) > e(vetores[m])) m = i; }); return m;',
  },
  {
    id: 'slug',
    nome: 'Link bonito',
    pede: 'Transforme um título em slug: minúsculas, sem acentos e com hífen no lugar dos espaços.',
    fn: 'slug',
    args: 'titulo',
    testes: [
      [['Café dos Devs'], 'cafe-dos-devs'],
      [['Olá  Mundo'], 'ola-mundo'],
    ],
    solucao:
      'return titulo.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().trim().replace(/\\s+/g, "-");',
  },
  {
    id: 'fizz',
    nome: 'O clássico',
    pede: 'De 1 a n: múltiplo de 3 vira "Fizz", de 5 vira "Buzz", dos dois vira "FizzBuzz". O resto fica número.',
    fn: 'fizz',
    args: 'n',
    testes: [
      [[5], [1, 2, 'Fizz', 4, 'Buzz']],
      [[0], []],
    ],
    solucao:
      'return Array.from({ length: n }, (_, i) => { const k = i + 1; return k % 15 === 0 ? "FizzBuzz" : k % 5 === 0 ? "Buzz" : k % 3 === 0 ? "Fizz" : k; });',
  },
];
export const desafioDe = (numeroDia: number): Desafio => DESAFIOS[numeroDia % DESAFIOS.length]!;
export const inicio = (d: Desafio): string => `// ${d.pede}\nfunction ${d.fn}(${d.args}) {\n  \n}\n`;
