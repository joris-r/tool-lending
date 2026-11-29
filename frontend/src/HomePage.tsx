import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { fetchGreeting } from "./api/greeting";
import { otherLanguage, type Language } from "./language";

interface Props {
  language: Language;
  onChooseLanguage: (language: Language) => void;
}

export function HomePage({ language, onChooseLanguage }: Props) {
  const { t } = useTranslation();
  const appName = t("appName");

  useEffect(() => {
    document.title = appName;
  }, [appName]);

  return (
    <>
      <header className="site-header">
        <h1>{appName}</h1>
        <button
          type="button"
          className="language-switch"
          onClick={() => onChooseLanguage(otherLanguage(language))}
        >
          {t("otherLanguage")}
        </button>
      </header>
      <main>
        <Welcome language={language} />
      </main>
    </>
  );
}

function Welcome({ language }: { language: Language }) {
  const { t } = useTranslation();
  const greeting = useQuery({
    queryKey: ["greeting", language],
    queryFn: () => fetchGreeting(language),
  });

  if (greeting.isFetching || greeting.isPending) {
    return null;
  }
  if (greeting.isError) {
    return <p className="unavailable">{t("unavailable")}</p>;
  }
  return <p>{greeting.data}</p>;
}
