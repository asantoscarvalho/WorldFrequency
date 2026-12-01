import { MAX_URL_TEXT_LENGTH } from '../core/url';
import type { ApiError, ExtractedPage } from '../types';

export type Source = 'text' | 'url';

export const SERVICE_ERROR_MESSAGE =
  'O serviço de análise por URL não respondeu como esperado. Tente novamente em instantes.';
export const CONNECTION_ERROR_MESSAGE =
  'Não foi possível falar com o servidor. Verifique sua conexão e tente de novo.';

// Um pouco acima do prazo do servidor (8 s), para a mensagem dele chegar.
const CLIENT_TIMEOUT_MS = 15_000;

// Mostra o painel da fonte escolhida e devolve uma função que diz qual é.
export function setupSourceToggle(
  form: HTMLFormElement,
  panels: Record<Source, HTMLElement>,
  onChange: (source: Source) => void,
): () => Source {
  const getSource = (): Source =>
    new FormData(form).get('source') === 'url' ? 'url' : 'text';

  const update = (): void => {
    const source = getSource();
    panels.text.hidden = source !== 'text';
    panels.url.hidden = source !== 'url';
  };

  form.addEventListener('change', (event) => {
    if (
      event.target instanceof HTMLInputElement &&
      event.target.name === 'source'
    ) {
      update();
      onChange(getSource());
    }
  });
  update();

  return getSource;
}

export async function fetchPageText(
  url: string,
  fetchFn: typeof fetch = fetch,
): Promise<ExtractedPage> {
  let response: Response;
  try {
    response = await fetchFn(
      `/api/extract-text?url=${encodeURIComponent(url)}`,
      { signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS) },
    );
  } catch {
    throw new Error(CONNECTION_ERROR_MESSAGE);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error(SERVICE_ERROR_MESSAGE);
  }

  if (!response.ok) {
    throw new Error(isApiError(body) ? body.error : SERVICE_ERROR_MESSAGE);
  }
  if (!isExtractedPage(body)) {
    throw new Error(SERVICE_ERROR_MESSAGE);
  }
  return body;
}

export function renderSourceNote(
  note: HTMLElement,
  page: ExtractedPage | null,
): void {
  if (page === null) {
    note.textContent = '';
    return;
  }

  const name = page.title || page.url;
  const limit = MAX_URL_TEXT_LENGTH.toLocaleString('pt-BR');
  const cut = page.truncated
    ? ` A página é longa: foram analisados só os primeiros ${limit} caracteres.`
    : '';
  note.textContent = `Texto extraído de "${name}" (${page.url}).${cut}`;
}

function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    typeof value.error === 'string'
  );
}

function isExtractedPage(value: unknown): value is ExtractedPage {
  return (
    typeof value === 'object' &&
    value !== null &&
    'url' in value &&
    typeof value.url === 'string' &&
    'title' in value &&
    typeof value.title === 'string' &&
    'text' in value &&
    typeof value.text === 'string' &&
    'truncated' in value &&
    typeof value.truncated === 'boolean'
  );
}
