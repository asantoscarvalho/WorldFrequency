import { describe, expect, it } from 'vitest';
import { tokenize } from './tokenize';

describe('tokenize', () => {
  describe('texto vazio', () => {
    it('retorna lista vazia para string vazia', () => {
      expect(tokenize('')).toEqual([]);
    });

    it('retorna lista vazia para texto só com espaços em branco', () => {
      expect(tokenize('   \n\t  ')).toEqual([]);
    });
  });

  describe('separação', () => {
    it('separa por espaços, quebras de linha e tabulações', () => {
      expect(tokenize('um dois\ntrês\tquatro')).toEqual([
        'um',
        'dois',
        'três',
        'quatro',
      ]);
    });
  });

  describe('pontuação', () => {
    it('remove a pontuação das bordas', () => {
      expect(tokenize('Olá, mundo! (teste) "aspas"... fim?')).toEqual([
        'olá',
        'mundo',
        'teste',
        'aspas',
        'fim',
      ]);
    });

    it('mantém apóstrofos e hífens internos', () => {
      expect(tokenize("don't bem-vindo rock'n'roll")).toEqual([
        "don't",
        'bem-vindo',
        "rock'n'roll",
      ]);
    });

    it('remove apóstrofos e hífens das bordas', () => {
      expect(tokenize("'citação' -traço- palavra-")).toEqual([
        'citação',
        'traço',
        'palavra',
      ]);
    });

    it('separa palavras ligadas por hífen duplo', () => {
      expect(tokenize('antes--depois')).toEqual(['antes', 'depois']);
    });

    it('normaliza apóstrofo tipográfico e hífen Unicode', () => {
      // U+2019 = apóstrofo tipográfico, U+2010 = hífen Unicode.
      expect(tokenize('don\u{2019}t bem\u{2010}vindo')).toEqual([
        "don't",
        'bem-vindo',
      ]);
    });

    it('retorna lista vazia para texto só com pontuação e números', () => {
      expect(tokenize('123 4,5 ... !!! -- 2024')).toEqual([]);
    });

    it('ignora emojis', () => {
      expect(tokenize('oi \u{1F44B} tchau')).toEqual(['oi', 'tchau']);
    });
  });

  describe('maiúsculas/minúsculas', () => {
    it('converte tudo para minúsculas', () => {
      expect(tokenize('The THE the ÁGUA Água')).toEqual([
        'the',
        'the',
        'the',
        'água',
        'água',
      ]);
    });
  });

  describe('acentos e Unicode', () => {
    it('trata letras acentuadas como parte da palavra', () => {
      expect(tokenize('ação café pão naïve')).toEqual([
        'ação',
        'café',
        'pão',
        'naïve',
      ]);
    });

    it('unifica formas compostas e decompostas do mesmo acento', () => {
      const composed = 'caf\u{e9}';
      const decomposed = 'cafe\u{301}';
      expect(tokenize(`${composed} ${decomposed}`)).toEqual(['café', 'café']);
    });

    it('aceita outros alfabetos', () => {
      expect(tokenize('Привет мир')).toEqual(['привет', 'мир']);
    });
  });

  describe('limite de 2048 caracteres', () => {
    it('tokeniza um texto de exatamente 2048 caracteres', () => {
      const text = 'ab '.repeat(682) + 'ab';
      expect(text).toHaveLength(2048);
      expect(tokenize(text)).toHaveLength(683);
    });
  });
});
