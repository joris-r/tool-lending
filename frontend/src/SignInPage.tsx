import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { signIn } from "./api/accounts";
import { CredentialsForm } from "./CredentialsForm";
import { ACCOUNT_QUERY } from "./Header";
import { useDocumentTitle } from "./useDocumentTitle";

type Message = "wrongCredentials" | "locked" | "signInFailed";

export function SignInPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<Message | null>(null);
  const [waiting, setWaiting] = useState(false);
  useDocumentTitle(t("signIn"));

  async function submit(login: string, password: string) {
    setWaiting(true);
    const outcome = await signIn(login, password);
    setWaiting(false);
    if ("signedIn" in outcome) {
      void queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY });
      await navigate("/");
      return;
    }
    setMessage(
      outcome.error === "wrong-credentials"
        ? "wrongCredentials"
        : outcome.error === "locked"
          ? "locked"
          : "signInFailed",
    );
  }

  return (
    <main className="form-page">
      <h1>{t("signIn")}</h1>
      <CredentialsForm
        button={t("signIn")}
        busy={waiting}
        onSubmit={(login, password) => void submit(login, password)}
      />
      {message && (
        <p className="form-message" role="alert">
          {t(message)}
        </p>
      )}
      <Link className="other" to="/signup">
        {t("signUp")}
      </Link>
    </main>
  );
}
