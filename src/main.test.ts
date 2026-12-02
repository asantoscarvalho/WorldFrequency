// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import indexHtml from '../index.html?raw';
import { LOCAL_ADDRESS_MESSAGE } from './core/url';
import {
  EMPTY_INPUT_MESSAGE,
  NO_WORDS_MESSAGE,
  ONLY_STOP_WORDS_MESSAGE,
} from './ui/form';
import { EMPTY_TABLE_MESSAGE } from './ui/table';

// O jsdom não desenha em <canvas> nem baixa arquivos; aqui só conferimos que a
// página envia os dados certos aos gráficos e à exportação (os dois módulos
// têm seus próprios testes).
const chartsUpdateMock = vi.hoisted(() => vi.fn());
const chartsRefreshMock = vi.hoisted(() => vi.fn());
vi.mock('./ui/charts', () => ({
  setupCharts: () => ({ update: chartsUpdateMock, refresh: chartsRefreshMock }),
}));
const downloadCsvMock = vi.hoisted(() => vi.fn());
vi.mock('./ui/exportCsv', () => ({ downloadCsv: downloadCsvMock }));

function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) {
    throw new Error(`#${id} não encontrado`);
  }
  return element;
}

const input = (): HTMLTextAreaElement =>
  byId('text-input', HTMLTextAreaElement);
const errorMessage = (): HTMLParagraphElement =>
  byId('input-error', HTMLParagraphElement);
const summary = (): HTMLParagraphElement =>
  byId('summary', HTMLParagraphElement);

// Palavra e ocorrências (a coluna de % é conferida à parte).
function tableRows(): (string | null)[][] {
  return Array.from(
    byId('frequency-table-body', HTMLTableSectionElement).rows,
    (row) => Array.from(row.cells, (cell) => cell.textContent).slice(0, 2),
  );
}

const ignoreStopWords = (): HTMLInputElement =>
  byId('ignore-stop-words', HTMLInputElement);
const exportButton = (): HTMLButtonElement =>
  byId('export-csv', HTMLButtonElement);

function submit(text: string): void {
  input().value = text;
  byId('text-form', HTMLFormElement).querySelector('button')?.click();
}

