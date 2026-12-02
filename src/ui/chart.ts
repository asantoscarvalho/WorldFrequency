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

// Lê uma cor do tema atual (variáveis em styles.css). Os valores padrão são
// os do tema claro, usados se a variável não existir.
export function themeColor(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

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
  const textColor = themeColor('--chart-text', '#1f2328');
  return {
    type: 'bar',
    data: {
      labels: data.labels,
      datasets: [
        {
          label: 'Ocorrências',
          data: data.values,
          backgroundColor: themeColor('--chart-bar', '#1a56db'),
          hoverBackgroundColor: themeColor('--chart-bar-hover', '#1543a8'),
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
          ticks: { color: textColor, autoSkip: true, maxRotation: 90 },
        },
        y: {
          beginAtZero: true,
          border: { display: false },
          grid: { color: themeColor('--chart-grid', '#e5e5e5') },
          ticks: { color: textColor, precision: 0 },
        },
      },
    },
  };
}
