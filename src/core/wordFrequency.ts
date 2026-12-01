import type { WordCount } from '../types';
import { tokenize } from './tokenize';

// Locale fixo para que a ordem dos empates não dependa do navegador.
export const SORT_LOCALE = 'pt-BR';

export function countWords(text: string): WordCount[] {
  const counts = new Map<string, number>();

  for (const word of tokenize(text)) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }

  return Array.from(counts, ([word, count]) => ({ word, count })).sort(
    (a, b) => b.count - a.count || a.word.localeCompare(b.word, SORT_LOCALE),
  );
}
