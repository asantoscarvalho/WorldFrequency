import { describe, expect, it } from 'vitest';
import {
  ENGLISH_STOP_WORDS,
  PORTUGUESE_STOP_WORDS,
  isStopWord,
  removeStopWords,
} from './stopWords';
import { tokenize } from './tokenize';
import { countWords } from './wordFrequency';

describe('listas de palavras comuns', () => {
  it.each([
    ['português', PORTUGUESE_STOP_WORDS],
    ['inglês', ENGLISH_STOP_WORDS],
  ])('a lista em %s está no mesmo formato que tokenize produz', (_, list) => {
    // Cada palavra deve sair igual de tokenize: minúscula, NFC, uma só palavra.
    for (const word of list) {
      expect(tokenize(word)).toEqual([word]);
    }
  });

  it.each([
    ['português', PORTUGUESE_STOP_WORDS],
    ['inglês', ENGLISH_STOP_WORDS],
  ])('a lista em %s não tem palavras repetidas', (_, list) => {
    expect(new Set(list).size).toBe(list.length);
  });
});

describe('isStopWord', () => {
  it('reconhece palavras comuns em português e inglês', () => {
    expect(isStopWord('de')).toBe(true);
    expect(isStopWord('não')).toBe(true);
    expect(isStopWord('the')).toBe(true);
    expect(isStopWord("don't")).toBe(true);
  });

  it('não reconhece palavras de conteúdo', () => {
    expect(isStopWord('gato')).toBe(false);
    expect(isStopWord('house')).toBe(false);
  });

  it('diferencia acentos ("nao" sem til não está na lista)', () => {
    expect(isStopWord('nao')).toBe(false);
  });
});

describe('removeStopWords', () => {
  it('retorna lista vazia para lista vazia', () => {
    expect(removeStopWords([])).toEqual([]);
  });

  it('remove palavras comuns e mantém a ordem das demais', () => {
    expect(
      removeStopWords([
        { word: 'o', count: 5 },
        { word: 'gato', count: 3 },
        { word: 'the', count: 2 },
        { word: 'rato', count: 2 },
        { word: 'de', count: 1 },
      ]),
    ).toEqual([
      { word: 'gato', count: 3 },
      { word: 'rato', count: 2 },
    ]);
  });

  it('funciona sobre a saída de countWords com pontuação e maiúsculas', () => {
    expect(removeStopWords(countWords('O gato, O rato. The CAT!'))).toEqual([
      { word: 'cat', count: 1 },
      { word: 'gato', count: 1 },
      { word: 'rato', count: 1 },
    ]);
  });

  it('retorna lista vazia quando todas as palavras são comuns', () => {
    expect(removeStopWords(countWords('o a de the of'))).toEqual([]);
  });

  it('filtra um texto de 2048 caracteres', () => {
    const text = 'o gato e o rato '.repeat(128);
    expect(text).toHaveLength(2048);
    expect(removeStopWords(countWords(text))).toEqual([
      { word: 'gato', count: 128 },
      { word: 'rato', count: 128 },
    ]);
  });
});
