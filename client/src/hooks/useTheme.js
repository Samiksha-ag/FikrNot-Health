import { useContext } from 'react';
import ThemeContext from '../theme/ThemeContext';

// Usage in any component:  const { theme, toggleTheme } = useTheme();
export default function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>');
  return context;
}
