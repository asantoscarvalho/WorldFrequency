import './styles.css';
import { removeStopWords } from './core/stopWords';
import { validateUrl } from './core/url';
import { countWords } from './core/wordFrequency';
import type { WordCount } from './types';
import { setupCharts } from './ui/charts';
import { downloadCsv } from './ui/exportCsv';
import {
  clearError,
  getInputError,
  onTextSubmit,
  setLoading,
  setupCharCounter,
  showError,
  type Field,
} from './ui/form';
import { renderSummary, setupTable } from './ui/table';
import { setupTheme } from './ui/theme';
import {
  fetchPageText,
  renderSourceNote,
  setupSourceToggle,
} from './ui/urlSource';

function getElement<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) {
    throw new Error(`Elemento #${id} não encontrado ou de tipo inesperado.`);
  }
  return element;
}

const form = getElement('text-form', HTMLFormElement);
const textPanel = getElement('text-panel', HTMLDivElement);
const urlPanel = getElement('url-panel', HTMLDivElement);
const input = getElement('text-input', HTMLTextAreaElement);
const urlInput = getElement('url-input', HTMLInputElement);
const charCount = getElement('char-count', HTMLParagraphElement);
const errorMessage = getElement('input-error', HTMLParagraphElement);
const ignoreStopWords = getElement('ignore-stop-words', HTMLInputElement);
const translateButton = getElement('translate-button', HTMLButtonElement);
const loadingStatus = getElement('loading', HTMLParagraphElement);
const sourceNote = getElement('source-note', HTMLParagraphElement);
const summary = getElement('summary', HTMLParagraphElement);
const exportButton = getElement('export-csv', HTMLButtonElement);

// Todas as palavras da última análise (já com o filtro de palavras comuns,
// sem a busca nem o limite de linhas da tabela); é o que o CSV baixa.
let visibleCounts: WordCount[] = [];

setupCharCounter(input, charCount);

const charts = setupCharts({
  figure: getElement('chart-figure', HTMLElement),
  caption: getElement('chart-caption', HTMLElement),
  topN: getElement('top-n', HTMLSelectElement),
  tabs: {
    columns: getElement('tab-columns', HTMLButtonElement),
    cloud: getElement('tab-cloud', HTMLButtonElement),
  },
  panels: {
    columns: getElement('panel-columns', HTMLDivElement),
    cloud: getElement('panel-cloud', HTMLDivElement),
  },
  columnsCanvas: getElement('frequency-chart', HTMLCanvasElement),
  cloudCanvas: getElement('word-cloud', HTMLCanvasElement),
  cloudTooltip: getElement('cloud-tooltip', HTMLDivElement),
});

// Os gráficos leem as cores do tema ao desenhar: redesenha ao trocar.
setupTheme(getElement('theme', HTMLSelectElement), () => charts.refresh());

const table = setupTable({
  body: getElement('frequency-table-body', HTMLTableSectionElement),
  sortButtons: Array.from(
    document.querySelectorAll<HTMLButtonElement>('button[data-sort-key]'),
  ),
  search: getElement('table-search', HTMLInputElement),
  status: getElement('table-status', HTMLParagraphElement),
  showAll: getElement('show-all', HTMLButtonElement),
});
const getSource = setupSourceToggle(
  form,
  { text: textPanel, url: urlPanel },
  () => clearError(errorMessage, input, urlInput),
);

exportButton.addEventListener('click', () => {
  downloadCsv(visibleCounts);
});

function showResults(counts: WordCount[], stopWordsIgnored: boolean): void {
  visibleCounts = counts;
  table.update(counts);
  renderSummary(summary, counts, stopWordsIgnored);
  charts.update(counts);
  exportButton.disabled = counts.length === 0;
}

function fail(field: Field, message: string): void {
  showError(errorMessage, field, message);
  field.focus();
  showResults([], false);
}

// Conta as palavras de um texto (digitado ou extraído de uma página).
function analyze(text: string, field: Field): void {
  const counts = countWords(text);
  const stopWordsIgnored = ignoreStopWords.checked;
  const shown = stopWordsIgnored ? removeStopWords(counts) : counts;
  const error = getInputError(text, counts, shown);

  if (error) {
    fail(field, error);
    return;
  }
  clearError(errorMessage, input, urlInput);
  showResults(shown, stopWordsIgnored);
}

async function analyzeUrl(): Promise<void> {
  const validation = validateUrl(urlInput.value);
  if (!validation.ok) {
    renderSourceNote(sourceNote, null);
    fail(urlInput, validation.error);
    return;
  }

  setLoading(translateButton, loadingStatus, true);
  try {
    const page = await fetchPageText(validation.url.href);
    renderSourceNote(sourceNote, page);
    analyze(page.text, urlInput);
  } catch (error) {
    renderSourceNote(sourceNote, null);
    fail(urlInput, error instanceof Error ? error.message : String(error));
  } finally {
    setLoading(translateButton, loadingStatus, false);
  }
}

onTextSubmit(form, input, (text) => {
  if (translateButton.disabled) {
    return; // Ainda buscando a página anterior.
  }
  if (getSource() === 'url') {
    void analyzeUrl();
    return;
  }
  renderSourceNote(sourceNote, null);
  analyze(text, input);
});
