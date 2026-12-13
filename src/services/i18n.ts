import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import my from '@/locales/my.json';
import en from '@/locales/en.json';

const i18n = createInstance();

// All resources ship in the bundle: no detector, backend, or network requests.
void i18n.use(initReactI18next).init({
  resources: { my: { translation: my }, en: { translation: en } },
  lng: 'my', fallbackLng: 'my', supportedLngs: ['my', 'en'],
  initAsync: false,
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});
export default i18n;
