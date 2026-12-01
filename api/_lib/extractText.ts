import { Readability } from '@mozilla/readability';
import { parseHTML } from 'linkedom';

export const NO_TEXT_MESSAGE =
  'Não encontrei texto para analisar nesta página.';

export interface ExtractedText {
  title: string;
  text: string;
}

// Partes da página que nunca são conteúdo. Saem antes do Readability, que
// em páginas curtas às vezes mantém o menu junto com o texto.
const NON_CONTENT_SELECTOR =
  'script, style, noscript, template, svg, iframe, nav, aside, footer';

// Fim de bloco: sem um espaço aqui, "<p>fim</p><p>início</p>" viraria
// "fiminício" ao juntar o texto.
const BLOCK_END =
  /<\/(p|div|li|ul|ol|dl|dt|dd|h[1-6]|table|tr|td|th|blockquote|pre|section|article|main|header|figure|figcaption|caption)>|<br\s*\/?>|<hr\s*\/?>/gi;

type ParsedDocument = ReturnType<typeof parseHTML>['document'];

export function extractText(html: string): ExtractedText {
  const document = parseClean(html);
  const pageTitle = document.title.trim();

  // Readability é o "modo leitura" do Firefox: separa o artigo do resto da
  // página. Ele altera o documento; para a alternativa, analisamos de novo.
  const article = new Readability(
    document as unknown as ConstructorParameters<typeof Readability>[0],
  ).parse();
  const contentHtml = article?.content ?? parseClean(html).body?.innerHTML;

  return {
    title: article?.title?.trim() || pageTitle,
    text: htmlToText(contentHtml ?? ''),
  };
}

function parseClean(html: string): ParsedDocument {
  const { document } = parseHTML(html);
  for (const element of document.querySelectorAll(NON_CONTENT_SELECTOR)) {
    element.remove();
  }
  return document;
}

function htmlToText(html: string): string {
  const spaced = html.replace(BLOCK_END, '$& ');
  const { document } = parseHTML(
    `<!doctype html><html><body>${spaced}</body></html>`,
  );
  return (document.body?.textContent ?? '').replace(/\s+/g, ' ').trim();
}
