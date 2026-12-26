import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

/**
 * Independent Studio Light/Dark theme (polish pass).
 *
 * Scoped strictly to the Studio shell: the provider stamps
 * `data-st-theme` on `.studio-shell` and the scoped stylesheet maps
 * that attribute to `--st-*` token overrides. It never touches the
 * main site's root theme attributes, datasets, or seasonal state, and
 * the coloring sheet itself stays on the white `--st-sheet` ground in
 * both modes. The choice persists under the Studio-scoped
 * `localStorage` key below; no storage-persistence upgrade is ever
 * requested for it (or for saves — see engine/storage.ts).
 */

export const STUDIO_THEME_STORAGE_KEY = 'nocharge.studio.theme';

export type StudioThemeMode = 'light' | 'dark';

interface StudioThemeValue {
  readonly theme: StudioThemeMode;
  readonly toggleTheme: () => void;
}

const StudioThemeContext = createContext<StudioThemeValue>({
  theme: 'light',
  toggleTheme: () => undefined,
});

function readStoredTheme(): StudioThemeMode | null {
  try {
    const raw = window.localStorage.getItem(STUDIO_THEME_STORAGE_KEY);
    return raw === 'dark' || raw === 'light' ? raw : null;
  } catch {
    return null;
  }
}

export function StudioThemeProvider({ children }: { children: ReactNode }) {
  // Start at 'light' so prerendered HTML and the first client render
  // agree; the stored choice is applied right after mount.
  const [theme, setTheme] = useState<StudioThemeMode>('light');

  useEffect(() => {
    const stored = readStoredTheme();
    if (stored) setTheme(stored);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((previous) => {
      const next: StudioThemeMode = previous === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(STUDIO_THEME_STORAGE_KEY, next);
      } catch {
        // Theme persistence is a convenience; failure is invisible.
      }
      return next;
    });
  }, []);

  return (
    <StudioThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </StudioThemeContext.Provider>
  );
}

export function useStudioTheme(): StudioThemeValue {
  return useContext(StudioThemeContext);
}
