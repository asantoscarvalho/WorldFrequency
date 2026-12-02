// @vitest-environment jsdom
import WordCloud from 'wordcloud';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  WORD_PADDING,
  buildCloudList,
  clearWordCloud,
  cloudColor,
  cloudPalette,
  cloudSizes,
  disableWordPadding,
  enableWordPadding,
  renderWordCloud,
} from './wordCloud';

// O jsdom não desenha em <canvas>; a biblioteca falsa só registra as chamadas.
vi.mock('wordcloud', () => ({
  default: Object.assign(vi.fn(), { isSupported: true, stop: vi.fn() }),
}));
const wordCloudMock = vi.mocked(WordCloud);

const SIZES = { minFont: 10, maxFont: 50 };

function words(...counts: number[]): { word: string; count: number }[] {
  return counts.map((count, index) => ({ word: `p${index + 1}`, count }));
}

describe('cloudSizes', () => {
  it('usa fontes maiores em áreas maiores', () => {
    const small = cloudSizes(300, 250);
    const large = cloudSizes(800, 400);
    expect(large.maxFont).toBeGreaterThan(small.maxFont);
  });

  it('nunca usa fontes menores que 12 px', () => {
    expect(cloudSizes(50, 50).minFont).toBeGreaterThanOrEqual(12);
    expect(cloudSizes(50, 50).maxFont).toBeGreaterThanOrEqual(16);
  });
});

describe('buildCloudList', () => {
  it('dá a maior fonte à mais frequente e a menor à menos frequente', () => {
    expect(buildCloudList(words(9, 1), 10, SIZES)).toEqual([
      ['p1', 50, 9],
      ['p2', 10, 1],
    ]);
  });

  it('usa a raiz da frequência, para a área ficar proporcional', () => {
    // (5 - 1) / (17 - 1) = 0,25 -> raiz 0,5 -> metade do intervalo.
    const [, middle] = buildCloudList(words(17, 5, 1), 10, SIZES);
    expect(middle?.[1]).toBe(30);
  });

  it('usa tamanho médio quando todas têm a mesma frequência', () => {
    expect(buildCloudList(words(3, 3), 10, SIZES)).toEqual([
      ['p1', 30, 3],
      ['p2', 30, 3],
    ]);
  });

  it('usa só as topN primeiras palavras', () => {
    expect(buildCloudList(words(5, 4, 3, 2, 1), 2, SIZES)).toHaveLength(2);
  });

  it('devolve lista vazia sem palavras', () => {
    expect(buildCloudList([], 10, SIZES)).toEqual([]);
  });
});

describe('cloudColor', () => {
  it('escurece o azul conforme o tamanho (frequência)', () => {
    expect(cloudColor(10, SIZES)).toBe('#2563eb');
    expect(cloudColor(30, SIZES)).toBe('#1543a8');
    expect(cloudColor(50, SIZES)).toBe('#0b2e7a');
  });

  it('usa a paleta do tema escuro quando recebida', () => {
    const dark = ['#5b8def', '#8fb4ff', '#d6e4ff'] as const;
    expect(cloudColor(10, SIZES, dark)).toBe('#5b8def');
    expect(cloudColor(50, SIZES, dark)).toBe('#d6e4ff');
  });
});

describe('cloudPalette', () => {
  it('lê as cores do tema e usa as claras como padrão', () => {
    expect(cloudPalette()).toEqual(['#2563eb', '#1543a8', '#0b2e7a']);
    document.documentElement.style.setProperty('--cloud-high', '#d6e4ff');
    expect(cloudPalette()[2]).toBe('#d6e4ff');
    document.documentElement.style.removeProperty('--cloud-high');
  });
});

