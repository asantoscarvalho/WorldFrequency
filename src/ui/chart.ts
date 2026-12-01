import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  LinearScale,
  Tooltip,
  type ChartConfiguration,
} from 'chart.js';
import type { WordCount } from '../types';

// Registra só o necessário para um gráfico de colunas (bundle menor).
Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);
Chart.defaults.font.family = 'system-ui, sans-serif';

const BAR_COLOR = '#1a56db';
const BAR_HOVER_COLOR = '#1543a8';
const TEXT_COLOR = '#1f2328';
const GRID_COLOR = '#e5e5e5';

export interface ChartData {
  labels: string[];
  values: number[];
  description: string;
}

export function formatOccurrences(count: number): string {
  return count === 1 ? '1 ocorrência' : `${count} ocorrências`;
}

// Texto alternativo dos gráficos, lido por leitores de tela.
export function describeTopWords(
  kind: string,
  rows: WordCount[],
  topN: number,
): string {
  const top = rows.slice(0, topN);
  const subject =
    top.length === 1
      ? 'da palavra mais frequente'
      : `das ${top.length} palavras mais frequentes`;
  const items = top
    .map(({ word, count }) => `${word}, ${formatOccurrences(count)}`)
    .join('; ');
  return `${kind} ${subject}: ${items}.`;
}

export function buildChartData(rows: WordCount[], topN: number): ChartData {
  const top = rows.slice(0, topN);
  return {
    labels: top.map(({ word }) => word),
    values: top.map(({ count }) => count),
    description: describeTopWords('Gráfico de colunas', rows, topN),
  };
}

// Recria o gráfico de colunas com as topN palavras mais frequentes.
// O canvas precisa estar visível, para o gráfico medir o contêiner.
export function renderChart(
  canvas: HTMLCanvasElement,
  rows: WordCount[],
  topN: number,
): void {
  destroyChart(canvas);
  if (rows.length === 0) {
    return;
  }

  const data = buildChartData(rows, topN);
  canvas.setAttribute('aria-label', data.description);
  new Chart(canvas, createConfig(data));
}

export function destroyChart(canvas: HTMLCanvasElement): void {
  Chart.getChart(canvas)?.destroy();
  canvas.removeAttribute('aria-label');
}

function createConfig(data: ChartData): ChartConfiguration<'bar'> {
  return {
    type: 'bar',
    data: {
      labels: data.labels,
      datasets: [
        {
          label: 'Ocorrências',
          data: data.values,
          backgroundColor: BAR_COLOR,
          hoverBackgroundColor: BAR_HOVER_COLOR,
          borderRadius: 4,
          maxBarThickness: 48,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        tooltip: {
          displayColors: false,
          callbacks: {
            label: (context) => formatOccurrences(context.parsed.y ?? 0),
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: TEXT_COLOR, autoSkip: true, maxRotation: 90 },
        },
        y: {
          beginAtZero: true,
          border: { display: false },
          grid: { color: GRID_COLOR },
          ticks: { color: TEXT_COLOR, precision: 0 },
        },
      },
    },
  };
}
