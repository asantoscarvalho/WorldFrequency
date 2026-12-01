import './styles.css';
import { countWords } from './core/wordFrequency';
import { onTextSubmit } from './ui/form';
import { renderTable } from './ui/table';

function getElement<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) {
    throw new Error(`Elemento #${id} não encontrado ou de tipo inesperado.`);
  }
  return element;
}

const form = getElement('text-form', HTMLFormElement);
const input = getElement('text-input', HTMLTextAreaElement);
const tableBody = getElement('frequency-table-body', HTMLTableSectionElement);

onTextSubmit(form, input, (text) => {
  renderTable(tableBody, countWords(text));
});
