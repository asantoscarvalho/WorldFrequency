import './styles.css';
import { removeStopWords } from './core/stopWords';
import { countWords } from './core/wordFrequency';
import type { WordCount } from './types';
import { renderChart } from './ui/chart';
import { downloadCsv } from './ui/exportCsv';
import {
  clearError,
  getInputError,
  onTextSubmit,
  setupCharCounter,
  showError,
} from './ui/form';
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
const ignoreStopWords = getElement('ignore-stop-words', HTMLInputElement);
const summary = getElement('summary', HTMLParagraphElement);
const chartFigure = getElement('chart-figure', HTMLElement);
const chartCanvas = getElement('frequency-chart', HTMLCanvasElement);
const exportButton = getElement('export-csv', HTMLButtonElement);
const tableBody = getElement('frequency-table-body', HTMLTableSectionElement);

// O que está na tabela agora; é o que o botão "Exportar CSV" baixa.
let visibleCounts: WordCount[] = [];

setupCharCounter(input, charCount);
renderTable(tableBody, []);

exportButton.addEventListener('click', () => {
  downloadCsv(visibleCounts);
});

onTextSubmit(form, input, (text) => {
  const counts = countWords(text);
  const stopWordsIgnored = ignoreStopWords.checked;
  visibleCounts = stopWordsIgnored ? removeStopWords(counts) : counts;
  const error = getInputError(text, counts, visibleCounts);

  if (error) {
    showError(errorMessage, input, error);
    input.focus();
  } else {
    clearError(errorMessage, input);
  }

  renderTable(tableBody, visibleCounts);
  renderSummary(summary, visibleCounts, stopWordsIgnored);
  renderChart(chartFigure, chartCanvas, visibleCounts);
  exportButton.disabled = visibleCounts.length === 0;
});
