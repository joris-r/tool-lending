import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { fetchAccount, signOut } from "./api/accounts";
import { otherLanguage, type Language } from "./language";

export const ACCOUNT_QUERY = ["account"];
export const ASSOCIATIONS_QUERY = ["associations"];

interface Props {
  language: Language;
  onChooseLanguage: (language: Language) => void;
}

export function Header({ language, onChooseLanguage }: Props) {
  const { t } = useTranslation();

  return (
    <header className="site-header">
      <Link className="app-name" to="/">
        {t("appName")}
      </Link>
      <AccountArea />
      <button
        type="button"
        className="language-switch"
        onClick={() => onChooseLanguage(otherLanguage(language))}
      >
        {t("otherLanguage")}
      </button>
    </header>
  );
}

function AccountArea() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const account = useQuery({ queryKey: ACCOUNT_QUERY, queryFn: fetchAccount });

  async function onSignOut() {
    await signOut();
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY }),
      queryClient.invalidateQueries({ queryKey: ASSOCIATIONS_QUERY }),
    ]);
  }

  if (account.isFetching) {
    return <nav className="account" />;
  }
  if (account.isError || account.data === null) {
    return (
      <nav className="account">
        <Link to="/signin">{t("signIn")}</Link>
        <Link to="/signup">{t("signUp")}</Link>
      </nav>
    );
  }
  return (
    <nav className="account">
      <Link to="/associations">{t("myAssociations")}</Link>
      <span className="login">{account.data}</span>
      <button
        type="button"
        className="sign-out"
        onClick={() => void onSignOut()}
      >
        {t("signOut")}
      </button>
    </nav>
  );
}
