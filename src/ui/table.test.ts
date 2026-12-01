// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { EMPTY_TABLE_MESSAGE, renderSummary, renderTable } from './table';

function readRows(body: HTMLTableSectionElement): string[][] {
  return Array.from(body.rows, (row) =>
    Array.from(row.cells, (cell) => cell.textContent ?? ''),
  );
}

describe('renderTable', () => {
  let body: HTMLTableSectionElement;

  beforeEach(() => {
    body = document.createElement('tbody');
  });

  it('cria uma linha por palavra, na ordem recebida', () => {
    renderTable(body, [
      { word: 'gato', count: 2 },
      { word: 'cão', count: 1 },
    ]);

    expect(readRows(body)).toEqual([
      ['gato', '2'],
      ['cão', '1'],
    ]);
  });

  it('substitui as linhas de uma análise anterior', () => {
    renderTable(body, [{ word: 'antigo', count: 5 }]);
    renderTable(body, [{ word: 'novo', count: 1 }]);

    expect(readRows(body)).toEqual([['novo', '1']]);
  });

  it('mostra uma linha de estado vazio quando não há palavras', () => {
    renderTable(body, [{ word: 'antigo', count: 5 }]);
    renderTable(body, []);

    expect(readRows(body)).toEqual([[EMPTY_TABLE_MESSAGE]]);
    expect(body.rows[0]?.cells[0]?.colSpan).toBe(2);
  });

  it('insere o conteúdo como texto, não como HTML', () => {
    renderTable(body, [{ word: '<img src=x>', count: 1 }]);

    expect(body.querySelector('img')).toBeNull();
    expect(readRows(body)).toEqual([['<img src=x>', '1']]);
  });
});

describe('renderSummary', () => {
  let summary: HTMLParagraphElement;

  beforeEach(() => {
    summary = document.createElement('p');
  });

  it('mostra o total de palavras e de palavras únicas', () => {
    renderSummary(summary, [
      { word: 'o', count: 3 },
      { word: 'rato', count: 2 },
      { word: 'gato', count: 1 },
    ]);

    expect(summary.textContent).toBe(
      'Total de palavras: 6 · Palavras únicas: 3',
    );
  });

  it('avisa quando as palavras comuns foram ignoradas', () => {
    renderSummary(summary, [{ word: 'gato', count: 2 }], true);

    expect(summary.textContent).toBe(
      'Total de palavras: 2 · Palavras únicas: 1 (sem palavras comuns)',
    );
  });

  it('fica vazio quando não há palavras', () => {
    renderSummary(summary, [{ word: 'antigo', count: 1 }]);
    renderSummary(summary, []);

    expect(summary.textContent).toBe('');
  });
});
