// @vitest-environment jsdom
import { Chart } from 'chart.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildChartData,
  describeTopWords,
  destroyChart,
  formatOccurrences,
  renderChart,
  themeColor,
} from './chart';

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

describe('themeColor', () => {
  it('lê a cor da variável CSS do tema', () => {
    document.documentElement.style.setProperty('--chart-bar', '#5b8def');
    expect(themeColor('--chart-bar', '#1a56db')).toBe('#5b8def');
    document.documentElement.style.removeProperty('--chart-bar');
  });

  it('usa a cor padrão quando a variável não existe', () => {
    expect(themeColor('--nao-existe', '#1a56db')).toBe('#1a56db');
  });
});

describe('formatOccurrences', () => {
  it('usa singular para 1 e plural para os demais', () => {
    expect(formatOccurrences(1)).toBe('1 ocorrência');
    expect(formatOccurrences(2)).toBe('2 ocorrências');
    expect(formatOccurrences(0)).toBe('0 ocorrências');
  });
});

describe('describeTopWords', () => {
  it('descreve o gráfico em texto para leitores de tela', () => {
    expect(describeTopWords('Gráfico de colunas', words(3, 1), 10)).toBe(
      'Gráfico de colunas das 2 palavras mais frequentes: ' +
        'p1, 3 ocorrências; p2, 1 ocorrência.',
    );
  });

  it('usa singular quando há uma só palavra', () => {
    expect(describeTopWords('Nuvem de palavras', words(2), 10)).toBe(
      'Nuvem de palavras da palavra mais frequente: p1, 2 ocorrências.',
    );
  });

  it('descreve só as palavras mostradas', () => {
    expect(describeTopWords('Gráfico', words(3, 2, 1), 2)).toContain(
      'das 2 palavras mais frequentes',
    );
  });
});

describe('buildChartData', () => {
  it('usa só as topN palavras mais frequentes, na ordem recebida', () => {
    const data = buildChartData(words(5, 4, 3, 2, 1), 3);
    expect(data.labels).toEqual(['p1', 'p2', 'p3']);
    expect(data.values).toEqual([5, 4, 3]);
  });

  it('usa todas as palavras quando há menos que topN', () => {
    const data = buildChartData(words(3, 1), 25);
    expect(data.labels).toEqual(['p1', 'p2']);
    expect(data.values).toEqual([3, 1]);
  });

  it('aceita 50 palavras', () => {
    const counts = Array.from({ length: 60 }, (_, index) => 60 - index);
    expect(buildChartData(words(...counts), 50).labels).toHaveLength(50);
  });

  it('retorna dados vazios quando não há palavras', () => {
    const data = buildChartData([], 10);
    expect(data.labels).toEqual([]);
    expect(data.values).toEqual([]);
  });
});

describe('renderChart / destroyChart', () => {
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    canvas = document.createElement('canvas');
  });

  it('cria o gráfico e descreve o conteúdo', () => {
    renderChart(canvas, words(2, 1), 10);

    expect(Chart.getChart(canvas)).toBeDefined();
    expect(canvas.getAttribute('aria-label')).toBe(
      buildChartData(words(2, 1), 10).description,
    );
  });

  it('destrói o gráfico anterior antes de criar outro', () => {
    renderChart(canvas, words(2), 10);
    const first = Chart.getChart(canvas);

    renderChart(canvas, words(5), 10);

    expect(first?.destroy).toHaveBeenCalledOnce();
    expect(Chart.getChart(canvas)).not.toBe(first);
  });

  it('não cria gráfico quando não há palavras', () => {
    renderChart(canvas, words(2), 10);
    renderChart(canvas, [], 10);

    expect(Chart.getChart(canvas)).toBeUndefined();
    expect(canvas.hasAttribute('aria-label')).toBe(false);
  });

  it('destroyChart remove o gráfico e a descrição', () => {
    renderChart(canvas, words(2), 10);
    destroyChart(canvas);

    expect(Chart.getChart(canvas)).toBeUndefined();
    expect(canvas.hasAttribute('aria-label')).toBe(false);
  });
});
