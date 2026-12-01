// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import type { ExtractedPage } from '../types';
import {
  CONNECTION_ERROR_MESSAGE,
  SERVICE_ERROR_MESSAGE,
  fetchPageText,
  renderSourceNote,
  setupSourceToggle,
} from './urlSource';

const PAGE: ExtractedPage = {
  url: 'https://exemplo.com/artigo',
  title: 'Um artigo',
  text: 'gato rato gato',
  truncated: false,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('setupSourceToggle', () => {
  function createToggle(): {
    form: HTMLFormElement;
    text: HTMLDivElement;
    url: HTMLDivElement;
    radio: (value: string) => HTMLInputElement;
  } {
    document.body.innerHTML = `
      <form>
        <input type="radio" name="source" value="text" checked />
        <input type="radio" name="source" value="url" />
        <div id="t"></div>
        <div id="u"></div>
      </form>`;
    const form = document.querySelector('form') as HTMLFormElement;
    return {
      form,
      text: document.getElementById('t') as HTMLDivElement,
      url: document.getElementById('u') as HTMLDivElement,
      radio: (value) =>
        form.querySelector(`input[value="${value}"]`) as HTMLInputElement,
    };
  }

  it('começa mostrando só o painel de texto', () => {
    const { form, text, url } = createToggle();
    const getSource = setupSourceToggle(form, { text, url }, () => {});

    expect(getSource()).toBe('text');
    expect(text.hidden).toBe(false);
    expect(url.hidden).toBe(true);
  });

  it('troca de painel e avisa quando a fonte muda', () => {
    const { form, text, url, radio } = createToggle();
    const onChange = vi.fn();
    const getSource = setupSourceToggle(form, { text, url }, onChange);

    radio('url').click();

    expect(getSource()).toBe('url');
    expect(text.hidden).toBe(true);
    expect(url.hidden).toBe(false);
    expect(onChange).toHaveBeenCalledWith('url');
  });
});

describe('fetchPageText', () => {
  it('chama a API com a URL codificada e devolve a página', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => jsonResponse(PAGE));

    await expect(
      fetchPageText('https://exemplo.com/a b?x=1&y=2', fetchFn),
    ).resolves.toEqual(PAGE);
    expect(fetchFn.mock.calls[0]?.[0]).toBe(
      '/api/extract-text?url=https%3A%2F%2Fexemplo.com%2Fa%20b%3Fx%3D1%26y%3D2',
    );
  });

  it('repassa a mensagem de erro do servidor', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse({ error: 'A página respondeu com erro 404.' }, 502),
    );

    await expect(fetchPageText('https://exemplo.com', fetchFn)).rejects.toThrow(
      'A página respondeu com erro 404.',
    );
  });

  it('avisa quando não consegue falar com o servidor', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => {
      throw new TypeError('Failed to fetch');
    });

    await expect(fetchPageText('https://exemplo.com', fetchFn)).rejects.toThrow(
      CONNECTION_ERROR_MESSAGE,
    );
  });

  it('avisa quando a resposta não é JSON (ex.: rota inexistente)', async () => {
    const fetchFn = vi.fn<typeof fetch>(
      async () => new Response('<html>404</html>', { status: 404 }),
    );

    await expect(fetchPageText('https://exemplo.com', fetchFn)).rejects.toThrow(
      SERVICE_ERROR_MESSAGE,
    );
  });

  it('recusa resposta com formato inesperado', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse({ text: 123 }),
    );

    await expect(fetchPageText('https://exemplo.com', fetchFn)).rejects.toThrow(
      SERVICE_ERROR_MESSAGE,
    );
  });
});

describe('renderSourceNote', () => {
  it('mostra o título e o endereço da página', () => {
    const note = document.createElement('p');
    renderSourceNote(note, PAGE);
    expect(note.textContent).toBe(
      'Texto extraído de "Um artigo" (https://exemplo.com/artigo).',
    );
  });

  it('usa o endereço quando a página não tem título', () => {
    const note = document.createElement('p');
    renderSourceNote(note, { ...PAGE, title: '' });
    expect(note.textContent).toContain('"https://exemplo.com/artigo"');
  });

  it('avisa quando o texto foi cortado em 20.000 caracteres', () => {
    const note = document.createElement('p');
    renderSourceNote(note, { ...PAGE, truncated: true });
    expect(note.textContent).toContain(
      'foram analisados só os primeiros 20.000 caracteres',
    );
  });

  it('fica vazia sem página', () => {
    const note = document.createElement('p');
    renderSourceNote(note, PAGE);
    renderSourceNote(note, null);
    expect(note.textContent).toBe('');
  });
});
