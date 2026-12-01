import { lookup as dnsLookup, type LookupAddress } from 'node:dns';
import { request as httpRequest, type IncomingMessage } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP, type LookupFunction } from 'node:net';
import type { Readable } from 'node:stream';
import { createBrotliDecompress, createGunzip, createInflate } from 'node:zlib';
import { LOCAL_ADDRESS_MESSAGE, validateUrl } from '../../src/core/url.js';
import { isBlockedAddress } from './addressPolicy.js';

export const FETCH_TIMEOUT_MS = 8_000;
export const MAX_HTML_BYTES = 2 * 1024 * 1024;
export const MAX_REDIRECTS = 3;

const USER_AGENT = 'Mozilla/5.0 (compatible; WordFrequencyApp/1.0)';

export type FetchErrorCode =
  | 'BLOCKED_ADDRESS'
  | 'INVALID_REDIRECT'
  | 'TOO_MANY_REDIRECTS'
  | 'DNS'
  | 'TIMEOUT'
  | 'TOO_LARGE'
  | 'NOT_HTML'
  | 'HTTP_STATUS'
  | 'NETWORK';

// A mensagem já está pronta para mostrar ao usuário.
export class FetchError extends Error {
  readonly code: FetchErrorCode;

  constructor(code: FetchErrorCode, message: string) {
    super(message);
    this.name = 'FetchError';
    this.code = code;
  }
}

export interface FetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  // Trocável nos testes, que usam um servidor em 127.0.0.1.
  isBlocked?: (address: string) => boolean;
}

export interface FetchedHtml {
  url: URL;
  html: string;
}

type SingleResponse =
  { kind: 'redirect'; location: string } | { kind: 'html'; html: string };

export async function fetchHtml(
  url: URL,
  options: FetchOptions = {},
): Promise<FetchedHtml> {
  const {
    timeoutMs = FETCH_TIMEOUT_MS,
    maxBytes = MAX_HTML_BYTES,
    maxRedirects = MAX_REDIRECTS,
    isBlocked = isBlockedAddress,
  } = options;
  // O prazo vale para a busca inteira, redirecionamentos incluídos.
  const deadline = Date.now() + timeoutMs;
  let current = url;

  for (let redirects = 0; ; redirects++) {
    const response = await requestOnce(current, {
      timeoutMs: Math.max(deadline - Date.now(), 1),
      maxBytes,
      isBlocked,
    });

    if (response.kind === 'html') {
      return { url: current, html: response.html };
    }
    if (redirects >= maxRedirects) {
      throw new FetchError(
        'TOO_MANY_REDIRECTS',
        'A página redireciona para outros endereços vezes demais.',
      );
    }

    // Cada destino de redirecionamento passa pela mesma validação.
    const validation = validateUrl(new URL(response.location, current).href);
    if (!validation.ok) {
      throw new FetchError('INVALID_REDIRECT', validation.error);
    }
    current = validation.url;
  }
}

