# Café dos Devs

Uma cafeteria virtual para estudar programação e IA com outras pessoas, direto no navegador. Você escolhe um personagem, faz check-in, senta perto da lareira, liga o relógio e estuda ouvindo jazz.

**[Jogar agora no navegador](https://webert-abreu.github.io/cafe-dos-devs/)** (modo solo, sem outras pessoas)

![A cafeteria à noite, com várias pessoas estudando](docs/cafeteria.jpg)

## Rodar

Precisa só do [Node.js](https://nodejs.org) 18 ou mais novo. Não há nada para instalar.

```
git clone https://github.com/webert-abreu/cafe-dos-devs.git
cd cafe-dos-devs
npm start
```

Abra http://localhost:51980.

Para chamar quem está na mesma rede, ligue com `REDE=1` e passe o endereço do seu computador:

| Sistema | Comando |
|---|---|
| Linux e Mac | `REDE=1 npm start` |
| Windows (PowerShell) | `$env:REDE=1; npm start` |

## O que dá para fazer

- **Check-in diário.** Diga o que vai estudar. Cada dia seguido aumenta a sequência, e sete check-ins completam o cartão fidelidade.
- **Relógio de estudo.** Sessões de 15 a 90 minutos. Os minutos viram XP e grãos, e estudar com alguém na mesma mesa rende 20% a mais.
- **Trilhas.** Lições curtas de programação e de IA, com três perguntas cada.
- **Desafio do dia.** Um exercício de JavaScript com editor e testes na hora. O código roda isolado, no navegador de quem escreveu.
- **Roda de Perguntas.** Um quiz ao vivo em que a resposta é andar até o tapete certo.
- **Mural.** Terminou de estudar? Deixe um bilhete com o que aprendeu e receba palmas.
- **Café e lojinha.** Os grãos compram bebidas que dão bônus, enfeites para a sua mesa e placas para o seu nome.

## Controles

| Ação | Como |
|---|---|
| Andar | clique ou toque no chão, ou `W A S D` |
| Usar o que está perto | `E` ou clique |
| Conversar | `Enter` |
| Gestos | `1` a `4` |
| Aproximar | rodinha do mouse ou dois dedos |

## Sem servidor

Se a pasta `publico/` for aberta de uma hospedagem de arquivos comum, o jogo entra sozinho no **modo solo**: tudo funciona, só não aparecem outras pessoas, e o progresso fica no navegador. Para testar, abra http://localhost:51980/?solo.

## Configuração do servidor

| Variável | Padrão | Para quê |
|---|---|---|
| `PORT` | `51980` | porta |
| `HOST` | `127.0.0.1` | endereço em que o servidor escuta |
| `REDE` | desligado | `1` libera para a rede local |
| `MAX_PESSOAS` | `40` | lotação |
| `FUSO` | `America/Sao_Paulo` | a hora em que o dia vira |
| `DADOS` | `dados/cafe.json` | onde fica o progresso |

Não há senha: cada pessoa recebe um código, guardado no navegador, que serve para entrar em outro aparelho. O servidor guarda só um resumo embaralhado desse código. Para abrir na internet, coloque atrás de um endereço com HTTPS.

## Como o visual funciona

A cafeteria é uma imagem calculada com luz realista por um traçador de raios escrito para este projeto, guardada em três camadas (lâmpadas, dia e lareira) que se misturam conforme a hora. Junto vai a distância de cada ponto, então as pessoas passam por trás dos móveis de verdade. Só os personagens são 3D ao vivo, por isso o jogo roda em computador simples.

## Contribuir

Lições, perguntas e desafios novos são muito bem-vindos, e não exigem mexer no jogo. Veja [CONTRIBUTING.md](CONTRIBUTING.md).

## Licença

O código é [MIT](LICENSE). Músicas, modelos, texturas e biblioteca têm as licenças delas, listadas em [CREDITOS.md](CREDITOS.md).
