import type { WordCount } from '../types';

export const EMPTY_INPUT_MESSAGE =
  'Digite ou cole um texto antes de clicar em "Translate".';
export const NO_WORDS_MESSAGE =
  'O texto não tem palavras para contar, apenas números, pontuação ou símbolos.';
export const ONLY_STOP_WORDS_MESSAGE =
  'O texto só tem palavras comuns. Desmarque "Ignorar palavras comuns" para ver a contagem.';

export function onTextSubmit(
  form: HTMLFormElement,
  input: HTMLTextAreaElement,
  handler: (text: string) => void,
): void {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    handler(input.value);
  });
}

// Recebe as contagens já feitas para não tokenizar o texto duas vezes:
// `counts` com todas as palavras e `visibleCounts` depois do filtro de
// palavras comuns (igual a `counts` quando o filtro está desligado).
export function getInputError(
  text: string,
  counts: WordCount[],
  visibleCounts: WordCount[] = counts,
): string | null {
  if (text.trim() === '') {
    return EMPTY_INPUT_MESSAGE;
  }
  if (counts.length === 0) {
    return NO_WORDS_MESSAGE;
  }
  if (visibleCounts.length === 0) {
    return ONLY_STOP_WORDS_MESSAGE;
  }
  return null;
}

export type Field = HTMLInputElement | HTMLTextAreaElement;

export const LOADING_MESSAGE = 'Carregando a página…';

export function showError(
  error: HTMLElement,
  input: Field,
  message: string,
): void {
  error.textContent = message;
  error.hidden = false;
  input.setAttribute('aria-invalid', 'true');
}

export function clearError(error: HTMLElement, ...inputs: Field[]): void {
  error.textContent = '';
  error.hidden = true;
  for (const input of inputs) {
    input.removeAttribute('aria-invalid');
  }
}

// Durante a busca da página: botão desativado e aviso para leitores de tela.
export function setLoading(
  button: HTMLButtonElement,
  status: HTMLElement,
  loading: boolean,
): void {
  button.disabled = loading;
  status.textContent = loading ? LOADING_MESSAGE : '';
}

export function setupCharCounter(
  input: HTMLTextAreaElement,
  counter: HTMLElement,
): void {
  const update = (): void => {
    const length = input.value.length;
    const limit = input.maxLength;
    const suffix = length >= limit ? ' (limite atingido)' : '';
    counter.textContent = `${length} / ${limit} caracteres${suffix}`;
  };

  input.addEventListener('input', update);
  update();
}
