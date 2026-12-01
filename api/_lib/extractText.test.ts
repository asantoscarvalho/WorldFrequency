import { describe, expect, it } from 'vitest';
import { extractText } from './extractText';

const paragraph = (text: string): string => `<p>${text}</p>`;
const LONG_PARAGRAPH = paragraph(
  'O gato caminhava pelo telhado da casa antiga, observando a cidade ' +
    'que se acendia aos poucos enquanto a noite chegava devagar. ' +
    'Lá embaixo, as pessoas voltavam do trabalho, conversando sobre o dia.',
);

function articlePage(): string {
  return `<!doctype html>
<html>
  <head>
    <title>Título da aba</title>
    <style>.menu { color: red; }</style>
    <script>var rastreador = "não contar";</script>
  </head>
  <body>
    <nav><a href="/">Início</a> <a href="/contato">Contato</a></nav>
    <article>
      <h1>A noite do gato</h1>
      ${LONG_PARAGRAPH.repeat(4)}
    </article>
    <footer>Todos os direitos reservados</footer>
  </body>
</html>`;
}

describe('extractText', () => {
  it('extrai o texto do artigo e ignora menu, rodapé e scripts', () => {
    const { text } = extractText(articlePage());

    expect(text).toContain('O gato caminhava pelo telhado');
    expect(text).not.toContain('Contato');
    expect(text).not.toContain('direitos reservados');
    expect(text).not.toContain('rastreador');
    expect(text).not.toContain('color: red');
  });

  it('usa o título do artigo', () => {
    expect(extractText(articlePage()).title).toBe('Título da aba');
  });

  it('separa palavras de parágrafos vizinhos', () => {
    const html =
      '<html><head><title>T</title></head><body><article>' +
      LONG_PARAGRAPH.repeat(3) +
      '<p>fim</p><p>início</p>' +
      '</article></body></html>';

    expect(extractText(html).text).toContain('fim início');
  });

  it('junta espaços e quebras de linha em um espaço só', () => {
    const { text } = extractText(articlePage());
    expect(text).not.toMatch(/\s{2,}/);
    expect(text).toBe(text.trim());
  });

  it('em página curta, ignora o menu e separa os blocos', () => {
    const html =
      '<html><head><title>Curta</title><script>x = 1</script></head>' +
      '<body><nav>Menu</nav><div>Olá mundo</div><div>Tchau</div></body></html>';
    const { title, text } = extractText(html);

    expect(title).toBe('Curta');
    expect(text).toBe('Olá mundo Tchau');
  });

  it('devolve texto vazio para página sem texto', () => {
    const html =
      '<html><head><title>Vazia</title></head><body><script>x()</script></body></html>';
    expect(extractText(html).text).toBe('');
  });
});
