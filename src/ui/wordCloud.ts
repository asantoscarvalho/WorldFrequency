import WordCloud from 'wordcloud';
import type { WordCount } from '../types';
import { describeTopWords, formatOccurrences, themeColor } from './chart';

// Um só tom de azul, do menos para o mais frequente. Todos com contraste de
// pelo menos 5:1 sobre o branco, para palavras pequenas continuarem legíveis.
// No tema escuro (variáveis --cloud-* em styles.css), as mais frequentes
// ficam mais claras, isto é, com mais destaque sobre o fundo escuro.
export type CloudPalette = readonly [low: string, mid: string, high: string];
export const LIGHT_CLOUD_PALETTE: CloudPalette = [
  '#2563eb',
  '#1543a8',
  '#0b2e7a',
];

export function cloudPalette(): CloudPalette {
  const [low, mid, high] = LIGHT_CLOUD_PALETTE;
  return [
    themeColor('--cloud-low', low),
    themeColor('--cloud-mid', mid),
    themeColor('--cloud-high', high),
  ];
}

// [palavra, tamanho da fonte em px, ocorrências]
export type CloudEntry = [word: string, fontSize: number, count: number];

export interface CloudSizes {
  minFont: number;
  maxFont: number;
}

// Tamanhos de fonte proporcionais ao espaço disponível (em px de CSS).
export function cloudSizes(width: number, height: number): CloudSizes {
  const maxFont = Math.max(16, Math.min(width / 6, height / 3.5));
  return { minFont: Math.max(14, maxFont / 4), maxFont };
}

// A área de uma palavra cresce com o quadrado da fonte; por isso a fonte
// segue a raiz da frequência, e a área fica proporcional a ela.
export function buildCloudList(
  rows: WordCount[],
  topN: number,
  sizes: CloudSizes,
): CloudEntry[] {
  const top = rows.slice(0, topN);
  const counts = top.map(({ count }) => count);
  const max = Math.max(...counts);
  const min = Math.min(...counts);

  return top.map(({ word, count }) => {
    const share = max === min ? 0.5 : Math.sqrt((count - min) / (max - min));
    const fontSize = sizes.minFont + share * (sizes.maxFont - sizes.minFont);
    return [word, Math.round(fontSize), count];
  });
}

export function cloudColor(
  fontSize: number,
  sizes: CloudSizes,
  palette: CloudPalette = LIGHT_CLOUD_PALETTE,
): string {
  const range = sizes.maxFont - sizes.minFont;
  const share = range === 0 ? 1 : (fontSize - sizes.minFont) / range;
  const index = share >= 2 / 3 ? 2 : share >= 1 / 3 ? 1 : 0;
  return palette[index];
}

// Desenha a nuvem com as topN palavras. O canvas precisa estar visível.
export function renderWordCloud(
  canvas: HTMLCanvasElement,
  tooltip: HTMLElement,
  rows: WordCount[],
  topN: number,
): void {
  clearWordCloud(canvas, tooltip);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (rows.length === 0 || width === 0 || !WordCloud.isSupported) {
    return;
  }

  // Em telas de alta densidade, desenha com mais pixels para não borrar.
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);

  const sizes = cloudSizes(width, height);
  const palette = cloudPalette();
  const list = buildCloudList(rows, topN, sizes).map(
    ([word, fontSize, count]): CloudEntry => [word, fontSize * ratio, count],
  );
  canvas.setAttribute(
    'aria-label',
    describeTopWords('Nuvem de palavras', rows, topN),
  );
  canvas.onmouseleave = () => {
    tooltip.hidden = true;
  };

  enableWordPadding(canvas);
  WordCloud(canvas, {
    list,
    weightFactor: 1,
    fontFamily: 'system-ui, sans-serif',
    fontWeight: 600,
    color: (_word, weight) =>
      cloudColor(Number(weight) / ratio, sizes, palette),
    backgroundColor: themeColor('--color-bg', '#ffffff'),
    // Espaço mínimo entre palavras (px), para não ficarem coladas.
    gridSize: Math.round(10 * ratio),
    // Tudo na horizontal: palavras giradas são mais difíceis de ler.
    rotateRatio: 0,
    shrinkToFit: true,
    drawOutOfBound: false,
    hover: (item, _dimension, event) => {
      showTooltip(tooltip, item, event);
    },
  });
}

export function clearWordCloud(
  canvas: HTMLCanvasElement,
  tooltip: HTMLElement,
): void {
  if (WordCloud.isSupported) {
    WordCloud.stop();
  }
  disableWordPadding();
  // Redefinir a largura (mesmo com o mesmo valor) apaga o canvas.
  const { width } = canvas;
  canvas.width = width;
  canvas.removeAttribute('aria-label');
  tooltip.hidden = true;
}

// Folga entre as palavras.
// A wordcloud2 mede cada palavra desenhando-a em preto num canvas auxiliar e
// marca as células da grade que têm algum pixel. Palavras em células vizinhas
// podem ficar coladas ("dormiusilêncio"), e a biblioteca não tem opção de
// margem. Enquanto a nuvem é calculada, a medição ganha um contorno grosso:
// a palavra passa a ocupar uma margem extra na grade, mas o desenho visível
// (no canvas da nuvem, em azul) continua no tamanho normal.
export const WORD_PADDING = 0.2; // espessura do contorno / tamanho da fonte

let restoreFillText: (() => void) | null = null;

export function enableWordPadding(cloud: HTMLCanvasElement): void {
  disableWordPadding();
  if (typeof CanvasRenderingContext2D === 'undefined') {
    return;
  }
  const prototype = CanvasRenderingContext2D.prototype;
  const original = prototype.fillText;

  prototype.fillText = function (text, x, y, maxWidth) {
    if (maxWidth === undefined) {
      original.call(this, text, x, y);
    } else {
      original.call(this, text, x, y, maxWidth);
    }
    // Só a medição: texto preto fora do canvas da nuvem.
    if (this.canvas === cloud || this.fillStyle !== '#000000') {
      return;
    }
    const fontSize = Number(/([\d.]+)px/.exec(this.font)?.[1] ?? 0);
    this.save();
    this.lineWidth = fontSize * WORD_PADDING;
    this.lineJoin = 'round';
    this.strokeStyle = '#000000';
    this.strokeText(text, x, y);
    this.restore();
  };

  restoreFillText = () => {
    prototype.fillText = original;
    restoreFillText = null;
  };
  cloud.addEventListener('wordcloudstop', disableWordPadding, { once: true });
  cloud.addEventListener('wordcloudabort', disableWordPadding, { once: true });
}

export function disableWordPadding(): void {
  restoreFillText?.();
}

// Ao passar o mouse: "gato: 5 ocorrências" perto do cursor.
function showTooltip(
  tooltip: HTMLElement,
  item: WordCloud.ListEntry | undefined,
  event: MouseEvent,
): void {
  if (!item) {
    tooltip.hidden = true;
    return;
  }
  const [word, , count] = item;
  tooltip.textContent = `${word}: ${formatOccurrences(Number(count))}`;
  tooltip.style.left = `${event.offsetX + 12}px`;
  tooltip.style.top = `${event.offsetY + 12}px`;
  tooltip.hidden = false;
}
