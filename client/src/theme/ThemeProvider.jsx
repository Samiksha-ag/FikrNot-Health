import { useCallback, useEffect, useMemo, useState } from 'react';
import ThemeContext from './ThemeContext';

// Same key as the small script in index.html, which sets the theme before React loads
// (so a dark-mode user never sees a white flash).
const STORAGE_KEY = 'fikrnot_theme';

// The script in index.html has already put "dark" on <html> if needed; start from that
const getInitialTheme = () => (document.documentElement.classList.contains('dark') ? 'dark' : 'light');

export default function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);

  // Tailwind's dark: classes switch on when <html> has the "dark" class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // The user's own choice wins over the phone's setting from now on
  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
