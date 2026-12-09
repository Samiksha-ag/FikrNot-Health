import { createContext } from 'react';

// Holds: theme ('light' | 'dark'), toggleTheme()
// Provided by <ThemeProvider> and read with useTheme()
const ThemeContext = createContext(null);

export default ThemeContext;
