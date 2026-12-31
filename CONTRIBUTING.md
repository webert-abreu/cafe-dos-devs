# Como contribuir

Toda ajuda vale: uma pergunta nova, uma correção de texto, um enfeite. Rode `npm install` uma vez. Depois de cada mudança, `npm run dev` confere os tipos, compila e abre o jogo.

## Sem mexer no jogo

| Quero adicionar | Arquivo | Formato |
|---|---|---|
| Lição | `src/jogo/licoes.ts` | texto curto, um trecho de código e três perguntas |
| Desafio de código | `src/jogo/desafios.ts` | enunciado, testes e uma solução que passa |
| Música | `src/jogo/faixas.ts` e `CREDITOS.md` | arquivo em `publico/musica/` |
| Bebida, placa de nome, missão, conquista | `src/jogo/regras.ts` | uma linha na lista |
| Figurinha do álbum | `src/jogo/album.ts` | ano, nome e duas frases verdadeiras |

Só entram músicas instrumentais com licença que permita redistribuir (domínio público, CC0 ou CC BY), com o link da página que mostra a licença.

## Como o projeto é dividido

| Arquivo | O que faz |
|---|---|
| `src/servidor/servidor.ts` | entrega os arquivos, cuida das conexões e salva o progresso |
| `src/servidor/login.ts` | o login com o GitHub |
| `src/servidor/fio.ts`, `freio.ts`, `portas.ts` | os limites de cada conexão e as regras de segurança das páginas |
| `src/jogo/tipos.ts`, `pedidos.ts` | o formato de tudo o que o servidor e o navegador trocam; `pedidos.ts` confere cada mensagem que chega |
| `src/jogo/casa.ts` | as regras da sala; roda no servidor e também no modo solo |
| `src/jogo/planta.ts`, `caminho.ts` | posição dos móveis e o caminho para andar |
| `src/jogo/cena.ts`, `luz.ts`, `olho.ts` | mostra a imagem do cenário, soma as luzes e cuida da câmera |
| `src/jogo/pessoas.ts`, `objetos.ts` | os personagens, os movimentos, o notebook, o livro e as xícaras |
| `src/jogo/bairro.ts`, `rotas.ts`, `transito.ts`, `carros.ts` | a rua: medidas do quarteirão, caminho dos carros e semáforos, desenho dos carros |
| `cenario/` | a oficina que monta e renderiza a cafeteria; o jogo não precisa dela para rodar |
| `src/jogo/interface.ts`, `main.ts` | painéis, controles e o laço do jogo |

Quem decide pontos, prêmios e compras é sempre `casa.ts`. O navegador só pede.

## Antes de mandar

```
npm test
```

Para rodar um grupo só, compile e chame `node pronto/ferramentas/teste.js login`. Os grupos ficam em `src/ferramentas/testes/`. Se mudar um `<script>` de dentro de um HTML, o teste avisa que a assinatura dele na página precisa mudar junto.

Para ver a sala cheia, deixe o servidor rodando e abra outro terminal:

```
npm run figurantes
```

## Mudar o cenário

Os móveis estão desenhados na imagem. Se mudar a posição de algo em `src/jogo/planta.ts` ou em `cenario/cenario.js`, renderize de novo o andar que mudou. O salão é o `0` e a biblioteca é o `1`; troque o número nos passos:

1. Rode `npm run build` e depois `node cenario/baixar.js`, que baixa os móveis do Poly Haven (só na primeira vez).
2. `node cenario/oficina.js` e abra http://localhost:51981/?andar=0&exporta. Espere aparecer "exportado". Sem o `&exporta`, a página mostra uma prévia em 3D.
3. `node cenario/tracar.js --andar 0 --escala .3 --amostras 6 --nome teste` faz um teste rápido em `cenario/saida/`.
4. `node cenario/tracar.js --andar 0 --amostras 22 --sondas 1` faz a imagem final. Leva cerca de meia hora. Depois, `node cenario/tracar.js --andar 0 --amostras 18 --quadro bairro` faz o bairro em volta.
5. Abra http://localhost:51981/cenario/empacotar.html?nome=andar0 e espere aparecer "fim".
6. `node cenario/empacotar.js andar0` grava tudo em `publico/cenario/` (a biblioteca vai para `publico/cenario/cima/`).

Ao enviar uma contribuição, você concorda em publicá-la com a licença MIT do projeto.
