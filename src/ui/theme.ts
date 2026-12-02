export type ThemePreference = 'system' | 'light' | 'dark';
export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

// Mesma regra do script no <head> do index.html, que aplica o tema antes de
// a página aparecer.
export function resolveTheme(
  preference: ThemePreference,
  systemDark: boolean,
): Theme {
  if (preference === 'system') {
    return systemDark ? 'dark' : 'light';
  }
  return preference;
}

export function parsePreference(value: unknown): ThemePreference {
  return value === 'light' || value === 'dark' ? value : 'system';
}

// Seletor "Tema": guarda a escolha no navegador e, em "Automático", acompanha
// o tema do sistema. Chama onChange quando o tema da página muda.
export function setupTheme(
  select: HTMLSelectElement,
  onChange: (theme: Theme) => void,
): void {
  const media =
    typeof window.matchMedia === 'function'
      ? window.matchMedia(DARK_QUERY)
      : null;
  let preference = parsePreference(readStoredPreference());
  select.value = preference;

  const apply = (): void => {
    const theme = resolveTheme(preference, media?.matches ?? false);
    const root = document.documentElement;
    if (root.dataset.theme !== theme) {
      root.dataset.theme = theme;
      onChange(theme);
    }
  };

  select.addEventListener('change', () => {
    preference = parsePreference(select.value);
    storePreference(preference);
    apply();
  });
  media?.addEventListener('change', apply);
  apply();
}

// O localStorage pode estar bloqueado (navegação privada): sem ele, o tema
// só não fica salvo.
function readStoredPreference(): string | null {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

function storePreference(preference: ThemePreference): void {
  try {
    if (preference === 'system') {
      localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      localStorage.setItem(THEME_STORAGE_KEY, preference);
    }
  } catch {
    // Sem armazenamento disponível; a escolha vale só nesta visita.
  }
}
