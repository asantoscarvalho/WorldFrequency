// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { destroyChart, renderChart } from './chart';
import { chartCaption, setupCharts, type Charts } from './charts';
import { clearWordCloud, renderWordCloud } from './wordCloud';

// Cada gráfico tem seus próprios testes; aqui só importa qual é desenhado.
vi.mock('./chart', () => ({ renderChart: vi.fn(), destroyChart: vi.fn() }));
vi.mock('./wordCloud', () => ({
  renderWordCloud: vi.fn(),
  clearWordCloud: vi.fn(),
}));

const ROWS = [
  { word: 'gato', count: 3 },
  { word: 'rato', count: 1 },
];

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`#${id} não encontrado`);
  }
  return element as T;
}

describe('chartCaption', () => {
  it('usa singular e plural', () => {
    expect(chartCaption(1)).toBe('A palavra mais frequente');
    expect(chartCaption(25)).toBe('As 25 palavras mais frequentes');
  });
});

describe('setupCharts', () => {
  let charts: Charts;
  const tab = (name: string): HTMLButtonElement => byId(`tab-${name}`);
  const panel = (name: string): HTMLDivElement => byId(`panel-${name}`);

  beforeEach(() => {
    vi.clearAllMocks();
    // Estrutura fixa do teste, não conteúdo do usuário.
    document.body.innerHTML = `
      <figure id="figure" hidden>
        <figcaption id="caption"></figcaption>
        <button id="tab-columns" role="tab">Colunas</button>
        <button id="tab-cloud" role="tab">Nuvem</button>
        <select id="top-n">
          <option value="10">10</option>
          <option value="25" selected>25</option>
          <option value="50">50</option>
        </select>
        <div id="panel-columns"><canvas id="columns"></canvas></div>
        <div id="panel-cloud"><canvas id="cloud"></canvas><div id="tooltip"></div></div>
      </figure>`;
    charts = setupCharts({
      figure: byId('figure'),
      caption: byId('caption'),
      topN: byId('top-n'),
      tabs: { columns: tab('columns'), cloud: tab('cloud') },
      panels: { columns: panel('columns'), cloud: panel('cloud') },
      columnsCanvas: byId('columns'),
      cloudCanvas: byId('cloud'),
      cloudTooltip: byId('tooltip'),
    });
  });

  it('começa escondido, na aba de colunas', () => {
    expect(byId('figure').hidden).toBe(true);
    expect(tab('columns').getAttribute('aria-selected')).toBe('true');
    expect(tab('cloud').getAttribute('aria-selected')).toBe('false');
    expect(tab('cloud').tabIndex).toBe(-1);
    expect(panel('cloud').hidden).toBe(true);
  });

  it('mostra o gráfico de colunas com o número de palavras escolhido', () => {
    charts.update(ROWS);

    expect(byId('figure').hidden).toBe(false);
    expect(byId('caption').textContent).toBe('As 2 palavras mais frequentes');
    expect(renderChart).toHaveBeenLastCalledWith(byId('columns'), ROWS, 25);
    expect(renderWordCloud).not.toHaveBeenCalled();
  });

  it('troca para a nuvem ao clicar na aba', () => {
    charts.update(ROWS);
    tab('cloud').click();

    expect(tab('cloud').getAttribute('aria-selected')).toBe('true');
    expect(tab('cloud').tabIndex).toBe(0);
    expect(tab('columns').tabIndex).toBe(-1);
    expect(panel('cloud').hidden).toBe(false);
    expect(panel('columns').hidden).toBe(true);
    expect(destroyChart).toHaveBeenCalled();
    expect(renderWordCloud).toHaveBeenLastCalledWith(
      byId('cloud'),
      byId('tooltip'),
      ROWS,
      25,
    );
  });

  it('navega entre as abas com as setas, Home e End', () => {
    charts.update(ROWS);
    const press = (key: string): void => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true }),
      );
    };
    tab('columns').focus();

    press('ArrowRight');
    expect(document.activeElement).toBe(tab('cloud'));
    expect(panel('cloud').hidden).toBe(false);

    press('ArrowRight'); // volta ao início
    expect(document.activeElement).toBe(tab('columns'));

    press('End');
    expect(document.activeElement).toBe(tab('cloud'));

    press('Home');
    expect(document.activeElement).toBe(tab('columns'));
    expect(panel('columns').hidden).toBe(false);
  });

  it('redesenha ao mudar o número de palavras', () => {
    charts.update(ROWS);
    const select = byId<HTMLSelectElement>('top-n');
    select.value = '10';
    select.dispatchEvent(new Event('change'));

    expect(renderChart).toHaveBeenLastCalledWith(byId('columns'), ROWS, 10);
  });

  it('refresh redesenha a aba ativa com os mesmos dados', () => {
    charts.update(ROWS);
    tab('cloud').click();
    vi.mocked(renderWordCloud).mockClear();

    charts.refresh();

    expect(renderWordCloud).toHaveBeenCalledWith(
      byId('cloud'),
      byId('tooltip'),
      ROWS,
      25,
    );
  });

  it('esconde e limpa os gráficos quando não há palavras', () => {
    charts.update(ROWS);
    charts.update([]);

    expect(byId('figure').hidden).toBe(true);
    expect(destroyChart).toHaveBeenCalled();
    expect(clearWordCloud).toHaveBeenCalled();
    expect(renderChart).toHaveBeenCalledTimes(1);
  });
});
