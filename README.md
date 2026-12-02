# Word Frequency

Conta quantas vezes cada palavra aparece em um texto (ou em uma página da
web) e mostra o resultado em uma tabela, da palavra mais frequente para a
menos frequente, com gráfico de colunas e nuvem de palavras.

**Use online:** <https://world-frequency.vercel.app>

![Tela do Word Frequency analisando um texto curto sobre um gato e um rato](docs/screenshot.png)

Projeto de nível iniciante (Tier 1). A especificação original está em
[App.md](App.md).

## O que o app faz

- **Contagem de palavras:** cole ou digite até 2048 caracteres e clique em
  **Translate**. A tabela mostra cada palavra e o número de ocorrências.
- **Mensagens de erro:** caixa vazia (ou só com espaços), texto sem palavras
  (só números ou pontuação) e endereço inválido têm cada um sua mensagem.
- **Resumo:** total de palavras e de palavras únicas.
- **Gráficos em abas:** colunas ou **nuvem de palavras**, com 10, 25 ou 50
  palavras. Na nuvem, as palavras mais frequentes ficam maiores e mais
  escuras; passar o mouse mostra a contagem.
- **Tabela completa:** busca por palavra (ignora acentos: "acao" acha
  "ação"), ordenação clicando em "Palavra" ou "Ocorrências", coluna de % e as
  50 primeiras linhas com o botão "Mostrar todas".
- **Filtro de palavras comuns** (artigos, preposições, pronomes…) em
  português e inglês, desligado por padrão.
- **Exportar CSV** com todas as palavras da análise.
- **Análise por URL:** informe o endereço de uma página e o app extrai o texto
  principal (sem menus e rodapés) e analisa até 20.000 caracteres.
- **Tema escuro:** segue o tema do sistema, com opção de escolher Claro ou
  Escuro (a escolha fica salva no navegador).
- **Acessível e responsivo:** rótulos em todos os campos, erros e resultados
  anunciados por leitores de tela, navegação por teclado e layout para
  celular.

## Como as palavras são contadas

| Situação                   | Regra                                | Exemplo                          |
| -------------------------- | ------------------------------------ | -------------------------------- |
| Maiúsculas e minúsculas    | Não diferencia                       | "The", "the" e "THE" → `the` (3) |
| Pontuação nas bordas       | É removida                           | "gato," e "(gato)" → `gato`      |
| Apóstrofo e hífen internos | Fazem parte da palavra               | `don't`, `bem-vindo`             |
| Acentos                    | Fazem parte da palavra e diferenciam | `café` ≠ `cafe`                  |
| Números e emojis           | Não são palavras                     | "2024" é ignorado                |
| Empates                    | Ordem alfabética do português        | `ébano` vem antes de `elefante`  |

O apóstrofo curvo (’) é tratado como o reto ('), e o mesmo acento digitado
de formas diferentes no Unicode conta como a mesma letra.

## Tecnologias

- [Vite](https://vite.dev/) + TypeScript (modo `strict`), sem framework de
  interface.
- CSS puro.
- [Chart.js](https://www.chartjs.org/) para o gráfico de colunas e
  [wordcloud2.js](https://github.com/timdream/wordcloud2.js) para a nuvem de
  palavras.
- [Vitest](https://vitest.dev/) + jsdom para os testes.
- ESLint + Prettier.
- Função serverless da [Vercel](https://vercel.com/) com
  [@mozilla/readability](https://github.com/mozilla/readability) e
  [linkedom](https://github.com/WebReflection/linkedom) para a análise por URL.

## Como rodar

Requer Node.js 22 ou mais novo.

```bash
npm install
npm run dev
```

Abra o endereço que aparecer no terminal (normalmente
<http://localhost:5173>). O `npm run dev` já atende a análise por URL; não é
preciso conta na Vercel para desenvolver.

| Comando              | O que faz                                              |
| -------------------- | ------------------------------------------------------ |
| `npm run dev`        | Servidor de desenvolvimento, com a API de URL          |
| `npm run build`      | Checa os tipos (navegador e servidor) e gera o build   |
| `npm run preview`    | Serve o build localmente (sem a API de URL)            |
| `npm test`           | Roda os testes uma vez                                 |
| `npm run test:watch` | Roda os testes a cada arquivo salvo                    |
| `npm run lint`       | ESLint                                                 |
| `npm run format`     | Formata o código com o Prettier                        |
| `npx vercel dev`     | Roda o app como na Vercel (pede login na primeira vez) |

> **Windows:** se `npm test` falhar com
> `Cannot read properties of undefined (reading 'config')`, o terminal abriu
> a pasta com a letra do drive minúscula (`c:\`). Entre de novo com
> `cd C:\caminho\do\projeto` e rode outra vez.

## Estrutura

```
├── index.html            # a página
├── src/
│   ├── main.ts           # liga a interface à lógica
│   ├── core/             # lógica pura, sem DOM nem rede (contagem,
│   │                     # palavras comuns, validação de URL)
│   └── ui/               # tudo que mexe na página (formulário, tabela,
│                         # gráfico, CSV, modo URL)
├── api/
│   ├── extract-text.ts   # GET /api/extract-text (função da Vercel)
│   └── _lib/             # busca segura, extração de texto e testes
│                         # (o "_" impede que virem rotas)
└── docs/screenshot.png
```

Os testes ficam ao lado do código testado (`*.test.ts`).

## Análise por URL

A página chama `GET /api/extract-text?url=<endereço>`, que responde em JSON:

```json
{
  "url": "https://exemplo.com/artigo",
  "title": "Título da página",
  "text": "texto extraído…",
  "truncated": false
}
```

Em caso de erro, a resposta é `{ "error": "mensagem para o usuário" }` com o
status HTTP correspondente: 400 para endereço inválido ou interno, 413 para
página grande demais, 415 para conteúdo que não é HTML, 422 para página sem
texto, 502 para erro do site e 504 para tempo esgotado.

**Limites:** 8 segundos por busca, 2 MB de HTML (já descompactado), até 3
redirecionamentos e 20.000 caracteres de texto analisado. Acima disso, o texto
é cortado sem partir palavras e a página avisa.

**Segurança:** como o servidor busca endereços informados pelo usuário, ele
não acessa a rede interna (proteção contra SSRF):

- Só aceita `http` e `https`, sem usuário ou senha no endereço.
- Recusa `localhost`, nomes de rede local (`.local`, `.internal`, nomes sem
  ponto) e IPs privados, de loopback, link-local, reservados e o endereço de
  metadados de nuvem (`169.254.169.254`), em IPv4 e IPv6.
- A checagem do IP acontece **no momento da conexão**, depois da consulta ao
  DNS. Por isso pega domínios públicos que apontam para IPs internos e vale
  para cada redirecionamento.

## Deploy na Vercel

1. Em [vercel.com](https://vercel.com/), clique em **Add New → Project** e
   importe este repositório. A Vercel detecta o Vite sozinha.
2. Confirme. Cada `git push` na `main` publica uma nova versão.

A pasta `api/` vira a função serverless automaticamente; não há variáveis de
ambiente para configurar.

## Testes

```bash
npm test
```

Cobrem a contagem (pontuação, maiúsculas, acentos, empates, limite de 2048
caracteres), o filtro de palavras comuns, o CSV, a validação de URL, a
proteção contra endereços internos (com um servidor HTTP local de verdade), a
extração de texto e o comportamento da página (erros, carregamento, gráfico e
exportação).
