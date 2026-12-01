import { describe, expect, it } from 'vitest';
import type { WordCount } from '../types';
import {
  buildTableView,
  normalizeForSearch,
  type TableQuery,
} from './tableView';
import { countWords } from './wordFrequency';

const DEFAULT_QUERY: TableQuery = {
  search: '',
  sortKey: 'count',
  sortDirection: 'desc',
  limit: null,
};

function view(counts: WordCount[], query: Partial<TableQuery> = {}): string[] {
  return buildTableView(counts, { ...DEFAULT_QUERY, ...query }).rows.map(
    ({ word }) => word,
  );
}

const COUNTS: WordCount[] = [
  { word: 'gato', count: 4 },
  { word: 'ação', count: 2 },
  { word: 'rato', count: 2 },
  { word: 'ébano', count: 1 },
  { word: 'zebra', count: 1 },
];

describe('normalizeForSearch', () => {
  it('remove acentos, espaços nas bordas e maiúsculas', () => {
    expect(normalizeForSearch('  Ação Ébano ')).toBe('acao ebano');
  });

  it('mantém texto vazio vazio', () => {
    expect(normalizeForSearch('')).toBe('');
  });
});

describe('buildTableView', () => {
  describe('texto vazio', () => {
    it('devolve tabela vazia para lista vazia', () => {
      expect(buildTableView([], DEFAULT_QUERY)).toEqual({
        rows: [],
        matched: 0,
      });
    });

    it('busca vazia ou só com espaços mostra tudo', () => {
      expect(view(COUNTS, { search: '   ' })).toHaveLength(5);
    });
  });

  describe('porcentagem', () => {
    it('calcula a parte de cada palavra no total', () => {
      const { rows } = buildTableView(COUNTS, DEFAULT_QUERY);
      expect(rows.map(({ percent }) => percent)).toEqual([40, 20, 20, 10, 10]);
    });

    it('calcula a porcentagem sobre o total, mesmo com busca', () => {
      const { rows } = buildTableView(COUNTS, {
        ...DEFAULT_QUERY,
        search: 'zebra',
      });
      expect(rows).toEqual([{ word: 'zebra', count: 1, percent: 10 }]);
    });
  });

  describe('ordenação e empates', () => {
    it('por padrão ordena por ocorrências, decrescente, empates em ordem alfabética', () => {
      expect(view(COUNTS)).toEqual(['gato', 'ação', 'rato', 'ébano', 'zebra']);
    });

    it('ordena por ocorrências crescente, empates ainda em ordem alfabética', () => {
      expect(view(COUNTS, { sortDirection: 'asc' })).toEqual([
        'ébano',
        'zebra',
        'ação',
        'rato',
        'gato',
      ]);
    });

    it('ordena por palavra seguindo o português (acentos no lugar certo)', () => {
      expect(view(COUNTS, { sortKey: 'word', sortDirection: 'asc' })).toEqual([
        'ação',
        'ébano',
        'gato',
        'rato',
        'zebra',
      ]);
    });

    it('ordena por palavra decrescente', () => {
      expect(view(COUNTS, { sortKey: 'word', sortDirection: 'desc' })).toEqual([
        'zebra',
        'rato',
        'gato',
        'ébano',
        'ação',
      ]);
    });
  });

  describe('busca', () => {
    it('encontra partes de palavras', () => {
      expect(view(COUNTS, { search: 'ato' })).toEqual(['gato', 'rato']);
    });

    it('ignora maiúsculas e acentos', () => {
      expect(view(COUNTS, { search: 'ACAO' })).toEqual(['ação']);
      expect(view(COUNTS, { search: 'ebano' })).toEqual(['ébano']);
      expect(view(COUNTS, { search: 'Ébano' })).toEqual(['ébano']);
    });

    it('encontra palavras com apóstrofo e hífen (pontuação interna)', () => {
      const counts = countWords("don't bem-vindo");
      expect(view(counts, { search: "n't" })).toEqual(["don't"]);
      expect(view(counts, { search: 'm-v' })).toEqual(['bem-vindo']);
    });

    it('informa quantas palavras a busca encontrou', () => {
      const result = buildTableView(COUNTS, { ...DEFAULT_QUERY, search: 'x' });
      expect(result).toEqual({ rows: [], matched: 0 });
    });
  });

  describe('limite de linhas', () => {
    it('mostra só as primeiras linhas e informa o total encontrado', () => {
      const result = buildTableView(COUNTS, { ...DEFAULT_QUERY, limit: 2 });
      expect(result.rows.map(({ word }) => word)).toEqual(['gato', 'ação']);
      expect(result.matched).toBe(5);
    });

    it('aplica o limite depois da ordenação e da busca', () => {
      expect(
        view(COUNTS, {
          search: 'a',
          sortKey: 'word',
          sortDirection: 'asc',
          limit: 2,
        }),
      ).toEqual(['ação', 'ébano']);
    });

    it('lida com um texto de 2048 caracteres', () => {
      const text = 'um dois três '.repeat(157) + 'quatro.';
      expect(text).toHaveLength(2048);
      const result = buildTableView(countWords(text), {
        ...DEFAULT_QUERY,
        limit: 2,
      });
      expect(result.matched).toBe(4);
      expect(result.rows.map(({ word }) => word)).toEqual(['dois', 'três']);
    });
  });
});
