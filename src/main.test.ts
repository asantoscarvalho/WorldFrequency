// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import indexHtml from '../index.html?raw';
import {
  EMPTY_INPUT_MESSAGE,
  NO_WORDS_MESSAGE,
  ONLY_STOP_WORDS_MESSAGE,
} from './ui/form';
import { EMPTY_TABLE_MESSAGE } from './ui/table';

// O jsdom não desenha em <canvas> nem baixa arquivos; aqui só conferimos que a
// página chama o gráfico e a exportação com os dados certos (os dois módulos
// têm seus próprios testes).
const renderChartMock = vi.hoisted(() => vi.fn());
vi.mock('./ui/chart', () => ({ renderChart: renderChartMock }));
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

function tableRows(): (string | null)[][] {
  return Array.from(
    byId('frequency-table-body', HTMLTableSectionElement).rows,
    (row) => Array.from(row.cells, (cell) => cell.textContent),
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
    renderChartMock.mockClear();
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
      expect(headers).toEqual(['Palavra', 'Ocorrências']);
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

    it('envia as palavras contadas para o gráfico', () => {
      submit('gato rato gato');

      expect(renderChartMock).toHaveBeenCalledOnce();
      expect(renderChartMock).toHaveBeenCalledWith(
        byId('chart-figure', HTMLElement),
        byId('frequency-chart', HTMLCanvasElement),
        [
          { word: 'gato', count: 2 },
          { word: 'rato', count: 1 },
        ],
      );
    });

    it('envia lista vazia para o gráfico quando há erro', () => {
      submit('');
      expect(renderChartMock).toHaveBeenLastCalledWith(
        expect.any(HTMLElement),
        expect.any(HTMLCanvasElement),
        [],
      );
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
      expect(renderChartMock).toHaveBeenLastCalledWith(
        expect.any(HTMLElement),
        expect.any(HTMLCanvasElement),
        expected,
      );
    });

    it('mostra erro quando o texto só tem palavras comuns', () => {
      ignoreStopWords().checked = true;
      submit('o de the of');

      expect(errorMessage().textContent).toBe(ONLY_STOP_WORDS_MESSAGE);
      expect(tableRows()).toEqual([[EMPTY_TABLE_MESSAGE]]);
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
