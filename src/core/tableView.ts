import type { WordCount } from '../types';
import { SORT_LOCALE } from './wordFrequency';

export type SortKey = 'word' | 'count';
export type SortDirection = 'asc' | 'desc';

export interface TableQuery {
  search: string;
  sortKey: SortKey;
  sortDirection: SortDirection;
  // Máximo de linhas; null mostra todas.
  limit: number | null;
}

export interface TableRow {
  word: string;
  count: number;
  // Parte do total de palavras, de 0 a 100.
  percent: number;
}

export interface TableView {
  rows: TableRow[];
  // Quantas palavras passaram pela busca (antes do limite de linhas).
  matched: number;
}

// Minúsculas e sem acentos: "Ação" e "acao" viram "acao".
export function normalizeForSearch(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

export function buildTableView(
  counts: WordCount[],
  query: TableQuery,
): TableView {
  const total = counts.reduce((sum, { count }) => sum + count, 0);
  const needle = normalizeForSearch(query.search);

  const matched = counts
    .filter(({ word }) => normalizeForSearch(word).includes(needle))
    .map(({ word, count }) => ({
      word,
      count,
      percent: total === 0 ? 0 : (count * 100) / total,
    }));

  const sign = query.sortDirection === 'asc' ? 1 : -1;
  const byWord = (a: TableRow, b: TableRow): number =>
    a.word.localeCompare(b.word, SORT_LOCALE);
  matched.sort(
    query.sortKey === 'word'
      ? (a, b) => sign * byWord(a, b)
      : // Empates de contagem ficam sempre em ordem alfabética.
        (a, b) => sign * (a.count - b.count) || byWord(a, b),
  );

  return {
    rows: query.limit === null ? matched : matched.slice(0, query.limit),
    matched: matched.length,
  };
}
