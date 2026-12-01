import type { WordCount } from '../types';

// Palavras muito comuns (artigos, preposições, pronomes, verbos auxiliares)
// que costumam dominar a contagem sem dizer muito sobre o texto.
// Todas em minúsculas e na forma Unicode NFC, como as que saem de tokenize.
// prettier-ignore
export const PORTUGUESE_STOP_WORDS: readonly string[] = [
  'a', 'à', 'ao', 'aos', 'aquela', 'aquelas', 'aquele', 'aqueles', 'aquilo',
  'as', 'às', 'até', 'com', 'como', 'da', 'das', 'de', 'dela', 'delas', 'dele',
  'deles', 'depois', 'do', 'dos', 'e', 'é', 'ela', 'elas', 'ele', 'eles', 'em',
  'entre', 'era', 'eram', 'essa', 'essas', 'esse', 'esses', 'esta', 'está',
  'estão', 'estas', 'este', 'estes', 'eu', 'foi', 'foram', 'há', 'isso', 'isto',
  'já', 'lhe', 'lhes', 'mais', 'mas', 'me', 'mesmo', 'meu', 'meus', 'minha',
  'minhas', 'muito', 'na', 'nas', 'não', 'nem', 'no', 'nos', 'nós', 'num',
  'numa', 'o', 'os', 'ou', 'para', 'pela', 'pelas', 'pelo', 'pelos', 'por',
  'pra', 'pro', 'qual', 'quando', 'que', 'quem', 'são', 'se', 'sem', 'ser',
  'seu', 'seus', 'só', 'sou', 'sua', 'suas', 'também', 'te', 'tem', 'têm',
  'ter', 'teu', 'teus', 'tua', 'tuas', 'um', 'uma', 'umas', 'uns', 'você',
  'vocês', 'vos',
];

// prettier-ignore
export const ENGLISH_STOP_WORDS: readonly string[] = [
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
  'any', 'are', "aren't", 'as', 'at', 'be', 'because', 'been', 'before',
  'being', 'below', 'between', 'both', 'but', 'by', 'can', "can't", 'could',
  'did', "didn't", 'do', 'does', "doesn't", 'doing', "don't", 'down', 'during',
  'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have', 'having', 'he',
  'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'i',
  "i'd", "i'll", "i'm", "i've", 'if', 'in', 'into', 'is', "isn't", 'it',
  "it's", 'its', 'itself', 'just', 'me', 'more', 'most', 'my', 'myself', 'no',
  'nor', 'not', 'now', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our',
  'ours', 'ourselves', 'out', 'over', 'own', 'same', 'she', 'should', 'so',
  'some', 'such', 'than', 'that', "that's", 'the', 'their', 'theirs', 'them',
  'themselves', 'then', 'there', "there's", 'these', 'they', "they're",
  'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very',
  'was', "wasn't", 'we', "we're", 'were', 'what', 'when', 'where', 'which',
  'while', 'who', 'whom', 'why', 'will', 'with', "won't", 'would', 'you',
  "you're", 'your', 'yours', 'yourself', 'yourselves',
];

const STOP_WORDS: ReadonlySet<string> = new Set([
  ...PORTUGUESE_STOP_WORDS,
  ...ENGLISH_STOP_WORDS,
]);

export function isStopWord(word: string): boolean {
  return STOP_WORDS.has(word);
}

export function removeStopWords(rows: WordCount[]): WordCount[] {
  return rows.filter(({ word }) => !isStopWord(word));
}
