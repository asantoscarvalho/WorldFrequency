import type { WordCount } from '../types';

export const EMPTY_INPUT_MESSAGE =
  'Digite ou cole um texto antes de clicar em "Translate".';
export const NO_WORDS_MESSAGE =
  'O texto não tem palavras para contar, apenas números, pontuação ou símbolos.';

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

// Recebe a contagem já feita para não tokenizar o texto duas vezes.
export function getInputError(
  text: string,
  counts: WordCount[],
): string | null {
  if (text.trim() === '') {
    return EMPTY_INPUT_MESSAGE;
  }
  if (counts.length === 0) {
    return NO_WORDS_MESSAGE;
  }
  return null;
}

export function showError(
  error: HTMLElement,
  input: HTMLTextAreaElement,
  message: string,
): void {
  error.textContent = message;
  error.hidden = false;
  input.setAttribute('aria-invalid', 'true');
}

export function clearError(
  error: HTMLElement,
  input: HTMLTextAreaElement,
): void {
  error.textContent = '';
  error.hidden = true;
  input.removeAttribute('aria-invalid');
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
