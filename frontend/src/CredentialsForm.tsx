import { useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  button: string;
  busy: boolean;
  onSubmit: (login: string, password: string) => void;
}

export function CredentialsForm({ button, busy, onSubmit }: Props) {
  const { t } = useTranslation();
  const id = useId();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit(login, password);
  }

  return (
    <form className="credentials" onSubmit={submit} noValidate>
      <label htmlFor={`${id}-login`}>{t("login")}</label>
      <input
        id={`${id}-login`}
        type="text"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        value={login}
        onChange={(event) => setLogin(event.target.value)}
      />
      <label htmlFor={`${id}-password`}>{t("password")}</label>
      <input
        id={`${id}-password`}
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <button type="submit" disabled={busy}>
        {button}
      </button>
    </form>
  );
}
