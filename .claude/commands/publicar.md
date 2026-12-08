---
description: Verifica, faz o commit, envia para a main e confere o site publicado na Vercel
argument-hint: '[mensagem do commit, ex.: "feat: add bubble chart"]'
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git add:*), Bash(git commit:*), Bash(git push:*), Bash(npm test:*), Bash(npm run lint:*), Bash(npm run build:*), Bash(npx prettier --check:*), Bash(curl:*)
---

Publique as mudanças atuais do Word Frequency. O site é
https://world-frequency.vercel.app; a Vercel publica sozinha a cada push na
`main`, em geral em menos de um minuto.

## Situação atual

- Arquivos alterados: !`git status --short`
- Últimos commits: !`git log --oneline -3`
- Mensagem pedida: `$ARGUMENTS`

## 1. Conferir antes de publicar

Rode `npm test`, `npm run lint`, `npm run build` e `npx prettier --check .`.
Se algo falhar, pare, mostre o erro e não faça commit.

## 2. Escolher o que entra no commit

- Adicione os arquivos **pelo nome** (`git add caminho1 caminho2`). Nunca use
  `git add -A` nem `git add .`.
- Fica de fora o que não é do projeto, como os PDFs na raiz
  (`Lista_Exercicios_*.pdf`), e qualquer arquivo de segredo (`.env*`,
  credenciais) ou gerado (`dist/`, `.vercel/`, `node_modules/`).
- Se um arquivo não rastreado parecer do projeto mas houver dúvida, pergunte.
- Se não houver nada para publicar, diga isso e pare.

## 3. Mensagem do commit

- Se veio uma mensagem acima, use-a, desde que siga o Conventional Commits
  (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`; curta, no
  imperativo, em inglês como as anteriores). Se não seguir, proponha a versão
  corrigida.
- Sem mensagem, escreva uma a partir do `git diff --staged`.
- Mostre a lista de arquivos e a mensagem, e só então faça o commit.

## 4. Enviar e esperar a Vercel

1. Antes do push, anote o nome do JavaScript publicado:
   `curl -s https://world-frequency.vercel.app/ | grep -o '/assets/index-[A-Za-z0-9_-]*\.js'`.
2. `git push` para a `main`.
3. Consulte o site a cada ~20 segundos, por até 3 minutos, até o nome do
   JavaScript mudar. Mudanças que não alteram o código da página (só
   documentação, por exemplo) não mudam esse nome: nesse caso, não espere.

## 5. Conferir o site no ar

- A página responde 200 e contém o botão `Translate`.
- `GET /api/extract-text?url=example.com` responde 200 com JSON que tem
  `text`.
- `GET /api/extract-text?url=http://localhost` responde 400 (proteção contra
  endereços internos ativa).

## Resposta

Informe o commit (hash e mensagem), se o site já está com a versão nova e o
resultado das três conferências. Se a Vercel não atualizou em 3 minutos,
diga isso e sugira olhar o painel de deploys da Vercel.
