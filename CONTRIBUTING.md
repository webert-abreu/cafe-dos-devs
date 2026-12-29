# Como contribuir

Toda ajuda vale: uma pergunta nova, uma correção de texto, um enfeite. Não há instalação nem etapa de build: rode `npm start`, mude o arquivo e recarregue a página.

## Sem mexer no jogo

| Quero adicionar | Arquivo | Formato |
|---|---|---|
| Lição | `publico/js/licoes.js` | texto curto, um trecho de código e três perguntas |
| Desafio de código | `publico/js/desafios.js` | enunciado, testes e uma solução que passa |
| Música | `publico/js/faixas.js` e `CREDITOS.md` | arquivo em `publico/musica/` |
| Bebida, placa de nome, missão | `publico/js/regras.js` | uma linha na lista |

Só entram músicas instrumentais com licença que permita redistribuir (domínio público, CC0 ou CC BY), com o link da página que mostra a licença.

## Como o projeto é dividido

| Arquivo | O que faz |
|---|---|
| `servidor.js` | entrega os arquivos, cuida das conexões e salva o progresso |
| `publico/js/casa.js` | as regras da sala; roda no servidor e também no modo solo |
| `publico/js/planta.js`, `caminho.js` | posição dos móveis e o caminho para andar |
| `publico/js/cena.js`, `luz.js`, `olho.js` | mostra a imagem do cenário, soma as luzes e cuida da câmera |
| `publico/js/pessoas.js`, `objetos.js` | os personagens, os movimentos, o notebook e as xícaras |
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

Os móveis estão desenhados na imagem. Se mudar a posição de algo em `publico/js/planta.js` ou em `cenario/cenario.js`, renderize de novo:

1. `node cenario/baixar.js` baixa os móveis do Poly Haven (só na primeira vez).
2. `node cenario/oficina.js` e abra http://localhost:51981. Quando a cena aparecer, clique em Exportar.
3. `node cenario/tracar.js --escala .3 --amostras 6 --nome teste` faz um teste rápido em `cenario/saida/`.
4. `node cenario/tracar.js --amostras 22 --sondas 1 --nome final` faz a imagem final. Leva cerca de meia hora.
5. Abra http://localhost:51981/cenario/empacotar.html?nome=final e espere aparecer "fim".
6. `node cenario/empacotar.js final` grava tudo em `publico/cenario/`.

Ao enviar uma contribuição, você concorda em publicá-la com a licença MIT do projeto.
