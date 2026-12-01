import type { WordCount } from '../types';

export function renderTable(
  body: HTMLTableSectionElement,
  rows: WordCount[],
): void {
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
