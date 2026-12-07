import { createContext } from 'react';

// Holds: language, setLanguage(), t()
// Provided by <LanguageProvider> and read with useLanguage()
const LanguageContext = createContext(null);

export default LanguageContext;
