# Café dos Devs

Uma cafeteria virtual para estudar programação e IA com outras pessoas, direto no navegador. Você escolhe um personagem, senta perto da lareira, liga o relógio e estuda ouvindo jazz e piano, com os arranha-céus de Nova York do lado de fora.

**[Jogar agora no navegador](https://webert-abreu.github.io/cafe-dos-devs/)** (entre com a conta do GitHub para encontrar outras pessoas, ou jogue sozinho, sem conta)

![O café visto de cima, numa esquina de Nova York à noite](publico/compartilha.jpg)

## Rodar

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo. O jogo é escrito em TypeScript; `npm run dev` compila e abre.

```
git clone https://github.com/webert-abreu/cafe-dos-devs.git
cd cafe-dos-devs
npm install
npm run dev
```

Abra http://localhost:51980.

Para chamar quem está na mesma rede, ligue com `REDE=1` e passe o endereço do seu computador:

| Sistema | Comando |
|---|---|
| Linux e Mac | `REDE=1 npm run dev` |
| Windows (PowerShell) | `$env:REDE=1; npm run dev` |

## O que dá para fazer

- **Tour de chegada.** Cinco paradas rápidas mostram para que serve cada canto. Dá para pular, e para rever em `?`.
- **Um clique para estudar.** Diga o assunto e o tempo: seu personagem acha uma mesa e o relógio começa.
- **Check-in diário.** Começar a estudar já marca presença. Cada dia seguido aumenta a sequência, e sete check-ins completam o cartão fidelidade.
- **Relógio de estudo.** Sessões de 15 a 90 minutos, com pausa, tela de foco, lista de passos e descanso cronometrado. Os minutos viram XP e grãos, e estudar com alguém na mesma mesa rende 20% a mais.
- **Embalo.** Quanto mais tempo seguido, mais cada minuto vale, até 50% a mais. Uma pausa de até dez minutos não quebra o embalo.
- **Pé de café.** Cresce com os minutos estudados. Com 120 minutos amadurece e dá uma colheita, e são seis variedades.
- **Surpresas e álbum.** Enquanto você estuda, aparecem surpresas com grãos, XP ou uma das 24 figurinhas sobre a história da computação.
- **Conquistas e baús.** Vinte conquistas para completar e três baús por semana, conforme os minutos estudados.
- **Dois andares.** O salão tem quatro cabines, mesas compridas e três sofás na lareira. A escada leva à biblioteca, com mais mesas de estudo e poltronas.
- **Nova York lá fora.** Arranha-céus acesos, telões, avião, helicóptero, táxis e holofotes, com dia e noite conforme o relógio. Quando a casa bate a meta do dia, tem fogos.
- **Crachá.** Sua foto do GitHub, nível, sequência, calendário e conquistas num cartão que dá para compartilhar, como imagem ou como link.
- **Música de verdade.** Sax e piano calmos, piano clássico, Gershwin, jazz e groove, com volume igualado entre as gravações.
- **Trilhas.** Lições curtas de programação e de IA, com três perguntas cada.
- **Desafio do dia.** Um exercício de JavaScript com editor e testes na hora. O código roda isolado, no navegador de quem escreveu.
- **Roda de Perguntas.** Um quiz ao vivo em que a resposta é andar até o tapete certo, na biblioteca.
- **Mural.** Terminou de estudar? Deixe um bilhete com o que aprendeu e receba palmas.
- **Café e lojinha.** Os grãos compram bebidas que dão bônus, enfeites para a sua mesa e placas para o seu nome.

## Controles

| Ação | Como |
|---|---|
| Andar | clique ou toque no chão, ou `W A S D` |
| Usar o que está perto | `E` ou clique |
| Conversar | `Enter` |
| Gestos | `1` a `4` |
| Mover a tela | segure e arraste |
| Zoom | rodinha do mouse, `+` e `-`, ou dois dedos |
| Voltar a câmera para você | `C` |
| Mudar de andar | clique na escada ou no botão Subir |

## Sem servidor

Se a pasta `publico/`, depois de compilada, for aberta de uma hospedagem de arquivos comum, o jogo entra sozinho no **modo solo**: tudo funciona, só não aparecem outras pessoas, e o progresso fica no navegador. Para testar, abra http://localhost:51980/?solo.

## Configuração do servidor

| Variável | Padrão | Para quê |
|---|---|---|
| `PORT` | `51980` | porta |
| `HOST` | `127.0.0.1` | endereço em que o servidor escuta |
| `REDE` | desligado | `1` libera para a rede local |
| `MAX_PESSOAS` | `40` | lotação |
| `FUSO` | `America/Sao_Paulo` | a hora em que o dia vira |
| `DADOS` | `dados/cafe.json` | onde fica o progresso |
| `ORIGENS` | nenhuma | outros sites que podem usar este servidor, separados por vírgula |
| `SEGREDO` | desligado | texto longo e secreto; liga a cópia assinada do progresso no navegador de cada pessoa |
| `PROXY` | desligado | `1` quando o servidor fica atrás da Cloudflare (é o caso da Render); limita as conexões por pessoa |
| `LOGIN` | desligado | `1` só deixa entrar quem fizer login com o GitHub; precisa de `SEGREDO` e das duas linhas abaixo |
| `GITHUB_ID`, `GITHUB_SEGREDO` | nenhum | Client ID e Client Secret do seu aplicativo OAuth no GitHub |
| `DONO` | a conta do autor | o número da conta do GitHub que vê a audiência dos anúncios (é o `id` em `https://api.github.com/users/seu-usuario`) |

Rodando no seu computador, sem `LOGIN`, não há senha: cada pessoa escolhe um nome e recebe um código, guardado no navegador, que serve para entrar em outro aparelho. O servidor guarda só um resumo embaralhado desse código. Para abrir na internet, coloque atrás de um endereço com HTTPS.

## Login com o GitHub

Na internet, a entrada é com a conta do GitHub. O jogo lê só o número e o nome de usuário, que já são públicos, e não pede nenhuma permissão. O progresso fica ligado ao número da conta, então trocar de nome de usuário não perde nada. Quem não tem conta pode jogar sozinho.

1. No GitHub, abra **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Em **Homepage URL**, ponha o endereço da página do jogo. Em **Authorization callback URL**, o endereço do servidor seguido de `/entrar/volta`, como `https://seu-servidor.onrender.com/entrar/volta`.
3. Copie o **Client ID** e gere um **Client Secret**. Eles vão nas variáveis `GITHUB_ID` e `GITHUB_SEGREDO` do servidor, nunca no código.

Para mexer no login sem internet, há um GitHub de mentira em `src/ferramentas/github-falso.ts`. O servidor passa a usá-lo com `GITHUB_SITE` e `GITHUB_API`.

## Colocar na internet

[![Publicar na Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/webert-abreu/cafe-dos-devs)

O arquivo `render.yaml` já traz tudo para o plano gratuito da Render, que pergunta as duas chaves do GitHub na hora de publicar. Depois, escreva o endereço em `src/jogo/endereco.ts` e a página do GitHub Pages passa a conversar com ele. Se a sua página fica em outro lugar, troque `ORIGENS`.

O plano gratuito dorme depois de 15 minutos sem ninguém, leva cerca de um minuto para acordar e apaga os arquivos quando dorme. Por isso, com `SEGREDO` ligado, o navegador de cada pessoa guarda uma cópia assinada do próprio progresso e devolve na volta. O mural e o placar recomeçam vazios, e em outro aparelho o progresso só aparece enquanto o servidor lembrar da pessoa. Com um disco de verdade nada disso acontece.

## Anúncios

Os telões da cidade, quatro peças dentro do café (pôster e plaquinha no salão, quadro e mesa na biblioteca) e o cartão da pausa podem mostrar anúncios. A página `/anuncie` deixa a empresa ver a própria marca acesa antes de falar com você.

- **Colocar um anúncio.** Escreva um item em `ANUNCIOS`, no arquivo `src/jogo/letreiros.ts`. O modelo está lá, com datas de começo e fim.
- **Receber contatos.** Preencha `CONTATO` no mesmo arquivo. Vazio, o botão abre uma issue no GitHub.
- **Ver os números.** Quem é `DONO` encontra no próprio perfil quantas pessoas passaram, quantas vezes cada anúncio apareceu e quantos cliques teve.
- **Links de afiliado.** Marque `afiliado: true`, e a pessoa é avisada antes de clicar.

O anunciante não recebe nenhum dado de quem joga.

## Como o visual funciona

Cada andar é uma imagem calculada com luz realista por um traçador de raios escrito para este projeto, guardada em três camadas (lâmpadas, dia e lareira) que se misturam conforme a hora. Junto vai a distância de cada ponto, então as pessoas passam por trás dos móveis de verdade. O café fica numa esquina de Nova York: o bairro em volta é uma segunda imagem, mais larga, vista do mesmo ponto. Só os personagens e os carros que passam são 3D ao vivo, por isso o jogo roda em computador simples.

## Contribuir

Lições, perguntas e desafios novos são muito bem-vindos, e não exigem mexer no jogo. Veja [CONTRIBUTING.md](CONTRIBUTING.md). Encontrou uma falha de segurança? Leia [SECURITY.md](SECURITY.md).

## Licença

O código é [MIT](LICENSE). Músicas, modelos, texturas e biblioteca têm as licenças delas, listadas em [CREDITOS.md](CREDITOS.md).
