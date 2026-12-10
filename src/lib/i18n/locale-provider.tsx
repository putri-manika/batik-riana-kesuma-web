import {useEffect, useMemo, useState, type ReactNode} from 'react';
import {LocaleContext, type LocaleValue} from './locale-context';
import {applyLocale, readStoredLocale, storeLocale, type Locale} from './locale';
import {messages, type MessageKey} from './messages';

export function LocaleProvider({children}: {children: ReactNode}) {
  const [locale, setLocale] = useState<Locale>(readStoredLocale);

  useEffect(() => {
    applyLocale(locale);
    storeLocale(locale);
  }, [locale]);

  const value = useMemo<LocaleValue>(() => ({
    locale,
    setLocale,
    toggleLocale: () => setLocale(l => (l === 'id' ? 'en' : 'id')),
    t: (key: MessageKey, vars) =>
      Object.entries(vars ?? {}).reduce(
        (text, [name, v]) => text.replaceAll(`{${name}}`, String(v)),
        messages[locale][key] as string,
      ),
  }), [locale]);

  return <LocaleContext value={value}>{children}</LocaleContext>;
}