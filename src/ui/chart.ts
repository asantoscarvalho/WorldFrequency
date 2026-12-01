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

export const CHART_TOP_N = 10;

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

export function buildChartData(
  rows: WordCount[],
  topN: number = CHART_TOP_N,
): ChartData {
  const top = rows.slice(0, topN);
  const subject =
    top.length === 1
      ? 'da palavra mais frequente'
      : `das ${top.length} palavras mais frequentes`;
  const items = top
    .map(({ word, count }) => `${word}, ${formatOccurrences(count)}`)
    .join('; ');

  return {
    labels: top.map(({ word }) => word),
    values: top.map(({ count }) => count),
    description: `Gráfico de colunas ${subject}: ${items}.`,
  };
}

// Recria o gráfico a cada análise e esconde a figura quando não há palavras.
export function renderChart(
  figure: HTMLElement,
  canvas: HTMLCanvasElement,
  rows: WordCount[],
): void {
  Chart.getChart(canvas)?.destroy();

  if (rows.length === 0) {
    figure.hidden = true;
    canvas.removeAttribute('aria-label');
    return;
  }

  const data = buildChartData(rows);
  // A figura precisa estar visível antes de criar o gráfico, para ele medir
  // o tamanho do contêiner.
  figure.hidden = false;
  canvas.setAttribute('aria-label', data.description);
  new Chart(canvas, createConfig(data));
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
          ticks: { color: TEXT_COLOR, autoSkip: false, maxRotation: 45 },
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
