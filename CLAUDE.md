# CLAUDE.md

Orientações para o Claude Code ao trabalhar neste repositório.

## Visão geral

**Word Frequency** é um app web de nível iniciante (Tier 1) que conta a
frequência das palavras em um bloco de texto e exibe uma tabela com cada
palavra única e o número de ocorrências, ordenada de forma decrescente pela
frequência.

A especificação completa está em [App.md](App.md). Ela é a fonte da verdade:
em caso de dúvida sobre requisitos, consulte-a antes de decidir.

## Stack

| Camada             | Escolha                                                                     |
| ------------------ | --------------------------------------------------------------------------- |
| Build/dev server   | Vite                                                                        |
| Linguagem          | TypeScript (modo `strict`), sem framework de UI                             |
| Estilo             | CSS puro                                                                    |
| Gráfico (Fase 4)   | Chart.js                                                                    |
| Nuvem (Fase 8)     | wordcloud2.js (pacote `wordcloud`)                                          |
| Testes             | Vitest (+ jsdom para testes de UI)                                          |
| Lint/format        | ESLint (typescript-eslint) + Prettier                                       |
| Bônus URL (Fase 6) | Função serverless da Vercel em `api/` + `@mozilla/readability` + `linkedom` |
| Deploy             | Vercel                                                                      |

Não adicione frameworks (React, Svelte etc.) nem dependências novas sem
perguntar ao usuário.

## Fases de desenvolvimento

Trabalhe uma fase por vez, na ordem. Ao concluir uma fase, marque-a aqui.

- [x] **Fase 0 — Setup:** projeto Vite + TS, Vitest, ESLint, Prettier, git.
- [x] **Fase 1 — Lógica de contagem (sem UI):** função pura
      `countWords(text)` em `src/core/`, com tokenização Unicode, normalização
      e ordenação. Testes unitários completos.
- [x] **Fase 2 — UI mínima:** `textarea` (`maxlength="2048"`), botão
      "Translate" e tabela renderizada a partir de `countWords`.
- [x] **Fase 3 — Validação e UX:** mensagem de erro para entrada vazia,
      contador de caracteres, total de palavras / palavras únicas, estado vazio
      da tabela, layout responsivo e acessibilidade (labels, `aria-live`).
      → **Ao fim desta fase, todos os requisitos obrigatórios estão cumpridos.**
- [x] **Fase 4 — Gráfico (Bônus 1):** gráfico de colunas do top N com
      Chart.js; opcionalmente alternar para gráfico de bolhas.
- [x] **Fase 5 — Extras de análise:** filtro de stop words (PT/EN) e
      exportação CSV.
- [x] **Fase 6 — Análise por URL (Bônus 2):** função serverless que valida a
      URL, busca a página e extrai o texto; tratamento de erros (URL inválida,
      timeout, conteúdo não-HTML, página grande); bloqueio de `localhost` e IPs
      privados (SSRF); alternância Texto/URL e indicador de carregamento na UI.
- [x] **Fase 7 — Deploy:** publicar na Vercel e escrever o README.
      Produção: https://world-frequency.vercel.app (projeto Vercel
      `world-frequency`).
- [x] **Fase 8 — Extras visuais:** abas de gráfico (colunas e nuvem de
      palavras com wordcloud2.js), seletor de 10/25/50 palavras e tabela com
      busca sem acentos, ordenação pelos cabeçalhos, coluna de % e "Mostrar
      todas" (50 linhas por padrão).
- [x] **Fase 9 — Tema escuro:** segue o sistema por padrão, com seletor
      Automático/Claro/Escuro salvo no `localStorage`. Cores em variáveis CSS
      (`styles.css`); gráficos e nuvem leem `--chart-*` e `--cloud-*` e são
      redesenhados ao trocar. O script no `<head>` do `index.html` aplica o
      tema antes de a página aparecer e repete a regra de `resolveTheme`.

## Requisitos obrigatórios (User Stories)

- A tela tem uma caixa de entrada de texto, um botão **"Translate"** e uma
  tabela de frequência de palavras. Mantenha o rótulo "Translate", como está
  na especificação.
- A caixa aceita texto digitado ou colado, com limite de **2048 caracteres**.
- Clicar em "Translate" analisa o texto digitado.
- Se a caixa estiver vazia, mostrar uma **mensagem de erro** (texto só com
  espaços em branco também conta como vazio).
- A tabela é preenchida ao clicar em "Translate": cada linha tem a palavra e
  o número de ocorrências.
- A tabela é ordenada em **ordem decrescente de frequência**.

## Decisões de implementação

A especificação não define estes pontos. Use estes padrões e mantenha-os
fáceis de mudar:

- **Maiúsculas/minúsculas:** contar sem diferenciar ("The" e "the" são a
  mesma palavra).
- **Pontuação:** remover a pontuação das bordas das palavras; manter
  apóstrofos e hífens internos ("don't", "bem-vindo").
- **Acentos/Unicode:** tratar letras acentuadas como parte da palavra (regex
  com `\p{L}` e a flag `u`).
- **Empates:** em caso de mesma frequência, ordenar alfabeticamente
  (`localeCompare`).
- **Sem palavras:** texto só com pontuação/números é tratado como erro, igual
  à entrada vazia.
