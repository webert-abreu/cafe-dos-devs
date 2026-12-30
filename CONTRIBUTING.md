# Como contribuir

Toda ajuda vale: uma pergunta nova, uma correção de texto, um enfeite. Não há instalação nem etapa de build: rode `npm start`, mude o arquivo e recarregue a página.

## Sem mexer no jogo

| Quero adicionar | Arquivo | Formato |
|---|---|---|
| Lição | `publico/js/licoes.js` | texto curto, um trecho de código e três perguntas |
| Desafio de código | `publico/js/desafios.js` | enunciado, testes e uma solução que passa |
| Música | `publico/js/faixas.js` e `CREDITOS.md` | arquivo em `publico/musica/` |
| Bebida, placa de nome, missão, conquista | `publico/js/regras.js` | uma linha na lista |
| Figurinha do álbum | `publico/js/album.js` | ano, nome e duas frases verdadeiras |

Só entram músicas instrumentais com licença que permita redistribuir (domínio público, CC0 ou CC BY), com o link da página que mostra a licença.

## Como o projeto é dividido

| Arquivo | O que faz |
|---|---|
| `servidor.js` | entrega os arquivos, cuida das conexões e salva o progresso |
| `login.js` | o login com o GitHub |
| `publico/js/casa.js` | as regras da sala; roda no servidor e também no modo solo |
| `publico/js/planta.js`, `caminho.js` | posição dos móveis e o caminho para andar |
| `publico/js/cena.js`, `luz.js`, `olho.js` | mostra a imagem do cenário, soma as luzes e cuida da câmera |
| `publico/js/pessoas.js`, `objetos.js` | os personagens, os movimentos, o notebook, o livro e as xícaras |
| `publico/js/bairro.js`, `rotas.js`, `transito.js`, `carros.js` | a rua: medidas do quarteirão, caminho dos carros e semáforos, desenho dos carros |
| `cenario/` | a oficina que monta e renderiza a cafeteria; o jogo não precisa dela para rodar |
| `publico/js/interface.js`, `main.js` | painéis, controles e o laço do jogo |

Quem decide pontos, prêmios e compras é sempre `casa.js`. O navegador só pede.

## Antes de mandar

```
npm test
```

Para ver a sala cheia, deixe o servidor rodando e abra outro terminal:

```
npm run figurantes
```

## Mudar o cenário

Os móveis estão desenhados na imagem. Se mudar a posição de algo em `publico/js/planta.js` ou em `cenario/cenario.js`, renderize de novo o andar que mudou. O salão é o `0` e a biblioteca é o `1`; troque o número nos passos:

1. `node cenario/baixar.js` baixa os móveis do Poly Haven (só na primeira vez).
2. `node cenario/oficina.js` e abra http://localhost:51981/?andar=0&exporta. Espere aparecer "exportado". Sem o `&exporta`, a página mostra uma prévia em 3D.
3. `node cenario/tracar.js --andar 0 --escala .3 --amostras 6 --nome teste` faz um teste rápido em `cenario/saida/`.
4. `node cenario/tracar.js --andar 0 --amostras 22 --sondas 1` faz a imagem final. Leva cerca de meia hora. Depois, `node cenario/tracar.js --andar 0 --amostras 18 --quadro bairro` faz o bairro em volta.
5. Abra http://localhost:51981/cenario/empacotar.html?nome=andar0 e espere aparecer "fim".
6. `node cenario/empacotar.js andar0` grava tudo em `publico/cenario/` (a biblioteca vai para `publico/cenario/cima/`).

Ao enviar uma contribuição, você concorda em publicá-la com a licença MIT do projeto.
