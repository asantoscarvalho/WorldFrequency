---
description: Roda testes, lint, build e Prettier e resume o resultado
argument-hint: '[filtro dos testes, ex.: src/core ou tableView]'
allowed-tools: Bash(npm test:*), Bash(npx vitest run:*), Bash(npm run lint:*), Bash(npm run build:*), Bash(npx prettier --check:*), Bash(git status:*)
---

Verifique o projeto Word Frequency, como o CLAUDE.md exige antes de dar uma
tarefa por concluída. Não altere nenhum arquivo: este comando só confere.

## Filtro dos testes

Filtro recebido: `$ARGUMENTS`

- Sem filtro: rode a suíte inteira com `npm test`.
- Com filtro: rode só os testes que casam com ele, com
  `npx vitest run $ARGUMENTS`. Lint, build e Prettier rodam sempre no projeto
  inteiro.

## Passos (nesta ordem, mesmo que um falhe)

1. Testes (`npm test` ou `npx vitest run <filtro>`).
2. Lint: `npm run lint`.
3. Build com checagem de tipos do navegador e do servidor: `npm run build`.
4. Formatação: `npx prettier --check .`.

No Windows, rode os comandos a partir de `C:\...` (letra do drive
maiúscula). Com `c:\` minúsculo, o Vitest carrega duas cópias de si mesmo e
falha com `Cannot read properties of undefined (reading 'config')`; isso é do
ambiente, não do código.

## Resposta

Comece com uma tabela de uma linha por etapa: etapa, resultado (passou ou
falhou) e um número-chave (testes que passaram, erros de lint, tamanho do
JavaScript gerado comprimido, arquivos fora do padrão).

Para cada etapa que falhou:

- mostre só o trecho da saída que explica a falha (arquivo, linha, mensagem);
- diga a causa provável em uma frase;
- proponha a correção, mas não a aplique sem o usuário pedir.

Se tudo passou, diga isso em uma linha, sem repetir a tabela em texto.