- **Limite de 2048 caracteres:** vale para o texto digitado. Para conteúdo de
  URL (Fase 6), o limite é de 20.000 caracteres (`MAX_URL_TEXT_LENGTH`,
  decidido com o usuário); páginas maiores são cortadas com aviso na tela.

## Estrutura de pastas

```
WorldFrequency/
├── App.md                  # especificação (não editar)
├── CLAUDE.md
├── README.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── api/                    # Fase 6 — funções serverless (Vercel)
│   ├── extract-text.ts     # GET /api/extract-text?url=...
│   └── _lib/               # código e testes do servidor ("_" não vira rota)
└── src/
    ├── main.ts             # ponto de entrada: conecta UI e lógica
    ├── styles.css
    ├── types.ts            # tipos compartilhados (ex.: WordCount)
    ├── core/               # lógica pura — sem DOM, sem I/O
    │   ├── tokenize.ts
    │   ├── tokenize.test.ts
    │   ├── wordFrequency.ts
    │   ├── wordFrequency.test.ts
    │   ├── stopWords.ts    # Fase 5
    │   ├── url.ts          # Fase 6 — validação e corte do texto de URL
    │   └── tableView.ts    # Fase 8 — busca, ordenação e % da tabela
    └── ui/                 # tudo que toca o DOM
        ├── form.ts         # input, botão, validação, mensagens de erro
        ├── table.ts
        ├── chart.ts        # Fase 4 — gráfico de colunas
        ├── charts.ts       # Fase 8 — abas e seletor de palavras
        ├── wordCloud.ts    # Fase 8 — nuvem de palavras
        ├── exportCsv.ts    # Fase 5
        ├── theme.ts        # Fase 9 — tema claro/escuro
        └── urlSource.ts    # Fase 6 — modo URL
```

Crie arquivos apenas quando a fase correspondente começar.

## Comandos

Os scripts são criados na Fase 0 e devem existir no `package.json` com estes
nomes:

```bash
npm install            # instalar dependências
npm run dev            # servidor de desenvolvimento (Vite)
npm run build          # typecheck (navegador e servidor) + build de produção
npm run preview        # servir o build localmente
npm test               # rodar os testes uma vez (vitest run)
npm run test:watch     # testes em modo watch
npm run lint           # ESLint
npm run format         # Prettier (escreve)
npx vercel dev         # Fase 6: roda front + funções em api/ como na Vercel
                       # (o npm run dev também atende /api/extract-text)
```

Antes de dar uma tarefa por concluída, rode `npm test`, `npm run lint` e
`npm run build` e confirme que passam.

### Comandos do Claude Code

Em `.claude/commands/` (chame com `/nome` no Claude Code):

| Comando                            | O que faz                                                                  |
| ---------------------------------- | -------------------------------------------------------------------------- |
| `/verificar [filtro]`              | Testes, lint, build e Prettier, com resumo; o filtro limita os testes      |
| `/nova-funcionalidade <descrição>` | Implementa seguindo estas convenções, com testes, docs e uma fase nova     |
| `/publicar [mensagem]`             | Verifica, faz commit (só arquivos do projeto), push e confere o site no ar |

## Convenções de código

- **Separação de camadas:** `src/core/` contém apenas funções puras
  (entrada → saída, sem DOM, sem `fetch`, sem estado global). `src/ui/`
  manipula o DOM e chama `core`. `main.ts` só faz a ligação inicial.
- **TypeScript:** modo `strict`; não usar `any` (prefira `unknown` + checagem);
  tipar explicitamente os retornos de funções exportadas.
- **Exports:** apenas named exports, sem `export default`.
- **Nomes:** identificadores e nomes de arquivo em inglês; arquivos em
  `camelCase.ts`; funções em `camelCase`; tipos/interfaces em `PascalCase`;
  constantes de módulo em `UPPER_SNAKE_CASE` (ex.: `MAX_INPUT_LENGTH = 2048`).
- **Textos da interface:** em português, exceto o botão "Translate".
- **Formatação:** Prettier com indentação de 2 espaços, aspas simples e
  ponto e vírgula.
- **DOM:** usar `textContent` (nunca `innerHTML` com conteúdo do usuário) para
  evitar XSS; buscar elementos por `id` ou `data-*`, não por classes de estilo.
- **Testes:** Vitest, arquivos `*.test.ts` ao lado do código testado. Toda
  função em `core/` tem testes cobrindo: texto vazio, pontuação,
  maiúsculas/minúsculas, acentos, empates e o limite de 2048 caracteres.
- **Commits:** Conventional Commits (`feat:`, `fix:`, `test:`, `refactor:`,
  `chore:`, `docs:`), mensagens curtas no imperativo.
- **Simplicidade:** é um projeto de nível iniciante. Não crie abstrações,
  camadas ou dependências além do que a fase atual precisa.

## Referências

- [Bag of Words Model (Wikipedia)](https://en.wikipedia.org/wiki/Bag-of-words_model)
- Exemplos: [Word Frequency Counter](https://codepen.io/maxotar/pen/aLrwJM),
  [Bubble Chart](https://codepen.io/Quendoline/pen/pjELpM),
  [Svelte Word Frequency](https://codepen.io/borntofrappe/pen/QWWWqQM)
