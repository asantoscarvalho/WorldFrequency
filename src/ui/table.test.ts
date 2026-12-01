// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import type { WordCount } from '../types';
import {
  EMPTY_TABLE_MESSAGE,
  TABLE_PAGE_SIZE,
  formatPercent,
  renderSummary,
  renderTable,
  setupTable,
  type Table,
} from './table';

function readRows(body: HTMLTableSectionElement): string[][] {
  return Array.from(body.rows, (row) =>
    Array.from(row.cells, (cell) => cell.textContent ?? ''),
  );
}

describe('formatPercent', () => {
  it('usa vírgula decimal e uma casa', () => {
    expect(formatPercent(37.5)).toBe('37,5%');
    expect(formatPercent(100)).toBe('100,0%');
    expect(formatPercent(100 / 3)).toBe('33,3%');
  });
});

describe('renderTable', () => {
  let body: HTMLTableSectionElement;

  beforeEach(() => {
    body = document.createElement('tbody');
  });

  it('cria uma linha por palavra com contagem e porcentagem', () => {
    renderTable(body, [
      { word: 'gato', count: 2, percent: 66.7 },
      { word: 'cão', count: 1, percent: 33.3 },
    ]);

    expect(readRows(body)).toEqual([
      ['gato', '2', '66,7%'],
      ['cão', '1', '33,3%'],
    ]);
  });

  it('mostra a mensagem de estado vazio ocupando as três colunas', () => {
    renderTable(body, []);

    expect(readRows(body)).toEqual([[EMPTY_TABLE_MESSAGE]]);
    expect(body.rows[0]?.cells[0]?.colSpan).toBe(3);
  });

  it('aceita outra mensagem para o estado vazio', () => {
    renderTable(body, [], 'Nada encontrado.');
    expect(readRows(body)).toEqual([['Nada encontrado.']]);
  });

  it('insere o conteúdo como texto, não como HTML', () => {
    renderTable(body, [{ word: '<img src=x>', count: 1, percent: 100 }]);

    expect(body.querySelector('img')).toBeNull();
    expect(readRows(body)[0]?.[0]).toBe('<img src=x>');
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

describe('setupTable', () => {
  let table: Table;
  let body: HTMLTableSectionElement;
  let search: HTMLInputElement;
  let status: HTMLParagraphElement;
  let showAll: HTMLButtonElement;

  const header = (key: string): HTMLTableCellElement => {
    const cell = document
      .querySelector(`button[data-sort-key="${key}"]`)
      ?.closest('th');
    if (!cell) {
      throw new Error(`cabeçalho ${key} não encontrado`);
    }
    return cell;
  };
  const sortBy = (key: string): void => {
    header(key).querySelector('button')?.click();
  };
  const words = (): string[] => readRows(body).map((row) => row[0] ?? '');
  const typeSearch = (text: string): void => {
    search.value = text;
    search.dispatchEvent(new Event('input'));
  };

  const COUNTS: WordCount[] = [
    { word: 'gato', count: 4 },
    { word: 'ação', count: 2 },
    { word: 'rato', count: 2 },
    { word: 'zebra', count: 1 },
  ];

  beforeEach(() => {
    // Estrutura fixa do teste, não conteúdo do usuário.
    document.body.innerHTML = `
      <input id="search" type="search" />
      <table><thead><tr>
        <th><button data-sort-key="word">Palavra</button></th>
        <th aria-sort="descending"><button data-sort-key="count">Ocorrências</button></th>
        <th>%</th>
      </tr></thead><tbody id="body"></tbody></table>
      <p id="status"></p>
      <button id="show-all"></button>`;
    body = document.getElementById('body') as HTMLTableSectionElement;
    search = document.getElementById('search') as HTMLInputElement;
    status = document.getElementById('status') as HTMLParagraphElement;
    showAll = document.getElementById('show-all') as HTMLButtonElement;
    table = setupTable({
      body,
      sortButtons: Array.from(
        document.querySelectorAll<HTMLButtonElement>('button[data-sort-key]'),
      ),
      search,
      status,
      showAll,
    });
  });

  describe('estado inicial', () => {
    it('mostra o estado vazio e desativa a busca', () => {
      expect(readRows(body)).toEqual([[EMPTY_TABLE_MESSAGE]]);
      expect(search.disabled).toBe(true);
      expect(status.textContent).toBe('');
      expect(showAll.hidden).toBe(true);
    });
  });

  describe('com palavras', () => {
    beforeEach(() => {
      table.update(COUNTS);
    });

    it('mostra as palavras por frequência, com porcentagem', () => {
      expect(readRows(body)).toEqual([
        ['gato', '4', '44,4%'],
        ['ação', '2', '22,2%'],
        ['rato', '2', '22,2%'],
        ['zebra', '1', '11,1%'],
      ]);
      expect(search.disabled).toBe(false);
      expect(status.textContent).toBe('4 palavras.');
    });

    it('ordena por palavra ao clicar no cabeçalho e inverte no segundo clique', () => {
      sortBy('word');
      expect(words()).toEqual(['ação', 'gato', 'rato', 'zebra']);
      expect(header('word').getAttribute('aria-sort')).toBe('ascending');
      expect(header('count').hasAttribute('aria-sort')).toBe(false);

      sortBy('word');
      expect(words()).toEqual(['zebra', 'rato', 'gato', 'ação']);
      expect(header('word').getAttribute('aria-sort')).toBe('descending');
    });

    it('ordena por ocorrências crescente no segundo clique', () => {
      sortBy('count');
      expect(words()).toEqual(['zebra', 'ação', 'rato', 'gato']);
      expect(header('count').getAttribute('aria-sort')).toBe('ascending');
    });

    it('filtra pela busca, ignorando acentos', () => {
      typeSearch('acao');
      expect(words()).toEqual(['ação']);
      expect(status.textContent).toBe('1 palavra encontrada para "acao".');
    });

    it('avisa quando a busca não encontra nada', () => {
      typeSearch('xyz');
      expect(readRows(body)).toEqual([
        ['Nenhuma palavra encontrada para "xyz".'],
      ]);
      expect(status.textContent).toBe('0 palavras encontradas para "xyz".');
    });

    it('uma nova análise limpa a busca e mantém a ordenação', () => {
      sortBy('word');
      typeSearch('gato');
      table.update([
        { word: 'b', count: 1 },
        { word: 'a', count: 1 },
      ]);

      expect(search.value).toBe('');
      expect(words()).toEqual(['a', 'b']);
    });

    it('volta ao estado vazio quando a análise não tem palavras', () => {
      table.update([]);
      expect(readRows(body)).toEqual([[EMPTY_TABLE_MESSAGE]]);
      expect(search.disabled).toBe(true);
    });
  });

  describe('muitas palavras', () => {
    const many: WordCount[] = Array.from({ length: 120 }, (_, index) => ({
      word: `p${String(index).padStart(3, '0')}`,
      count: 200 - index,
    }));

    beforeEach(() => {
      table.update(many);
    });

    it(`mostra só as ${TABLE_PAGE_SIZE} primeiras e oferece mostrar todas`, () => {
      expect(body.rows).toHaveLength(TABLE_PAGE_SIZE);
      expect(status.textContent).toBe('Mostrando 50 de 120 palavras.');
      expect(showAll.hidden).toBe(false);
      expect(showAll.textContent).toBe('Mostrar todas (120)');
    });

    it('mostra todas e depois volta às primeiras', () => {
      showAll.click();
      expect(body.rows).toHaveLength(120);
      expect(status.textContent).toBe('120 palavras.');
      expect(showAll.textContent).toBe('Mostrar só as 50 primeiras');

      showAll.click();
      expect(body.rows).toHaveLength(TABLE_PAGE_SIZE);
    });

    it('esconde o botão quando a busca deixa poucas palavras', () => {
      typeSearch('p00');
      expect(body.rows).toHaveLength(10);
      expect(showAll.hidden).toBe(true);
    });

    it('uma nova análise volta a mostrar só as primeiras', () => {
      showAll.click();
      table.update(many);
      expect(body.rows).toHaveLength(TABLE_PAGE_SIZE);
    });
  });
});
