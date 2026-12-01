// @vitest-environment jsdom
import { Chart } from 'chart.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildChartData, formatOccurrences, renderChart } from './chart';

// O jsdom não desenha em <canvas>; um Chart falso registra criação e destruição.
vi.mock('chart.js', () => {
  const instances = new Map<HTMLCanvasElement, FakeChart>();

  class FakeChart {
    static defaults = { font: {} };
    static register = vi.fn();
    static getChart(canvas: HTMLCanvasElement): FakeChart | undefined {
      return instances.get(canvas);
    }

    destroy = vi.fn(() => {
      instances.delete(this.canvas);
    });

    constructor(readonly canvas: HTMLCanvasElement) {
      instances.set(canvas, this);
    }
  }

  return {
    Chart: FakeChart,
    BarController: {},
    BarElement: {},
    CategoryScale: {},
    LinearScale: {},
    Tooltip: {},
  };
});

function words(...counts: number[]): { word: string; count: number }[] {
  return counts.map((count, index) => ({ word: `p${index + 1}`, count }));
}

describe('formatOccurrences', () => {
  it('usa singular para 1 e plural para os demais', () => {
    expect(formatOccurrences(1)).toBe('1 ocorrência');
    expect(formatOccurrences(2)).toBe('2 ocorrências');
    expect(formatOccurrences(0)).toBe('0 ocorrências');
  });
});

describe('buildChartData', () => {
  it('usa só as 10 palavras mais frequentes, na ordem recebida', () => {
    const data = buildChartData(words(12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1));

    expect(data.labels).toEqual([
      'p1',
      'p2',
      'p3',
      'p4',
      'p5',
      'p6',
      'p7',
      'p8',
      'p9',
      'p10',
    ]);
    expect(data.values).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3]);
  });

  it('usa todas as palavras quando há menos de 10', () => {
    const data = buildChartData(words(3, 1));
    expect(data.labels).toEqual(['p1', 'p2']);
    expect(data.values).toEqual([3, 1]);
  });

  it('descreve o gráfico em texto para leitores de tela', () => {
    expect(buildChartData(words(3, 1)).description).toBe(
      'Gráfico de colunas das 2 palavras mais frequentes: ' +
        'p1, 3 ocorrências; p2, 1 ocorrência.',
    );
  });

  it('usa singular na descrição quando há uma só palavra', () => {
    expect(buildChartData(words(2)).description).toBe(
      'Gráfico de colunas da palavra mais frequente: p1, 2 ocorrências.',
    );
  });

  it('retorna dados vazios quando não há palavras', () => {
    const data = buildChartData([]);
    expect(data.labels).toEqual([]);
    expect(data.values).toEqual([]);
  });
});

describe('renderChart', () => {
  let figure: HTMLElement;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    figure = document.createElement('figure');
    figure.hidden = true;
    canvas = document.createElement('canvas');
    figure.append(canvas);
  });

  it('mostra a figura, cria o gráfico e descreve o conteúdo', () => {
    renderChart(figure, canvas, words(2, 1));

    expect(figure.hidden).toBe(false);
    expect(Chart.getChart(canvas)).toBeDefined();
    expect(canvas.getAttribute('aria-label')).toBe(
      buildChartData(words(2, 1)).description,
    );
  });

  it('destrói o gráfico anterior antes de criar outro', () => {
    renderChart(figure, canvas, words(2));
    const first = Chart.getChart(canvas);

    renderChart(figure, canvas, words(5));

    expect(first?.destroy).toHaveBeenCalledOnce();
    expect(Chart.getChart(canvas)).not.toBe(first);
  });

  it('esconde a figura e remove o gráfico quando não há palavras', () => {
    renderChart(figure, canvas, words(2));
    renderChart(figure, canvas, []);

    expect(figure.hidden).toBe(true);
    expect(Chart.getChart(canvas)).toBeUndefined();
    expect(canvas.hasAttribute('aria-label')).toBe(false);
  });
});
