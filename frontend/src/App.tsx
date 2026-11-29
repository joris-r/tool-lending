import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { I18nextProvider } from "react-i18next";
import { BrowserRouter, Route, Routes } from "react-router";
import { HomePage } from "./HomePage";
import { createI18n } from "./i18n";
import { keepLanguage, readLanguage, type Language } from "./language";

export function App() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 1, refetchOnWindowFocus: false },
        },
      }),
  );
  const [language, setLanguage] = useState<Language>(readLanguage);
  const [i18n] = useState(() => createI18n(language));

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function chooseLanguage(chosen: Language) {
    keepLanguage(chosen);
    void i18n.changeLanguage(chosen);
    setLanguage(chosen);
  }

  return (
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <BrowserRouter>
          <Routes>
            <Route
              path="/"
              element={
                <HomePage
                  language={language}
                  onChooseLanguage={chooseLanguage}
                />
              }
            />
          </Routes>
        </BrowserRouter>
      </I18nextProvider>
    </QueryClientProvider>
  );
}
