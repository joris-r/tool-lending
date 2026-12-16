import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { I18nextProvider } from "react-i18next";
import { BrowserRouter, Route, Routes } from "react-router";
import { AssociationPage } from "./AssociationPage";
import { Header } from "./Header";
import { HomePage } from "./HomePage";
import { createI18n } from "./i18n";
import { keepLanguage, readLanguage, type Language } from "./language";
import { MyAssociationsPage } from "./MyAssociationsPage";
import { SignInPage } from "./SignInPage";
import { SignUpPage } from "./SignUpPage";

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
          <Header language={language} onChooseLanguage={chooseLanguage} />
          <Routes>
            <Route path="/" element={<HomePage language={language} />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/signin" element={<SignInPage />} />
            <Route path="/associations" element={<MyAssociationsPage />} />
            <Route path="/associations/:slug" element={<AssociationPage />} />
          </Routes>
        </BrowserRouter>
      </I18nextProvider>
    </QueryClientProvider>
  );
}
