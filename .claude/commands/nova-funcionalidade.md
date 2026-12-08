---
description: Implementa uma funcionalidade nova seguindo as convenções do projeto (testes, docs e uma fase nova no CLAUDE.md)
argument-hint: <descrição da funcionalidade>
---

Implemente esta funcionalidade no Word Frequency:

> $ARGUMENTS

Se a descrição acima estiver vazia, pergunte ao usuário o que ele quer antes
de qualquer outra coisa.

## 1. Entender antes de mexer

- Leia o `CLAUDE.md` (convenções, estrutura, fases já feitas) e o `App.md`
  (especificação; não edite este arquivo).
- Veja se a funcionalidade já existe em parte, para estender em vez de
  duplicar.
- Mantenha os requisitos obrigatórios intactos: botão "Translate", limite de
  2048 caracteres, erro para caixa vazia, tabela em ordem decrescente.

## 2. Combinar com o usuário o que for dele decidir

- **Dependência nova:** o CLAUDE.md proíbe instalar sem perguntar. Apresente
  as opções (incluindo fazer sem dependência) com prós e contras e espere a
  resposta.
- **Escolhas de comportamento** sem resposta óbvia: pergunte, com uma opção
  recomendada.
- Escolhas técnicas com padrão claro: decida e conte o que decidiu.

## 3. Implementar seguindo as convenções

- **Lógica pura** (sem DOM, sem `fetch`) em `src/core/`, com
  `*.test.ts` ao lado cobrindo: texto vazio, pontuação, maiúsculas/minúsculas,
  acentos, empates e o limite de 2048 caracteres.
- **Interface** em `src/ui/`, também com testes (jsdom). `main.ts` só liga as
  peças.
- TypeScript `strict`, sem `any`, só named exports, retornos tipados.
- Textos da interface em português; `textContent`, nunca `innerHTML` com
  conteúdo do usuário; elementos buscados por `id` ou `data-*`.
- **Cores** sempre por variáveis em `src/styles.css`, com valor no tema claro
  (`:root`) e no escuro (`:root[data-theme='dark']`). Confira o contraste nos
  dois temas: texto >= 4,5:1; bordas, barras e ícones >= 3:1.
- **Gráficos** leem as cores com `themeColor` e se redesenham na troca de
  tema.
- Acessibilidade: rótulos em todos os campos, `aria-live` para resultados que
  mudam, navegação por teclado.
- Código do servidor (`api/`): auxiliares e testes em `api/_lib/` (o `_`
  impede que virem rotas); imports com `.js`; nunca acessar endereços
  internos (use `fetchHtml`, que já bloqueia).

## 4. Verificar

- Rode `npm test`, `npm run lint`, `npm run build` e
  `npx prettier --check .`; tudo precisa passar.
- Se a mudança for visual, veja a página num navegador de verdade
  (`npm run build` + `npx vite preview`, ou `npm run dev`), no computador e
  no celular, nos temas claro e escuro, e procure erros no console.

## 5. Documentar

- No `CLAUDE.md`: acrescente a próxima fase (numeração seguinte à última),
  já marcada `[x]`, com um resumo do que foi feito e das decisões; atualize a
  estrutura de pastas e a tabela de stack se houver arquivo ou dependência
  nova.
- No `README.md`: atualize a lista "O que o app faz" e, se for o caso,
  "Tecnologias".

## 6. Entregar

Resuma o que mudou para o usuário (o que ele vê, decisões tomadas, pontos de
atenção) e proponha uma mensagem de commit no padrão Conventional Commits
(`feat: ...`). Não faça commit nem push: para publicar, o usuário usa
`/publicar`.