describe('renderWordCloud', () => {
  let canvas: HTMLCanvasElement;
  let tooltip: HTMLDivElement;

  beforeEach(() => {
    wordCloudMock.mockClear();
    canvas = document.createElement('canvas');
    // O jsdom não calcula layout: simula um canvas de 600 x 300.
    Object.defineProperty(canvas, 'clientWidth', { value: 600 });
    Object.defineProperty(canvas, 'clientHeight', { value: 300 });
    tooltip = document.createElement('div');
    tooltip.hidden = true;
  });

  function lastOptions(): WordCloud.Options {
    const options = wordCloudMock.mock.lastCall?.[1];
    if (!options) {
      throw new Error('WordCloud não foi chamado');
    }
    return options;
  }

  it('desenha as palavras e descreve a nuvem para leitores de tela', () => {
    renderWordCloud(canvas, tooltip, words(3, 1), 10);

    expect(wordCloudMock).toHaveBeenCalledOnce();
    expect(lastOptions().list?.map(([word]) => word)).toEqual(['p1', 'p2']);
    expect(canvas.getAttribute('aria-label')).toBe(
      'Nuvem de palavras das 2 palavras mais frequentes: ' +
        'p1, 3 ocorrências; p2, 1 ocorrência.',
    );
  });

  it('ajusta o canvas à densidade da tela', () => {
    vi.stubGlobal('devicePixelRatio', 2);
    renderWordCloud(canvas, tooltip, words(3, 1), 10);
    vi.unstubAllGlobals();

    expect(canvas.width).toBe(1200);
    expect(canvas.height).toBe(600);
    const sizes = cloudSizes(600, 300);
    expect(lastOptions().list?.[0]?.[1]).toBe(Math.round(sizes.maxFont) * 2);
  });

  it('não desenha sem palavras ou com o canvas escondido', () => {
    renderWordCloud(canvas, tooltip, [], 10);
    const hidden = document.createElement('canvas');
    renderWordCloud(hidden, tooltip, words(1), 10);

    expect(wordCloudMock).not.toHaveBeenCalled();
  });

  it('mostra a contagem ao passar o mouse e esconde ao sair', () => {
    renderWordCloud(canvas, tooltip, words(5), 10);
    const hover = lastOptions().hover;
    const event = new MouseEvent('mousemove');

    hover?.(['p1', 50, 5], { x: 0, y: 0, w: 10, h: 10 }, event);
    expect(tooltip.hidden).toBe(false);
    expect(tooltip.textContent).toBe('p1: 5 ocorrências');

    canvas.dispatchEvent(new MouseEvent('mouseleave'));
    expect(tooltip.hidden).toBe(true);
  });

  it('clearWordCloud interrompe o desenho e remove a descrição', () => {
    renderWordCloud(canvas, tooltip, words(5), 10);
    clearWordCloud(canvas, tooltip);

    expect(WordCloud.stop).toHaveBeenCalled();
    expect(canvas.hasAttribute('aria-label')).toBe(false);
    expect(tooltip.hidden).toBe(true);
  });
});

describe('enableWordPadding', () => {
  // Contexto de canvas falso: o jsdom não desenha.
  class FakeContext {
    fillStyle = '#000000';
    font = '600 40px system-ui, sans-serif';
    lineWidth = 1;
    lineJoin = 'miter';
    strokeStyle = '';
    strokeText = vi.fn();
    save = vi.fn();
    restore = vi.fn();
    constructor(readonly canvas: HTMLCanvasElement) {}
    // Original "vazio"; o ajuste é instalado no lugar dele.
    fillText(...args: [string, number, number, number?]): void {
      void args;
    }
  }
  const originalFillText = FakeContext.prototype.fillText;
  let cloud: HTMLCanvasElement;

  beforeEach(() => {
    vi.stubGlobal('CanvasRenderingContext2D', FakeContext);
    cloud = document.createElement('canvas');
    enableWordPadding(cloud);
  });

  afterEach(() => {
    disableWordPadding();
    vi.unstubAllGlobals();
  });

  it('engrossa o traço da medição, proporcional à fonte', () => {
    const measuring = new FakeContext(document.createElement('canvas'));
    measuring.fillText('gato', 1, 2);

    expect(measuring.strokeText).toHaveBeenCalledWith('gato', 1, 2);
    expect(measuring.lineWidth).toBe(40 * WORD_PADDING);
  });

  it('não altera o desenho visível da nuvem', () => {
    const visible = new FakeContext(cloud);
    visible.fillText('gato', 0, 0);
    expect(visible.strokeText).not.toHaveBeenCalled();
  });

  it('não altera texto colorido de outros canvas', () => {
    const other = new FakeContext(document.createElement('canvas'));
    other.fillStyle = '#1f2328';
    other.fillText('eixo', 0, 0);
    expect(other.strokeText).not.toHaveBeenCalled();
  });

  it('desfaz o ajuste quando a nuvem termina', () => {
    cloud.dispatchEvent(new Event('wordcloudstop'));
    expect(FakeContext.prototype.fillText).toBe(originalFillText);
  });

  it('desfaz o ajuste ao limpar a nuvem', () => {
    clearWordCloud(cloud, document.createElement('div'));
    expect(FakeContext.prototype.fillText).toBe(originalFillText);
  });
});
