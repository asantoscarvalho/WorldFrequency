import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

type GetHandler = (request: Request) => Promise<Response>;

function hasGetHandler(module: unknown): module is { GET: GetHandler } {
  return (
    typeof module === 'object' &&
    module !== null &&
    'GET' in module &&
    typeof module.GET === 'function'
  );
}

// Em `npm run dev`, atende /api/extract-text com a mesma função que roda na
// Vercel, sem precisar do `npx vercel dev` (nem de login na Vercel).
function apiDevServer(): Plugin {
  return {
    name: 'api-dev-server',
    configureServer(server) {
      server.middlewares.use('/api/extract-text', (request, response, next) => {
        void (async () => {
          const module: unknown = await server.ssrLoadModule(
            '/api/extract-text.ts',
          );
          if (!hasGetHandler(module)) {
            throw new Error('api/extract-text.ts não exporta GET');
          }
          const url = new URL(request.originalUrl ?? '/', 'http://localhost');
          const result = await module.GET(new Request(url));

          response.statusCode = result.status;
          result.headers.forEach((value, key) => {
            response.setHeader(key, value);
          });
          response.end(await result.text());
        })().catch(next);
      });
    },
  };
}

export default defineConfig({
  plugins: [apiDevServer()],
  test: {
    environment: 'node',
  },
});
