# Segurança

## Achou uma falha?

Não conte os detalhes em público. Abra uma issue dizendo só que encontrou uma falha, sem explicar qual, e combinamos um jeito reservado de receber o resto.

## O que já está protegido

- **Mensagens.** Tudo o que chega ao servidor passa por `src/jogo/pedidos.ts`, que confere nome, tipo e tamanho antes de o jogo ver.
- **Conexões.** Há limite de pessoas, de conexões por endereço, de mensagens por segundo e de tamanho. Quem passa do limite é desligado.
- **Páginas.** Cada HTML diz de onde aceita scripts, imagens e conexões (CSP). O que as pessoas escrevem entra na tela como texto, nunca como HTML.
- **Código dos desafios.** Roda em `publico/caixa.html`, uma caixa sem rede e sem acesso à conta, no navegador de quem escreveu.
- **Login.** O GitHub confirma a conta. O jogo só pede o que já é público no perfil e não guarda a senha nem o token do GitHub.
- **Progresso.** A cópia que fica com cada pessoa é assinada: mudar um número invalida a cópia.

`npm test` repete os ataques conhecidos (`src/ferramentas/testes/ataques.ts` e `login.ts`).

## O que ainda não protege

- O navegador avisa que o desafio de código foi resolvido, e o servidor acredita. Vale pontos do jogo, nada além disso.
- Não há como expulsar ou silenciar alguém do chat.
- O login vale 30 dias, e não dá para cancelar um só. Trocar o `SEGREDO` desconecta todo mundo e invalida as cópias de progresso.
- Quando o servidor reinicia sem os arquivos, a pessoa pode apresentar uma cópia antiga dela mesma e voltar no tempo.
