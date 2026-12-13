import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { fetchGreeting } from "./api/greeting";
import type { Language } from "./language";
import { useDocumentTitle } from "./useDocumentTitle";

export function HomePage({ language }: { language: Language }) {
  const { t } = useTranslation();
  useDocumentTitle(t("appName"));

  return (
    <main>
      <Welcome language={language} />
    </main>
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
