import { describe, expect, it } from 'vitest';
import {
  CREDENTIALS_MESSAGE,
  EMPTY_URL_MESSAGE,
  INVALID_URL_MESSAGE,
  LOCAL_ADDRESS_MESSAGE,
  MAX_URL_TEXT_LENGTH,
  UNSUPPORTED_PROTOCOL_MESSAGE,
  truncateText,
  validateUrl,
} from './url';

function errorOf(input: string): string | null {
  const result = validateUrl(input);
  return result.ok ? null : result.error;
}

function hrefOf(input: string): string | null {
  const result = validateUrl(input);
  return result.ok ? result.url.href : null;
}

describe('validateUrl', () => {
  describe('texto vazio', () => {
    it('recusa endereço vazio ou só com espaços', () => {
      expect(errorOf('')).toBe(EMPTY_URL_MESSAGE);
      expect(errorOf('   ')).toBe(EMPTY_URL_MESSAGE);
    });
  });

  describe('endereços aceitos', () => {
    it('aceita http e https', () => {
      expect(hrefOf('https://exemplo.com/artigo')).toBe(
        'https://exemplo.com/artigo',
      );
      expect(hrefOf('http://exemplo.com')).toBe('http://exemplo.com/');
    });

    it('acrescenta https:// quando o esquema falta', () => {
      expect(hrefOf('exemplo.com/artigo?id=1')).toBe(
        'https://exemplo.com/artigo?id=1',
      );
    });

    it('ignora espaços nas bordas e aceita maiúsculas no esquema', () => {
      expect(hrefOf('  HTTPS://Exemplo.com  ')).toBe('https://exemplo.com/');
    });

    it('aceita domínios com acentos (convertidos para punycode)', () => {
      expect(hrefOf('https://ação.com.br')).toBe('https://xn--ao-siap.com.br/');
    });
  });

  describe('endereços recusados', () => {
    it('recusa texto que não é endereço', () => {
      expect(errorOf('https://')).toBe(INVALID_URL_MESSAGE);
      expect(errorOf('isto não é uma url')).toBe(INVALID_URL_MESSAGE);
    });

    it('recusa esquemas diferentes de http e https', () => {
      expect(errorOf('ftp://exemplo.com')).toBe(UNSUPPORTED_PROTOCOL_MESSAGE);
      expect(errorOf('file:///etc/passwd')).toBe(UNSUPPORTED_PROTOCOL_MESSAGE);
    });

    it('recusa endereços com usuário ou senha', () => {
      expect(errorOf('https://user:senha@exemplo.com')).toBe(
        CREDENTIALS_MESSAGE,
      );
    });

    it('recusa localhost e nomes de rede local', () => {
      for (const input of [
        'http://localhost:3000',
        'http://LOCALHOST',
        'http://localhost.',
        'http://app.localhost',
        'http://impressora.local',
        'http://servico.internal',
        'http://intranet',
      ]) {
        expect(errorOf(input), input).toBe(LOCAL_ADDRESS_MESSAGE);
      }
    });

    it('deixa IPs para a checagem do servidor', () => {
      // O servidor consulta o DNS e barra IPs privados; aqui só o formato.
      expect(hrefOf('http://127.0.0.1')).toBe('http://127.0.0.1/');
      expect(hrefOf('http://[::1]')).toBe('http://[::1]/');
    });
  });
});

describe('truncateText', () => {
  it('não mexe em texto dentro do limite', () => {
    expect(truncateText('um dois', 7)).toEqual({
      text: 'um dois',
      truncated: false,
    });
  });

  it('não parte palavras ao cortar', () => {
    expect(truncateText('um dois três', 9)).toEqual({
      text: 'um dois',
      truncated: true,
    });
  });

  it('corta exatamente no limite quando ele cai entre palavras', () => {
    expect(truncateText('um dois três', 7)).toEqual({
      text: 'um dois',
      truncated: true,
    });
  });

  it('corta no limite quando não há espaço antes dele', () => {
    expect(truncateText('abcdefghij', 4)).toEqual({
      text: 'abcd',
      truncated: true,
    });
  });

  it('mantém um texto de 2048 caracteres inteiro no limite de URL', () => {
    const text = 'ab '.repeat(682) + 'ab';
    expect(text).toHaveLength(2048);
    expect(truncateText(text, MAX_URL_TEXT_LENGTH).truncated).toBe(false);
  });

  it('corta texto acima de 20.000 caracteres sem partir palavras', () => {
    const text = 'palavra '.repeat(3000); // 24.000 caracteres
    const result = truncateText(text, MAX_URL_TEXT_LENGTH);

    expect(result.truncated).toBe(true);
    expect(result.text.length).toBeLessThanOrEqual(MAX_URL_TEXT_LENGTH);
    expect(result.text.endsWith('palavra')).toBe(true);
  });
});
