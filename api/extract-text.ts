// GET /api/extract-text?url=https://exemplo.com/artigo
// Busca a página, extrai o texto principal e devolve { url, title, text,
// truncated } ou { error } com uma mensagem pronta para o usuário.
import {
  MAX_URL_TEXT_LENGTH,
  truncateText,
  validateUrl,
} from '../src/core/url.js';
import type { ApiError, ExtractedPage } from '../src/types.js';
import { NO_TEXT_MESSAGE, extractText } from './_lib/extractText.js';
import {
  FetchError,
  fetchHtml,
  type FetchErrorCode,
} from './_lib/safeFetch.js';

const STATUS_BY_CODE: Record<FetchErrorCode, number> = {
  BLOCKED_ADDRESS: 400,
  INVALID_REDIRECT: 400,
  TOO_MANY_REDIRECTS: 502,
  DNS: 502,
  TIMEOUT: 504,
  TOO_LARGE: 413,
  NOT_HTML: 415,
  HTTP_STATUS: 502,
  NETWORK: 502,
};

const UNEXPECTED_ERROR_MESSAGE =
  'Não foi possível analisar esta página. Tente novamente mais tarde.';

export async function GET(request: Request): Promise<Response> {
  const input = new URL(request.url).searchParams.get('url') ?? '';
  const validation = validateUrl(input);
  if (!validation.ok) {
    return json({ error: validation.error }, 400);
  }

  try {
    const page = await fetchHtml(validation.url);
    const { title, text } = extractText(page.html);
    if (text === '') {
      return json({ error: NO_TEXT_MESSAGE }, 422);
    }

    const limited = truncateText(text, MAX_URL_TEXT_LENGTH);
    return json(
      {
        url: page.url.href,
        title,
        text: limited.text,
        truncated: limited.truncated,
      },
      200,
    );
  } catch (error) {
    if (error instanceof FetchError) {
      return json({ error: error.message }, STATUS_BY_CODE[error.code]);
    }
    console.error(error);
    return json({ error: UNEXPECTED_ERROR_MESSAGE }, 500);
  }
}

function json(body: ExtractedPage | ApiError, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}
