// @vitest-environment jsdom
import { beforeAll, describe, expect, it } from 'vitest';
import indexHtml from '../index.html?raw';

function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) {
    throw new Error(`#${id} não encontrado`);
  }
  return element;
}

describe('página (index.html + main.ts)', () => {
  beforeAll(async () => {
    // HTML fixo do próprio projeto, não conteúdo do usuário.
    document.documentElement.innerHTML = new DOMParser().parseFromString(
      indexHtml,
      'text/html',
    ).documentElement.innerHTML;
    await import('./main');
  });

  it('mostra a caixa de texto com limite de 2048 caracteres', () => {
    const input = byId('text-input', HTMLTextAreaElement);
    expect(input.maxLength).toBe(2048);
    expect(input.labels?.[0]?.textContent).toBe('Texto para analisar');
  });

  it('mostra o botão "Translate"', () => {
    const button = byId('text-form', HTMLFormElement).querySelector('button');
    expect(button?.textContent).toBe('Translate');
    expect(button?.type).toBe('submit');
  });

  it('mostra a tabela com cabeçalho antes de qualquer análise', () => {
    const table = byId('frequency-table', HTMLTableElement);
    const headers = Array.from(table.tHead?.rows[0]?.cells ?? [], (cell) =>
      cell.textContent?.trim(),
    );
    expect(headers).toEqual(['Palavra', 'Ocorrências']);
    expect(
      byId('frequency-table-body', HTMLTableSectionElement).rows,
    ).toHaveLength(0);
  });

  it('preenche a tabela em ordem decrescente ao clicar em "Translate"', () => {
    const input = byId('text-input', HTMLTextAreaElement);
    const button = byId('text-form', HTMLFormElement).querySelector('button');

    input.value = 'O gato viu o rato. O rato fugiu!';
    button?.click();

    const rows = Array.from(
      byId('frequency-table-body', HTMLTableSectionElement).rows,
      (row) => Array.from(row.cells, (cell) => cell.textContent),
    );
    expect(rows).toEqual([
      ['o', '3'],
      ['rato', '2'],
      ['fugiu', '1'],
      ['gato', '1'],
      ['viu', '1'],
    ]);
  });
});
