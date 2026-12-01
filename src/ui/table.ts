import {
  buildTableView,
  type SortDirection,
  type SortKey,
  type TableRow,
} from '../core/tableView';
import type { WordCount } from '../types';

export const EMPTY_TABLE_MESSAGE =
  'Nenhuma palavra para mostrar. Digite um texto ou um endereço e clique em "Translate".';

// Quantas linhas aparecem antes do botão "Mostrar todas".
export const TABLE_PAGE_SIZE = 50;

// Direção usada ao clicar pela primeira vez em cada coluna.
const FIRST_DIRECTION: Record<SortKey, SortDirection> = {
  word: 'asc',
  count: 'desc',
};

export function formatPercent(value: number): string {
  return `${value.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

export function renderTable(
  body: HTMLTableSectionElement,
  rows: TableRow[],
  emptyMessage: string = EMPTY_TABLE_MESSAGE,
): void {
  if (rows.length === 0) {
    body.replaceChildren(createEmptyRow(emptyMessage));
    return;
  }

  const tableRows = rows.map(({ word, count, percent }) => {
    const row = document.createElement('tr');
    for (const text of [word, String(count), formatPercent(percent)]) {
      const cell = document.createElement('td');
      cell.textContent = text;
      row.append(cell);
    }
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

export interface TableElements {
  body: HTMLTableSectionElement;
  // Botões dentro dos cabeçalhos, com data-sort-key="word" ou "count".
  sortButtons: HTMLButtonElement[];
  search: HTMLInputElement;
  status: HTMLElement;
  showAll: HTMLButtonElement;
}

export interface Table {
  update(rows: WordCount[]): void;
}

// Tabela com busca, ordenação pelos cabeçalhos e "Mostrar todas".
export function setupTable(elements: TableElements): Table {
  const { body, sortButtons, search, status, showAll } = elements;
  let rows: WordCount[] = [];
  let sortKey: SortKey = 'count';
  let sortDirection: SortDirection = 'desc';
  let expanded = false;

  const render = (): void => {
    const view = buildTableView(rows, {
      search: search.value,
      sortKey,
      sortDirection,
      limit: expanded ? null : TABLE_PAGE_SIZE,
    });

    const query = search.value.trim();
    renderTable(
      body,
      view.rows,
      rows.length === 0
        ? EMPTY_TABLE_MESSAGE
        : `Nenhuma palavra encontrada para "${query}".`,
    );

    for (const button of sortButtons) {
      const header = button.closest('th');
      if (button.dataset.sortKey === sortKey) {
        header?.setAttribute(
          'aria-sort',
          sortDirection === 'asc' ? 'ascending' : 'descending',
        );
      } else {
        header?.removeAttribute('aria-sort');
      }
    }

    search.disabled = rows.length === 0;
    status.textContent =
      rows.length === 0
        ? ''
        : statusText(view.rows.length, view.matched, query);
    showAll.hidden = view.matched <= TABLE_PAGE_SIZE;
    showAll.textContent = expanded
      ? `Mostrar só as ${TABLE_PAGE_SIZE} primeiras`
      : `Mostrar todas (${view.matched.toLocaleString('pt-BR')})`;
  };

  for (const button of sortButtons) {
    button.addEventListener('click', () => {
      const key: SortKey = button.dataset.sortKey === 'word' ? 'word' : 'count';
      if (key === sortKey) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
      } else {
        sortKey = key;
        sortDirection = FIRST_DIRECTION[key];
      }
      render();
    });
  }
  search.addEventListener('input', render);
  showAll.addEventListener('click', () => {
    expanded = !expanded;
    render();
  });

  render();
  return {
    // Nova análise: limpa a busca e volta às primeiras linhas.
    update(next) {
      rows = next;
      search.value = '';
      expanded = false;
      render();
    },
  };
}

function statusText(shown: number, matched: number, query: string): string {
  const found =
    query === ''
      ? ''
      : ` ${matched === 1 ? 'encontrada' : 'encontradas'} para "${query}"`;
  const total = matched.toLocaleString('pt-BR');
  return shown === matched
    ? `${total} ${matched === 1 ? 'palavra' : 'palavras'}${found}.`
    : `Mostrando ${shown} de ${total} palavras${found}.`;
}

function createEmptyRow(message: string): HTMLTableRowElement {
  const row = document.createElement('tr');
  row.className = 'empty-row';

  const cell = document.createElement('td');
  cell.colSpan = 3;
  cell.textContent = message;

  row.append(cell);
  return row;
}
