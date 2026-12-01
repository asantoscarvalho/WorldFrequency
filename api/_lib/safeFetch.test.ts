import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import { gzipSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FetchError, fetchHtml, type FetchOptions } from './safeFetch';

// Servidor local com uma rota por cenário.
const routes: Record<
  string,
  (request: IncomingMessage, response: ServerResponse) => void
> = {
  '/ok': (_, response) => {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    response.end('<html><body><p>Olá, ação!</p></body></html>');
  },
  '/latin1': (_, response) => {
    response.writeHead(200, {
      'content-type': 'text/html; charset=iso-8859-1',
    });
    response.end(Buffer.from('<p>ação</p>', 'latin1'));
  },
  '/gzip': (_, response) => {
    response.writeHead(200, {
      'content-type': 'text/html',
      'content-encoding': 'gzip',
    });
    response.end(gzipSync('<p>compactado</p>'));
  },
  '/pdf': (_, response) => {
    response.writeHead(200, { 'content-type': 'application/pdf' });
    response.end('%PDF-1.4');
  },
  '/grande': (_, response) => {
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end('x'.repeat(5_000));
  },
  '/bomba': (_, response) => {
    // Pequeno compactado, grande descompactado.
    response.writeHead(200, {
      'content-type': 'text/html',
      'content-encoding': 'gzip',
    });
    response.end(gzipSync('x'.repeat(50_000)));
  },
  '/lento': () => {
    // Nunca responde.
  },
  '/404': (_, response) => {
    response.writeHead(404, { 'content-type': 'text/html' });
    response.end('não encontrado');
  },
  '/redireciona': (_, response) => {
    response.writeHead(302, { location: '/ok' });
    response.end();
  },
  '/loop': (_, response) => {
    response.writeHead(302, { location: '/loop' });
    response.end();
  },
  '/para-interno': (_, response) => {
    response.writeHead(302, { location: 'http://localhost/' });
    response.end();
  },
  '/para-ftp': (_, response) => {
    response.writeHead(302, { location: 'ftp://exemplo.com/arquivo' });
    response.end();
  },
};

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  server = createServer((request, response) => {
    const route = routes[request.url ?? ''];
    if (route) {
      route(request, response);
    } else {
      response.writeHead(500);
      response.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

// Libera 127.0.0.1 (o servidor de teste) e mantém o resto da política.
const allowLoopback: FetchOptions = {
  isBlocked: (address) => !address.startsWith('127.'),
};

async function fetchError(
  path: string,
  options: FetchOptions = allowLoopback,
): Promise<FetchError> {
  try {
    await fetchHtml(new URL(path, baseUrl), options);
  } catch (error) {
    if (error instanceof FetchError) {
      return error;
    }
    throw error;
  }
  throw new Error('a busca deveria ter falhado');
}

describe('fetchHtml', () => {
  describe('sucesso', () => {
    it('baixa o HTML e decodifica UTF-8', async () => {
      const page = await fetchHtml(new URL('/ok', baseUrl), allowLoopback);
      expect(page.html).toContain('Olá, ação!');
      expect(page.url.pathname).toBe('/ok');
    });

    it('respeita o charset informado pelo servidor', async () => {
      const page = await fetchHtml(new URL('/latin1', baseUrl), allowLoopback);
      expect(page.html).toBe('<p>ação</p>');
    });

    it('descompacta conteúdo gzip', async () => {
      const page = await fetchHtml(new URL('/gzip', baseUrl), allowLoopback);
      expect(page.html).toBe('<p>compactado</p>');
    });

    it('segue redirecionamentos e informa o endereço final', async () => {
      const page = await fetchHtml(
        new URL('/redireciona', baseUrl),
        allowLoopback,
      );
      expect(page.url.pathname).toBe('/ok');
      expect(page.html).toContain('Olá');
    });
  });

  describe('proteção contra endereços internos (SSRF)', () => {
    it('bloqueia 127.0.0.1 com a política padrão', async () => {
      const error = await fetchError('/ok', {});
      expect(error.code).toBe('BLOCKED_ADDRESS');
    });

    it('bloqueia nomes que o DNS resolve para IP interno', async () => {
      // "localhost" passa pela consulta de DNS e cai em 127.0.0.1 ou ::1.
      const port = new URL(baseUrl).port;
      const error = await fetchError(`http://localhost:${port}/ok`, {});
      expect(error.code).toBe('BLOCKED_ADDRESS');
    });

    it('revalida o destino de cada redirecionamento', async () => {
      const error = await fetchError('/para-interno');
      expect(error.code).toBe('INVALID_REDIRECT');
    });

    it('recusa redirecionamento para outro protocolo', async () => {
      const error = await fetchError('/para-ftp');
      expect(error.code).toBe('INVALID_REDIRECT');
    });
  });

  describe('erros', () => {
    it('recusa conteúdo que não é HTML', async () => {
      expect((await fetchError('/pdf')).code).toBe('NOT_HTML');
    });

    it('recusa página maior que o limite', async () => {
      const error = await fetchError('/grande', {
        ...allowLoopback,
        maxBytes: 1_000,
      });
      expect(error.code).toBe('TOO_LARGE');
    });

    it('aplica o limite ao conteúdo descompactado', async () => {
      const error = await fetchError('/bomba', {
        ...allowLoopback,
        maxBytes: 10_000,
      });
      expect(error.code).toBe('TOO_LARGE');
    });

    it('desiste quando a página demora demais', async () => {
      const error = await fetchError('/lento', {
        ...allowLoopback,
        timeoutMs: 200,
      });
      expect(error.code).toBe('TIMEOUT');
    });

    it('informa o código de erro HTTP', async () => {
      const error = await fetchError('/404');
      expect(error.code).toBe('HTTP_STATUS');
      expect(error.message).toContain('404');
    });

    it('desiste depois de redirecionamentos demais', async () => {
      expect((await fetchError('/loop')).code).toBe('TOO_MANY_REDIRECTS');
    });

    it('informa quando o site não existe', async () => {
      const error = await fetchError('http://nao-existe.invalid/');
      expect(error.code).toBe('DNS');
    });
  });
});
