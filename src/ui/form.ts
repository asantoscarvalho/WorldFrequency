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
