// Lógica pura usada pelo navegador (validação antes de chamar o servidor) e
// pela função em api/ (validação definitiva e corte do texto).

// Limite do texto extraído de uma página (o da caixa de texto é 2048).
export const MAX_URL_TEXT_LENGTH = 20_000;

export const EMPTY_URL_MESSAGE =
  'Digite o endereço (URL) da página que você quer analisar.';
export const INVALID_URL_MESSAGE =
  'Endereço inválido. Exemplo de endereço válido: https://exemplo.com/artigo';
export const UNSUPPORTED_PROTOCOL_MESSAGE =
  'Só são aceitos endereços que começam com http:// ou https://.';
export const CREDENTIALS_MESSAGE =
  'Endereços com usuário ou senha não são aceitos.';
export const LOCAL_ADDRESS_MESSAGE =
  'Endereços locais ou de rede interna não são aceitos.';

export type UrlValidation =
  { ok: true; url: URL } | { ok: false; error: string };

// Nomes que só existem dentro de uma rede local.
const LOCAL_HOSTNAME_SUFFIXES = ['.localhost', '.local', '.internal'];
const HAS_SCHEME = /^[a-z][a-z\d+.-]*:\/\//i;

export function validateUrl(input: string): UrlValidation {
  const trimmed = input.trim();
  if (trimmed === '') {
    return { ok: false, error: EMPTY_URL_MESSAGE };
  }

  // "exemplo.com/artigo" vira "https://exemplo.com/artigo".
  const withScheme = HAS_SCHEME.test(trimmed) ? trimmed : `https://${trimmed}`;

  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return { ok: false, error: INVALID_URL_MESSAGE };
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { ok: false, error: UNSUPPORTED_PROTOCOL_MESSAGE };
  }
  if (url.username !== '' || url.password !== '') {
    return { ok: false, error: CREDENTIALS_MESSAGE };
  }
  if (isLocalHostname(url.hostname)) {
    return { ok: false, error: LOCAL_ADDRESS_MESSAGE };
  }

  return { ok: true, url };
}

// Checagem só pelo nome. IPs privados (10.x, 192.168.x, 127.x…) e nomes que
// apontam para eles são barrados no servidor, que consulta o DNS.
function isLocalHostname(hostname: string): boolean {
  const name = hostname.replace(/\.$/, '');
  if (name.startsWith('[')) {
    return false; // IPv6 literal: decidido no servidor.
  }
  return (
    name === 'localhost' ||
    !name.includes('.') ||
    LOCAL_HOSTNAME_SUFFIXES.some((suffix) => name.endsWith(suffix))
  );
}

export function truncateText(
  text: string,
  maxLength: number,
): { text: string; truncated: boolean } {
  if (text.length <= maxLength) {
    return { text, truncated: false };
  }

  const cut = text.slice(0, maxLength);
  // Se o corte cai no meio de uma palavra, volta até o espaço anterior.
  const cutsWord = /\S/.test(text.charAt(maxLength));
  const lastSpace = cut.search(/\s\S*$/);
  const end = cutsWord && lastSpace > 0 ? lastSpace : maxLength;

  return { text: cut.slice(0, end).trimEnd(), truncated: true };
}
