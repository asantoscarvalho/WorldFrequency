// Testes da função GET de api/extract-text.ts. Ficam em _lib porque todo
// arquivo direto em api/ vira uma rota na Vercel.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../extract-text';
import { LOCAL_ADDRESS_MESSAGE, MAX_URL_TEXT_LENGTH } from '../../src/core/url';
import { NO_TEXT_MESSAGE } from './extractText';
import { FetchError, fetchHtml } from './safeFetch';

vi.mock('./safeFetch', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./safeFetch')>()),
  fetchHtml: vi.fn(),
}));
const fetchHtmlMock = vi.mocked(fetchHtml);

function call(url: string): Promise<Response> {
  return GET(
    new Request(
      `http://localhost/api/extract-text?url=${encodeURIComponent(url)}`,
    ),
  );
}

function page(body: string): { url: URL; html: string } {
  return {
    url: new URL('https://exemplo.com/final'),
    html: `<html><head><title>Exemplo</title></head><body><div>${body}</div></body></html>`,
  };
}

describe('GET /api/extract-text', () => {
  beforeEach(() => {
    fetchHtmlMock.mockReset();
  });

  it('devolve título, texto e endereço final', async () => {
    fetchHtmlMock.mockResolvedValue(page('Olá mundo'));

    const response = await call('exemplo.com');

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(await response.json()).toEqual({
      url: 'https://exemplo.com/final',
      title: 'Exemplo',
      text: 'Olá mundo',
      truncated: false,
    });
    expect(fetchHtmlMock).toHaveBeenCalledWith(new URL('https://exemplo.com'));
  });

  it('corta o texto em 20.000 caracteres e avisa', async () => {
    fetchHtmlMock.mockResolvedValue(page('palavra '.repeat(3000)));

    const body: unknown = await (await call('https://exemplo.com')).json();

    expect(body).toMatchObject({ truncated: true });
    const text = (body as { text: string }).text;
    expect(text.length).toBeLessThanOrEqual(MAX_URL_TEXT_LENGTH);
  });

  it('recusa URL inválida sem buscar nada', async () => {
    const response = await call('');
    expect(response.status).toBe(400);
    expect(fetchHtmlMock).not.toHaveBeenCalled();
  });

  it('recusa localhost sem buscar nada', async () => {
    const response = await call('http://localhost:3000');
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: LOCAL_ADDRESS_MESSAGE });
    expect(fetchHtmlMock).not.toHaveBeenCalled();
  });

  it('responde 422 quando a página não tem texto', async () => {
    fetchHtmlMock.mockResolvedValue(page(''));
    const response = await call('https://exemplo.com');
    expect(response.status).toBe(422);
    expect(await response.json()).toEqual({ error: NO_TEXT_MESSAGE });
  });

  it.each([
    ['BLOCKED_ADDRESS', 400],
    ['TIMEOUT', 504],
    ['TOO_LARGE', 413],
    ['NOT_HTML', 415],
    ['HTTP_STATUS', 502],
    ['DNS', 502],
  ] as const)('traduz o erro %s para o status %i', async (code, status) => {
    fetchHtmlMock.mockRejectedValue(new FetchError(code, `mensagem ${code}`));

    const response = await call('https://exemplo.com');

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({ error: `mensagem ${code}` });
  });

  it('não expõe detalhes de erros inesperados', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fetchHtmlMock.mockRejectedValue(new Error('detalhe interno'));

    const response = await call('https://exemplo.com');

    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain(
      'detalhe interno',
    );
  });
});
