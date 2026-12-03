import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const KEY = 'omk-theme';
const ThemeContext = createContext({ theme: 'light', toggleTheme: () => {} });

const initialTheme = () => {
  const attr = document.documentElement.getAttribute('data-theme');
  return attr === 'dark' ? 'dark' : 'light'; // set before paint by the inline script in index.html
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(initialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-bs-theme', theme); // keeps Bootstrap components in sync
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* private mode: ignore */
    }
  }, [theme]);

  const toggleTheme = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), []);
  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
