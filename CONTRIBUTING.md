# Como contribuir

Toda ajuda vale: uma pergunta nova, uma correção de texto, um chapéu. Não há instalação nem etapa de build: rode `npm start`, mude o arquivo e recarregue a página.

## Sem mexer no jogo

| Quero adicionar | Arquivo | Formato |
|---|---|---|
| Lição | `publico/js/licoes.js` | texto curto, um trecho de código e três perguntas |
| Desafio de código | `publico/js/desafios.js` | enunciado, testes e uma solução que passa |
| Música | `publico/js/faixas.js` e `CREDITOS.md` | arquivo em `publico/musica/` |
| Bebida, item da lojinha, missão | `publico/js/regras.js` | uma linha na lista |

Só entram músicas instrumentais com licença que permita redistribuir (domínio público, CC0 ou CC BY), com o link da página que mostra a licença.

## Como o projeto é dividido

| Arquivo | O que faz |
|---|---|
| `servidor.js` | entrega os arquivos, cuida das conexões e salva o progresso |
| `publico/js/casa.js` | as regras da sala; roda no servidor e também no modo solo |
| `publico/js/planta.js`, `caminho.js` | posição dos móveis e o caminho para andar |
| `publico/js/cena.js`, `modelos.js`, `pessoas.js` | o cenário e os personagens |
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

Para o jogo continuar leve, evite texturas e modelos prontos: tudo é montado com formas simples e cor nos vértices.

Ao enviar uma contribuição, você concorda em publicá-la com a licença MIT do projeto.