describe('página (index.html + main.ts)', () => {
  beforeEach(async () => {
    // HTML fixo do próprio projeto, não conteúdo do usuário.
    document.documentElement.innerHTML = new DOMParser().parseFromString(
      indexHtml,
      'text/html',
    ).documentElement.innerHTML;
    chartsUpdateMock.mockClear();
    chartsRefreshMock.mockClear();
    localStorage.clear();
    downloadCsvMock.mockClear();
    vi.resetModules();
    await import('./main');
  });

  describe('estado inicial', () => {
    it('mostra a caixa de texto com rótulo e limite de 2048 caracteres', () => {
      expect(input().maxLength).toBe(2048);
      expect(input().labels?.[0]?.textContent).toBe('Texto para analisar');
    });

    it('mostra o botão "Translate"', () => {
      const button = byId('text-form', HTMLFormElement).querySelector('button');
      expect(button?.textContent).toBe('Translate');
      expect(button?.type).toBe('submit');
    });

    it('mostra a tabela com cabeçalho e o estado vazio', () => {
      const table = byId('frequency-table', HTMLTableElement);
      const headers = Array.from(table.tHead?.rows[0]?.cells ?? [], (cell) =>
        cell.textContent?.trim(),
      );
      expect(headers).toEqual(['Palavra', 'Ocorrências', '%']);
      expect(tableRows()).toEqual([[EMPTY_TABLE_MESSAGE]]);
    });

    it('mostra o contador zerado e nenhuma mensagem de erro', () => {
      expect(byId('char-count', HTMLParagraphElement).textContent).toBe(
        '0 / 2048 caracteres',
      );
      expect(errorMessage().hidden).toBe(true);
      expect(summary().textContent).toBe('');
    });

    it('começa com o gráfico escondido', () => {
      expect(byId('chart-figure', HTMLElement).hidden).toBe(true);
      expect(
        byId('frequency-chart', HTMLCanvasElement).getAttribute('role'),
      ).toBe('img');
    });

    it('liga a caixa de texto ao contador e à mensagem de erro', () => {
      expect(input().getAttribute('aria-describedby')).toBe(
        'char-count input-error',
      );
      expect(errorMessage().getAttribute('role')).toBe('alert');
      expect(summary().getAttribute('aria-live')).toBe('polite');
    });
  });

  describe('tema', () => {
    const themeSelect = (): HTMLSelectElement =>
      byId('theme', HTMLSelectElement);

    it('mostra o seletor de tema em "Automático"', () => {
      expect(themeSelect().value).toBe('system');
      expect(themeSelect().labels?.[0]?.textContent).toContain('Tema');
      expect(
        Array.from(themeSelect().options, (option) => option.textContent),
      ).toEqual(['Automático', 'Claro', 'Escuro']);
    });

    it('aplica o tema escuro e redesenha os gráficos', () => {
      themeSelect().value = 'dark';
      themeSelect().dispatchEvent(new Event('change'));

      expect(document.documentElement.dataset.theme).toBe('dark');
      expect(chartsRefreshMock).toHaveBeenCalled();
    });
  });

  describe('análise', () => {
    it('preenche a tabela em ordem decrescente e mostra o resumo', () => {
      submit('O gato viu o rato. O rato fugiu!');

      expect(tableRows()).toEqual([
        ['o', '3'],
        ['rato', '2'],
        ['fugiu', '1'],
        ['gato', '1'],
        ['viu', '1'],
      ]);
      expect(summary().textContent).toBe(
        'Total de palavras: 8 · Palavras únicas: 5',
      );
      expect(errorMessage().hidden).toBe(true);
    });

    it('mostra a porcentagem de cada palavra e quantas há', () => {
      submit('O gato viu o rato. O rato fugiu!');

      const firstRow = byId('frequency-table-body', HTMLTableSectionElement)
        .rows[0];
      expect(firstRow?.cells[2]?.textContent).toBe('37,5%');
      expect(byId('table-status', HTMLParagraphElement).textContent).toBe(
        '5 palavras.',
      );
      expect(byId('table-search', HTMLInputElement).disabled).toBe(false);
    });

    it('envia as palavras contadas para os gráficos', () => {
      submit('gato rato gato');

      expect(chartsUpdateMock).toHaveBeenCalledOnce();
      expect(chartsUpdateMock).toHaveBeenCalledWith([
        { word: 'gato', count: 2 },
        { word: 'rato', count: 1 },
      ]);
    });

    it('envia lista vazia para os gráficos quando há erro', () => {
      submit('');
      expect(chartsUpdateMock).toHaveBeenLastCalledWith([]);
    });
  });

  describe('erros', () => {
    it('mostra erro e devolve o foco à caixa quando o texto está vazio', () => {
      submit('');

      expect(errorMessage().hidden).toBe(false);
      expect(errorMessage().textContent).toBe(EMPTY_INPUT_MESSAGE);
      expect(input().getAttribute('aria-invalid')).toBe('true');
      expect(document.activeElement).toBe(input());
      expect(tableRows()).toEqual([[EMPTY_TABLE_MESSAGE]]);
    });

    it('trata texto só com espaços em branco como vazio', () => {
      submit('   \n  ');
      expect(errorMessage().textContent).toBe(EMPTY_INPUT_MESSAGE);
    });

    it('mostra erro quando o texto só tem números e pontuação', () => {
      submit('123 ... !!!');
      expect(errorMessage().textContent).toBe(NO_WORDS_MESSAGE);
    });

    it('limpa a tabela e o resumo de uma análise anterior ao dar erro', () => {
      submit('gato gato');
      submit('');

      expect(tableRows()).toEqual([[EMPTY_TABLE_MESSAGE]]);
      expect(summary().textContent).toBe('');
    });

    it('esconde o erro quando um texto válido é analisado', () => {
      submit('');
      submit('gato');

      expect(errorMessage().hidden).toBe(true);
      expect(input().hasAttribute('aria-invalid')).toBe(false);
      expect(tableRows()).toEqual([['gato', '1']]);
    });
  });

  describe('palavras comuns', () => {
    it('começa com o filtro desligado e com rótulo', () => {
      expect(ignoreStopWords().checked).toBe(false);
      expect(ignoreStopWords().labels?.[0]?.textContent).toContain(
        'Ignorar palavras comuns',
      );
    });

    it('com o filtro ligado, remove palavras comuns da tabela e do gráfico', () => {
      ignoreStopWords().checked = true;
      submit('O gato viu o rato. O rato fugiu!');

      const expected = [
        { word: 'rato', count: 2 },
        { word: 'fugiu', count: 1 },
        { word: 'gato', count: 1 },
        { word: 'viu', count: 1 },
      ];
      expect(tableRows()).toEqual(
        expected.map(({ word, count }) => [word, String(count)]),
      );
      expect(summary().textContent).toBe(
        'Total de palavras: 5 · Palavras únicas: 4 (sem palavras comuns)',
      );
      expect(chartsUpdateMock).toHaveBeenLastCalledWith(expected);
    });

    it('mostra erro quando o texto só tem palavras comuns', () => {
      ignoreStopWords().checked = true;
      submit('o de the of');

      expect(errorMessage().textContent).toBe(ONLY_STOP_WORDS_MESSAGE);
      expect(tableRows()).toEqual([[EMPTY_TABLE_MESSAGE]]);
    });
  });

  describe('análise por URL', () => {
    const urlInput = (): HTMLInputElement =>
      byId('url-input', HTMLInputElement);
    const sourceNote = (): HTMLParagraphElement =>
      byId('source-note', HTMLParagraphElement);
    const translateButton = (): HTMLButtonElement =>
      byId('translate-button', HTMLButtonElement);

    function chooseUrl(): void {
      const radio = document.querySelector<HTMLInputElement>(
        'input[name="source"][value="url"]',
      );
      radio?.click();
    }

    function submitUrl(url: string): void {
      urlInput().value = url;
      translateButton().click();
    }

    function respondWith(
      body: unknown,
      status = 200,
    ): ReturnType<typeof vi.fn> {
      const fetchMock = vi.fn(
        async () =>
          new Response(JSON.stringify(body), {
            status,
            headers: { 'content-type': 'application/json' },
          }),
      );
      vi.stubGlobal('fetch', fetchMock);
      return fetchMock;
    }

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('começa no modo texto, com o campo de URL escondido', () => {
      expect(byId('text-panel', HTMLDivElement).hidden).toBe(false);
      expect(byId('url-panel', HTMLDivElement).hidden).toBe(true);
    });

    it('mostra o campo de URL ao escolher "Página da web"', () => {
      chooseUrl();
      expect(byId('text-panel', HTMLDivElement).hidden).toBe(true);
      expect(byId('url-panel', HTMLDivElement).hidden).toBe(false);
      expect(urlInput().labels?.[0]?.textContent).toBe('Endereço da página');
    });

    it('analisa o texto da página e mostra de onde ele veio', async () => {
      const fetchMock = respondWith({
        url: 'https://exemplo.com/artigo',
        title: 'Um artigo',
        text: 'gato rato gato',
        truncated: true,
      });
      chooseUrl();
      submitUrl('exemplo.com/artigo');

      await vi.waitFor(() => expect(tableRows()).toHaveLength(2));
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/extract-text?url=https%3A%2F%2Fexemplo.com%2Fartigo',
        expect.anything(),
      );
      expect(tableRows()).toEqual([
        ['gato', '2'],
        ['rato', '1'],
      ]);
      expect(sourceNote().textContent).toContain('"Um artigo"');
      expect(sourceNote().textContent).toContain('20.000 caracteres');
      expect(translateButton().disabled).toBe(false);
    });

    it('desativa o botão e avisa enquanto a página carrega', async () => {
      let finish: (response: Response) => void = () => {};
      vi.stubGlobal(
        'fetch',
        vi.fn(() => new Promise<Response>((resolve) => (finish = resolve))),
      );
      chooseUrl();
      submitUrl('https://exemplo.com');

      expect(translateButton().disabled).toBe(true);
      expect(byId('loading', HTMLParagraphElement).textContent).toBe(
        'Carregando a página…',
      );

      finish(
        new Response(
          JSON.stringify({
            url: 'https://exemplo.com/',
            title: '',
            text: 'oi',
            truncated: false,
          }),
        ),
      );
      await vi.waitFor(() => expect(translateButton().disabled).toBe(false));
      expect(byId('loading', HTMLParagraphElement).textContent).toBe('');
    });

    it('valida a URL antes de chamar o servidor', () => {
      const fetchMock = respondWith({});
      chooseUrl();
      submitUrl('http://localhost:3000');

      expect(fetchMock).not.toHaveBeenCalled();
      expect(errorMessage().textContent).toBe(LOCAL_ADDRESS_MESSAGE);
      expect(urlInput().getAttribute('aria-invalid')).toBe('true');
      expect(document.activeElement).toBe(urlInput());
    });

    it('mostra a mensagem de erro do servidor e limpa os resultados', async () => {
      respondWith({ error: 'A página respondeu com erro 404.' }, 502);
      submit('gato gato'); // resultado anterior, no modo texto
      chooseUrl();
      submitUrl('https://exemplo.com/sumiu');

      await vi.waitFor(() =>
        expect(errorMessage().textContent).toBe(
          'A página respondeu com erro 404.',
        ),
      );
      expect(tableRows()).toEqual([[EMPTY_TABLE_MESSAGE]]);
      expect(sourceNote().textContent).toBe('');
      expect(exportButton().disabled).toBe(true);
    });

    it('limpa o erro ao trocar de modo', () => {
      submit('');
      chooseUrl();
      expect(errorMessage().hidden).toBe(true);
    });
  });

  describe('exportar CSV', () => {
    it('começa com o botão desativado', () => {
      expect(exportButton().disabled).toBe(true);
      expect(exportButton().textContent?.trim()).toBe('Exportar CSV');
    });

    it('ativa o botão depois de uma análise e baixa o que está na tabela', () => {
      ignoreStopWords().checked = true;
      submit('o gato e o gato');

      expect(exportButton().disabled).toBe(false);
      exportButton().click();
      expect(downloadCsvMock).toHaveBeenCalledWith([
        { word: 'gato', count: 2 },
      ]);
    });

    it('desativa o botão quando a análise dá erro', () => {
      submit('gato');
      submit('');

      expect(exportButton().disabled).toBe(true);
    });
  });
});