function requestOnce(
  url: URL,
  options: {
    timeoutMs: number;
    maxBytes: number;
    isBlocked: (address: string) => boolean;
  },
): Promise<SingleResponse> {
  const { timeoutMs, maxBytes, isBlocked } = options;

  return new Promise((resolve, reject) => {
    // IPs escritos direto no endereço não passam pelo DNS: checa aqui.
    const host = url.hostname.replace(/^\[|\]$/g, '');
    if (isIP(host) !== 0 && isBlocked(host)) {
      reject(new FetchError('BLOCKED_ADDRESS', LOCAL_ADDRESS_MESSAGE));
      return;
    }

    let settled = false;
    const finish = (action: () => void): void => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        action();
      }
    };
    const fail = (error: FetchError): void => {
      finish(() => reject(error));
      request.destroy();
    };

    const request = (url.protocol === 'https:' ? httpsRequest : httpRequest)(
      url,
      {
        method: 'GET',
        lookup: createGuardedLookup(isBlocked),
        headers: {
          'user-agent': USER_AGENT,
          accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
          'accept-encoding': 'gzip, deflate, br',
        },
      },
      (response) => {
        const status = response.statusCode ?? 0;
        const location = response.headers.location;

        if (status >= 300 && status < 400 && location) {
          response.resume();
          finish(() => resolve({ kind: 'redirect', location }));
          return;
        }
        if (status < 200 || status >= 300) {
          response.resume();
          fail(
            new FetchError(
              'HTTP_STATUS',
              `A página respondeu com erro ${status}.`,
            ),
          );
          return;
        }

        const contentType = response.headers['content-type'] ?? '';
        if (!/^\s*(text\/html|application\/xhtml\+xml)\b/i.test(contentType)) {
          response.resume();
          fail(
            new FetchError(
              'NOT_HTML',
              'O endereço não aponta para uma página HTML (pode ser um PDF, uma imagem ou outro tipo de arquivo).',
            ),
          );
          return;
        }

        const tooLarge = new FetchError(
          'TOO_LARGE',
          `A página é grande demais para analisar (mais de ${Math.round(maxBytes / 1024 / 1024)} MB).`,
        );
        if (Number(response.headers['content-length']) > maxBytes) {
          fail(tooLarge);
          return;
        }

        // O limite vale para o conteúdo já descompactado.
        const body = decompress(response);
        const chunks: Buffer[] = [];
        let size = 0;
        body.on('data', (chunk: Buffer) => {
          size += chunk.length;
          if (size > maxBytes) {
            body.destroy();
            fail(tooLarge);
            return;
          }
          chunks.push(chunk);
        });
        body.on('end', () => {
          finish(() =>
            resolve({
              kind: 'html',
              html: decodeHtml(Buffer.concat(chunks), contentType),
            }),
          );
        });
        body.on('error', () => {
          fail(new FetchError('NETWORK', 'Não foi possível ler a página.'));
        });
      },
    );

    const timer = setTimeout(() => {
      fail(
        new FetchError(
          'TIMEOUT',
          `A página demorou demais para responder (mais de ${Math.round(timeoutMs / 1000)} segundos).`,
        ),
      );
    }, timeoutMs);

    request.on('error', (error: NodeJS.ErrnoException) => {
      fail(toFetchError(error));
    });
    request.end();
  });
}

const BLOCKED_ERROR_CODE = 'EBLOCKEDADDRESS';

// Resolve o nome no DNS e recusa a conexão se algum IP for interno. Como a
// checagem acontece na hora de conectar, vale também para redirecionamentos
// e para nomes que trocam de IP entre uma consulta e outra (DNS rebinding).
function createGuardedLookup(
  isBlocked: (address: string) => boolean,
): LookupFunction {
  return (hostname, options, callback) => {
    dnsLookup(hostname, { ...options, all: true }, (error, addresses) => {
      if (error) {
        callback(error, []);
        return;
      }
      const list: LookupAddress[] = addresses;
      if (list.length === 0 || list.some(({ address }) => isBlocked(address))) {
        callback(
          Object.assign(new Error(LOCAL_ADDRESS_MESSAGE), {
            code: BLOCKED_ERROR_CODE,
          }),
          [],
        );
        return;
      }
      if (options.all) {
        callback(null, list);
        return;
      }
      const [first] = list;
      if (first) {
        callback(null, first.address, first.family);
      }
    });
  };
}

function toFetchError(error: NodeJS.ErrnoException): FetchError {
  if (error.code === BLOCKED_ERROR_CODE) {
    return new FetchError('BLOCKED_ADDRESS', LOCAL_ADDRESS_MESSAGE);
  }
  if (error.code === 'ENOTFOUND' || error.code === 'EAI_AGAIN') {
    return new FetchError(
      'DNS',
      'Não foi possível encontrar esse site. Confira o endereço.',
    );
  }
  return new FetchError('NETWORK', 'Não foi possível acessar a página.');
}

function decompress(response: IncomingMessage): Readable {
  const encoding = (response.headers['content-encoding'] ?? '').toLowerCase();
  if (encoding === 'gzip' || encoding === 'x-gzip') {
    return response.pipe(createGunzip());
  }
  if (encoding === 'deflate') {
    return response.pipe(createInflate());
  }
  if (encoding === 'br') {
    return response.pipe(createBrotliDecompress());
  }
  return response;
}

// Usa o charset do cabeçalho ou da tag <meta>; o padrão é UTF-8.
function decodeHtml(body: Buffer, contentType: string): string {
  const fromHeader = /charset=["']?([\w-]+)/i.exec(contentType)?.[1];
  const head = body.subarray(0, 2048).toString('latin1');
  const fromMeta = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];

  try {
    return new TextDecoder(fromHeader ?? fromMeta ?? 'utf-8').decode(body);
  } catch {
    return new TextDecoder('utf-8').decode(body);
  }
}
