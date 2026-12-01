// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { onTextSubmit } from './form';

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
