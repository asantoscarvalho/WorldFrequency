import type { WordCount } from '../types';
import { destroyChart, renderChart } from './chart';
import { clearWordCloud, renderWordCloud } from './wordCloud';

export type ChartView = 'columns' | 'cloud';

const VIEWS: readonly ChartView[] = ['columns', 'cloud'];

export interface ChartsElements {
  figure: HTMLElement;
  caption: HTMLElement;
  topN: HTMLSelectElement;
  tabs: Record<ChartView, HTMLButtonElement>;
  panels: Record<ChartView, HTMLElement>;
  columnsCanvas: HTMLCanvasElement;
  cloudCanvas: HTMLCanvasElement;
  cloudTooltip: HTMLElement;
}

export interface Charts {
  update(rows: WordCount[]): void;
  // Redesenha com as cores atuais (ex.: depois de trocar o tema).
  refresh(): void;
}

export function chartCaption(shown: number): string {
  return shown === 1
    ? 'A palavra mais frequente'
    : `As ${shown} palavras mais frequentes`;
}

// Abas "Colunas" / "Nuvem de palavras" e o seletor de quantas palavras
// mostrar. Só a aba ativa é desenhada.
export function setupCharts(elements: ChartsElements): Charts {
  const { figure, caption, tabs, panels, columnsCanvas, cloudCanvas } =
    elements;
  let rows: WordCount[] = [];
  let view: ChartView = 'columns';
  let cloudWidth = 0;

  const topN = (): number => Number(elements.topN.value) || 10;

  const drawActive = (): void => {
    if (view === 'columns') {
      renderChart(columnsCanvas, rows, topN());
    } else {
      cloudWidth = panels.cloud.clientWidth;
      renderWordCloud(cloudCanvas, elements.cloudTooltip, rows, topN());
    }
  };

  const render = (): void => {
    for (const name of VIEWS) {
      const active = name === view;
      tabs[name].setAttribute('aria-selected', String(active));
      tabs[name].tabIndex = active ? 0 : -1;
      panels[name].hidden = !active;
    }
    destroyChart(columnsCanvas);
    clearWordCloud(cloudCanvas, elements.cloudTooltip);

    figure.hidden = rows.length === 0;
    if (rows.length === 0) {
      return;
    }
    caption.textContent = chartCaption(Math.min(topN(), rows.length));
    drawActive();
  };

  const select = (next: ChartView): void => {
    if (next !== view) {
      view = next;
      render();
    }
  };

  // Padrão de abas acessível: clique, setas, Home e End.
  for (const name of VIEWS) {
    tabs[name].addEventListener('click', () => select(name));
    tabs[name].addEventListener('keydown', (event) => {
      const index = VIEWS.indexOf(name);
      const last = VIEWS.length - 1;
      const target =
        event.key === 'ArrowRight'
          ? VIEWS[index === last ? 0 : index + 1]
          : event.key === 'ArrowLeft'
            ? VIEWS[index === 0 ? last : index - 1]
            : event.key === 'Home'
              ? VIEWS[0]
              : event.key === 'End'
                ? VIEWS[last]
                : undefined;
      if (target) {
        event.preventDefault();
        select(target);
        tabs[target].focus();
      }
    });
  }
  elements.topN.addEventListener('change', render);

  // O canvas da nuvem não se adapta sozinho: redesenha quando a largura muda.
  if (typeof ResizeObserver !== 'undefined') {
    let timer: ReturnType<typeof setTimeout> | undefined;
    new ResizeObserver(() => {
      const width = panels.cloud.clientWidth;
      if (view !== 'cloud' || rows.length === 0 || width === cloudWidth) {
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(drawActive, 200);
    }).observe(panels.cloud);
  }

  render();
  return {
    update(next) {
      rows = next;
      render();
    },
    refresh: render,
  };
}
