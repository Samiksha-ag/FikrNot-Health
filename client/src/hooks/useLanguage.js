import { useContext } from 'react';
import LanguageContext from '../i18n/LanguageContext';

// Usage in any component:  const { t, language, setLanguage } = useLanguage();
export default function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside <LanguageProvider>');
  return context;
}
