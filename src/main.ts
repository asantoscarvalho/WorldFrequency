import './styles.css';
import { countWords } from './core/wordFrequency';
import {
  clearError,
  getInputError,
  onTextSubmit,
  setupCharCounter,
  showError,
} from './ui/form';
import { renderChart } from './ui/chart';
import { renderSummary, renderTable } from './ui/table';

function getElement<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) {
    throw new Error(`Elemento #${id} não encontrado ou de tipo inesperado.`);
  }
  return element;
}

const form = getElement('text-form', HTMLFormElement);
const input = getElement('text-input', HTMLTextAreaElement);
const charCount = getElement('char-count', HTMLParagraphElement);
const errorMessage = getElement('input-error', HTMLParagraphElement);
const summary = getElement('summary', HTMLParagraphElement);
const tableBody = getElement('frequency-table-body', HTMLTableSectionElement);
const chartFigure = getElement('chart-figure', HTMLElement);
const chartCanvas = getElement('frequency-chart', HTMLCanvasElement);

setupCharCounter(input, charCount);
renderTable(tableBody, []);

onTextSubmit(form, input, (text) => {
  const counts = countWords(text);
  const error = getInputError(text, counts);

  if (error) {
    showError(errorMessage, input, error);
    input.focus();
  } else {
    clearError(errorMessage, input);
  }

  renderTable(tableBody, counts);
  renderSummary(summary, counts);
  renderChart(chartFigure, chartCanvas, counts);
});
