import { describe, expect, it } from 'vitest';
import { countWords } from './wordFrequency';

describe('countWords', () => {
  describe('texto vazio', () => {
    it('retorna lista vazia para string vazia', () => {
      expect(countWords('')).toEqual([]);
    });

    it('retorna lista vazia para texto só com espaços em branco', () => {
      expect(countWords('  \n\t ')).toEqual([]);
    });

    it('retorna lista vazia para texto só com pontuação e números', () => {
      expect(countWords('!!! 123 ... 4,5')).toEqual([]);
    });
  });

  describe('contagem e ordenação', () => {
    it('conta as ocorrências de cada palavra', () => {
      expect(countWords('gato cão gato')).toEqual([
        { word: 'gato', count: 2 },
        { word: 'cão', count: 1 },
      ]);
    });

    it('ordena em ordem decrescente de frequência', () => {
      expect(countWords('c b c a c b')).toEqual([
        { word: 'c', count: 3 },
        { word: 'b', count: 2 },
        { word: 'a', count: 1 },
      ]);
    });
  });

  describe('pontuação', () => {
    it('conta a palavra igual com ou sem pontuação ao redor', () => {
      expect(countWords('Olá, olá! "olá"... (olá)')).toEqual([
        { word: 'olá', count: 4 },
      ]);
    });
  });

  describe('maiúsculas/minúsculas', () => {
    it('não diferencia maiúsculas de minúsculas', () => {
      expect(countWords('The the THE')).toEqual([{ word: 'the', count: 3 }]);
    });
  });

  describe('acentos', () => {
    it('trata palavras com e sem acento como diferentes', () => {
      expect(countWords('café Café cafe')).toEqual([
        { word: 'café', count: 2 },
        { word: 'cafe', count: 1 },
      ]);
    });
  });

  describe('empates', () => {
    it('ordena empates em ordem alfabética', () => {
      expect(countWords('banana cereja abacate')).toEqual([
        { word: 'abacate', count: 1 },
        { word: 'banana', count: 1 },
        { word: 'cereja', count: 1 },
      ]);
    });

    it('ordena empates com acentos pela regra do idioma', () => {
      // Pelo código Unicode, "ébano" viria depois de "elefante".
      expect(countWords('elefante ébano abacate')).toEqual([
        { word: 'abacate', count: 1 },
        { word: 'ébano', count: 1 },
        { word: 'elefante', count: 1 },
      ]);
    });

    it('desempata alfabeticamente só dentro da mesma frequência', () => {
      expect(countWords('zebra zebra a b b')).toEqual([
        { word: 'b', count: 2 },
        { word: 'zebra', count: 2 },
        { word: 'a', count: 1 },
      ]);
    });
  });

  describe('limite de 2048 caracteres', () => {
    it('conta todas as palavras de um texto de 2048 caracteres', () => {
      const text = 'um dois três '.repeat(157) + 'quatro.';
      expect(text).toHaveLength(2048);
      expect(countWords(text)).toEqual([
        { word: 'dois', count: 157 },
        { word: 'três', count: 157 },
        { word: 'um', count: 157 },
        { word: 'quatro', count: 1 },
      ]);
    });
  });
});
