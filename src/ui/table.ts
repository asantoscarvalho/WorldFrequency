import type { WordCount } from '../types';

export const EMPTY_TABLE_MESSAGE =
  'Nenhuma palavra para mostrar. Digite um texto ou um endereço e clique em "Translate".';

export function renderTable(
  body: HTMLTableSectionElement,
  rows: WordCount[],
): void {
  if (rows.length === 0) {
    body.replaceChildren(createEmptyRow());
    return;
  }

  const tableRows = rows.map(({ word, count }) => {
    const row = document.createElement('tr');

    const wordCell = document.createElement('td');
    wordCell.textContent = word;

    const countCell = document.createElement('td');
    countCell.textContent = String(count);

    row.append(wordCell, countCell);
    return row;
  });

  body.replaceChildren(...tableRows);
}

export function renderSummary(
  summary: HTMLElement,
  rows: WordCount[],
  stopWordsIgnored = false,
): void {
  if (rows.length === 0) {
    summary.textContent = '';
    return;
  }

  const total = rows.reduce((sum, { count }) => sum + count, 0);
  const note = stopWordsIgnored ? ' (sem palavras comuns)' : '';
  summary.textContent = `Total de palavras: ${total} · Palavras únicas: ${rows.length}${note}`;
}

function createEmptyRow(): HTMLTableRowElement {
  const row = document.createElement('tr');
  row.className = 'empty-row';

  const cell = document.createElement('td');
  cell.colSpan = 2;
  cell.textContent = EMPTY_TABLE_MESSAGE;

  row.append(cell);
  return row;
}
