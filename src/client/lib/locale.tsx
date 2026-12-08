import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type Locale = "en" | "zh-CN";

const STORAGE_KEY = "openseo:locale";

function isLocale(value: string | null): value is Locale {
  return value === "en" || value === "zh-CN";
}

function browserLocale(): Locale {
  return navigator.language.toLowerCase().split("-")[0] === "zh"
    ? "zh-CN"
    : "en";
}

function readLocale(): Locale {
  if (typeof window === "undefined") return "en";

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // Storage can be unavailable in restricted browsers.
  }

  return browserLocale();
}

const LocaleContext = createContext<{
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (english: string, chinese: string) => string;
}>({
  locale: "en",
  setLocale: () => {},
  t: (english) => english,
});

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setCurrentLocale] = useState(readLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    function updateFromStorage(event: StorageEvent) {
      if (event.key === STORAGE_KEY || event.key === null) {
        setCurrentLocale(readLocale());
      }
    }

    window.addEventListener("storage", updateFromStorage);
    return () => window.removeEventListener("storage", updateFromStorage);
  }, []);

  const preference = useMemo(
    () => ({
      locale,
      setLocale(next: Locale) {
        setCurrentLocale(next);
        try {
          window.localStorage.setItem(STORAGE_KEY, next);
        } catch {
          // The selection still works for the current page.
        }
      },
      t: (english: string, chinese: string) =>
        locale === "zh-CN" ? chinese : english,
    }),
    [locale],
  );

  return (
    <LocaleContext.Provider value={preference}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
