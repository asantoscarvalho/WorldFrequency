// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  EMPTY_INPUT_MESSAGE,
  LOADING_MESSAGE,
  NO_WORDS_MESSAGE,
  ONLY_STOP_WORDS_MESSAGE,
  clearError,
  getInputError,
  onTextSubmit,
  setLoading,
  setupCharCounter,
  showError,
} from './form';

function createForm(): {
  form: HTMLFormElement;
  input: HTMLTextAreaElement;
  button: HTMLButtonElement;
} {
  const form = document.createElement('form');
  const input = document.createElement('textarea');
  const button = document.createElement('button');
  button.type = 'submit';
  form.append(input, button);
  document.body.replaceChildren(form);
  return { form, input, button };
}

function typeText(input: HTMLTextAreaElement, text: string): void {
  input.value = text;
  input.dispatchEvent(new Event('input'));
}

describe('onTextSubmit', () => {
  it('chama o handler com o texto digitado ao enviar', () => {
    const { form, input, button } = createForm();
    const handler = vi.fn();
    onTextSubmit(form, input, handler);

    input.value = 'olá mundo';
    button.click();

    expect(handler).toHaveBeenCalledOnce();
    expect(handler).toHaveBeenCalledWith('olá mundo');
  });

  it('impede o envio padrão do formulário (recarregar a página)', () => {
    const { form, input } = createForm();
    onTextSubmit(form, input, () => {});

    const event = new Event('submit', { cancelable: true });
    form.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });
});

describe('getInputError', () => {
  it('acusa texto vazio', () => {
    expect(getInputError('', [])).toBe(EMPTY_INPUT_MESSAGE);
  });

  it('trata texto só com espaços em branco como vazio', () => {
    expect(getInputError(' \n\t ', [])).toBe(EMPTY_INPUT_MESSAGE);
  });

  it('acusa texto sem palavras (só números ou pontuação)', () => {
    expect(getInputError('123 !!!', [])).toBe(NO_WORDS_MESSAGE);
  });

  it('aceita texto com palavras', () => {
    expect(getInputError('olá', [{ word: 'olá', count: 1 }])).toBeNull();
  });

  it('acusa quando o filtro remove todas as palavras', () => {
    expect(getInputError('o de', [{ word: 'o', count: 1 }], [])).toBe(
      ONLY_STOP_WORDS_MESSAGE,
    );
  });

  it('aceita quando sobram palavras depois do filtro', () => {
    const counts = [
      { word: 'o', count: 1 },
      { word: 'gato', count: 1 },
    ];
    expect(
      getInputError('o gato', counts, [{ word: 'gato', count: 1 }]),
    ).toBeNull();
  });
});

describe('showError / clearError', () => {
  it('mostra a mensagem e marca a caixa como inválida', () => {
    const input = document.createElement('textarea');
    const error = document.createElement('p');
    error.hidden = true;

    showError(error, input, 'Algo deu errado');

    expect(error.hidden).toBe(false);
    expect(error.textContent).toBe('Algo deu errado');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('esconde a mensagem e remove a marcação de inválida', () => {
    const input = document.createElement('textarea');
    const error = document.createElement('p');
    showError(error, input, 'Algo deu errado');

    clearError(error, input);

    expect(error.hidden).toBe(true);
    expect(error.textContent).toBe('');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
  });
});

describe('clearError com vários campos', () => {
  it('remove a marcação de inválido de todos os campos', () => {
    const textarea = document.createElement('textarea');
    const urlInput = document.createElement('input');
    const error = document.createElement('p');
    showError(error, urlInput, 'erro');
    textarea.setAttribute('aria-invalid', 'true');

    clearError(error, textarea, urlInput);

    expect(textarea.hasAttribute('aria-invalid')).toBe(false);
    expect(urlInput.hasAttribute('aria-invalid')).toBe(false);
  });
});

describe('setLoading', () => {
  it('desativa o botão e mostra o aviso enquanto carrega', () => {
    const button = document.createElement('button');
    const status = document.createElement('p');

    setLoading(button, status, true);
    expect(button.disabled).toBe(true);
    expect(status.textContent).toBe(LOADING_MESSAGE);

    setLoading(button, status, false);
    expect(button.disabled).toBe(false);
    expect(status.textContent).toBe('');
  });
});

describe('setupCharCounter', () => {
  function createCounter(): {
    input: HTMLTextAreaElement;
    counter: HTMLParagraphElement;
  } {
    const input = document.createElement('textarea');
    input.maxLength = 2048;
    const counter = document.createElement('p');
    setupCharCounter(input, counter);
    return { input, counter };
  }

  it('começa em zero', () => {
    const { counter } = createCounter();
    expect(counter.textContent).toBe('0 / 2048 caracteres');
  });

  it('atualiza a cada digitação', () => {
    const { input, counter } = createCounter();
    typeText(input, 'olá');
    expect(counter.textContent).toBe('3 / 2048 caracteres');
  });

  it('avisa quando o limite de 2048 caracteres é atingido', () => {
    const { input, counter } = createCounter();
    typeText(input, 'a'.repeat(2048));
    expect(counter.textContent).toBe(
      '2048 / 2048 caracteres (limite atingido)',
    );
  });
});
