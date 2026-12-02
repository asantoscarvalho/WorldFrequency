// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  THEME_STORAGE_KEY,
  parsePreference,
  resolveTheme,
  setupTheme,
} from './theme';

describe('resolveTheme', () => {
  it('em "Automático", segue o sistema', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
  });

  it('uma escolha explícita vale mais que o sistema', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});

describe('parsePreference', () => {
  it('aceita claro e escuro; o resto vira "Automático"', () => {
    expect(parsePreference('light')).toBe('light');
    expect(parsePreference('dark')).toBe('dark');
    expect(parsePreference('system')).toBe('system');
    expect(parsePreference(null)).toBe('system');
    expect(parsePreference('roxo')).toBe('system');
  });
});

describe('setupTheme', () => {
  // Simula a preferência do sistema (o jsdom não tem matchMedia).
  let systemDark: boolean;
  let systemListener: (() => void) | undefined;
  let select: HTMLSelectElement;

  const changeSystem = (dark: boolean): void => {
    systemDark = dark;
    systemListener?.();
  };
  const choose = (value: string): void => {
    select.value = value;
    select.dispatchEvent(new Event('change'));
  };
  const pageTheme = (): string | undefined =>
    document.documentElement.dataset.theme;

  beforeEach(() => {
    systemDark = false;
    systemListener = undefined;
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return systemDark;
      },
      addEventListener: (_type: string, listener: () => void) => {
        systemListener = listener;
      },
    }));
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    document.body.innerHTML = `
      <select id="theme">
        <option value="system">Automático</option>
        <option value="light">Claro</option>
        <option value="dark">Escuro</option>
      </select>`;
    select = document.getElementById('theme') as HTMLSelectElement;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('começa em "Automático" e segue o sistema', () => {
    systemDark = true;
    setupTheme(select, () => {});

    expect(select.value).toBe('system');
    expect(pageTheme()).toBe('dark');
  });

  it('acompanha a troca de tema do sistema em "Automático"', () => {
    const onChange = vi.fn();
    setupTheme(select, onChange);

    changeSystem(true);

    expect(pageTheme()).toBe('dark');
    expect(onChange).toHaveBeenLastCalledWith('dark');
  });

  it('aplica e guarda a escolha do usuário', () => {
    const onChange = vi.fn();
    setupTheme(select, onChange);

    choose('dark');

    expect(pageTheme()).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(onChange).toHaveBeenLastCalledWith('dark');
  });

  it('ignora o sistema quando há uma escolha explícita', () => {
    setupTheme(select, () => {});
    choose('light');

    changeSystem(true);

    expect(pageTheme()).toBe('light');
  });

  it('lembra a escolha na próxima visita', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    setupTheme(select, () => {});

    expect(select.value).toBe('dark');
    expect(pageTheme()).toBe('dark');
  });

  it('voltar para "Automático" apaga a escolha guardada', () => {
    setupTheme(select, () => {});
    choose('dark');
    choose('system');

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(pageTheme()).toBe('light');
  });

  it('não avisa quando o tema já estava aplicado', () => {
    // O script do <head> já aplicou o tema antes do main.ts.
    document.documentElement.dataset.theme = 'light';
    const onChange = vi.fn();
    setupTheme(select, onChange);

    expect(onChange).not.toHaveBeenCalled();
  });

  it('funciona mesmo com o armazenamento bloqueado', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    setupTheme(select, () => {});

    expect(() => choose('dark')).not.toThrow();
    expect(pageTheme()).toBe('dark');
    vi.restoreAllMocks();
  });
});
