# ttyai

Agente de IA para o terminal, em português. Lê o projeto, edita arquivos, roda comandos e testes e mostra o que mudou. Você define o que ela faz sozinha e o que pergunta antes.

Funciona no macOS, no Windows e no Linux, com mais de 75 provedores de modelos, pela sua chave ou pela sua conta.

```sh
curl -fsSL https://ttyai.77-216-203-35.sslip.io/instalar | bash     # macOS e Linux
irm https://ttyai.77-216-203-35.sslip.io/instalar.ps1 | iex         # Windows
```

## De onde vem

A ttyai é feita sobre o [opencode](https://github.com/anomalyco/opencode), de código aberto (licença MIT, mantida em `LICENSE`). Não tem vínculo com o projeto original. O que é próprio daqui:

- interface e comandos em português (`/sessoes`, `/modelos`, `/ajuda`, `/desfazer`...), sem perder os nomes em inglês;
- 29 pedidos prontos com barra: `/revisar`, `/explicar`, `/testar`, `/commit`, `/seguranca`, `/lgpd` e outros;
- marca, tema, instalador, atualização e pastas separadas (`~/.config/ttyai`), sem atrapalhar um opencode já instalado;
- site e painel com terminal pelo navegador.

## Mexer no código

```sh
bun install
bun run --cwd packages/cli src/index.ts      # roda do código
bun run --cwd packages/cli typecheck
bash ttyai/montar.sh 1.0.0                   # monta para os 12 alvos e empacota
```

A pasta `ttyai/` guarda tudo o que muda em relação ao original. Para levar a uma versão nova do opencode: copie `ttyai/`, `packages/cli/src/ttyai.ts`, `packages/tui/src/logo.ts` e `packages/core/src/plugin/command/comandos.ts` para a árvore nova e rode `bun ttyai/aplicar.ts`. Se um trecho mudou de lugar, o roteiro para e diz qual.

O README original está em `README.opencode.md`.
