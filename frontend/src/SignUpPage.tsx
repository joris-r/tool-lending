import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { signUp } from "./api/accounts";
import { CredentialsForm } from "./CredentialsForm";
import { ACCOUNT_QUERY } from "./Header";
import { useDocumentTitle } from "./useDocumentTitle";

const LOGIN_FORM = /^[A-Za-z0-9._-]{3,32}$/;

function isPassword(password: string): boolean {
  // Counted in characters, as the API does.
  const length = [...password].length;
  return length >= 8 && length <= 256;
}

type Message =
  "invalidLogin" | "invalidPassword" | "loginTaken" | "signUpFailed";

export function SignUpPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<Message | null>(null);
  const [waiting, setWaiting] = useState(false);
  useDocumentTitle(t("signUp"));

  async function submit(login: string, password: string) {
    if (!LOGIN_FORM.test(login)) {
      setMessage("invalidLogin");
      return;
    }
    if (!isPassword(password)) {
      setMessage("invalidPassword");
      return;
    }
    setWaiting(true);
    const outcome = await signUp(login, password);
    setWaiting(false);
    if ("signedIn" in outcome) {
      void queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY });
      await navigate("/");
      return;
    }
    setMessage(outcome.error === "login-taken" ? "loginTaken" : "signUpFailed");
  }

  return (
    <main className="form-page">
      <h1>{t("signUp")}</h1>
      <CredentialsForm
        button={t("createAccount")}
        busy={waiting}
        onSubmit={(login, password) => void submit(login, password)}
      />
      {message && (
        <p className="form-message" role="alert">
          {t(message)}
        </p>
      )}
      <Link className="other" to="/signin">
        {t("signIn")}
      </Link>
    </main>
  );
}
