import { useTranslation } from "react-i18next";
import { useDocumentTitle } from "./useDocumentTitle";

export function HomePage() {
  const { t } = useTranslation();
  useDocumentTitle(t("appName"));

  return (
    <main>
      <p>{t("welcome")}</p>
    </main>
  );
}
