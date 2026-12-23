import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { createAssociation, fetchAssociations } from "./api/associations";
import { ACCOUNT_QUERY, ASSOCIATIONS_QUERY } from "./Header";
import { useDocumentTitle } from "./useDocumentTitle";

type Message = "invalidName" | "nameTaken" | "createFailed";

export function MyAssociationsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const id = useId();
  const [name, setName] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [waiting, setWaiting] = useState(false);
  useDocumentTitle(t("myAssociations"));
  // Not kept once the page is left: each arrival starts empty.
  const list = useQuery({
    queryKey: ASSOCIATIONS_QUERY,
    queryFn: fetchAssociations,
    gcTime: 0,
  });
  const signedOut = list.data === "signed-out";

  useEffect(() => {
    if (signedOut) {
      void queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY });
    }
  }, [signedOut, queryClient]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setWaiting(true);
    const outcome = await createAssociation(name);
    setWaiting(false);
    if ("created" in outcome) {
      setName("");
      setMessage(null);
      void queryClient.invalidateQueries({ queryKey: ASSOCIATIONS_QUERY });
      return;
    }
    if (outcome.error === "signed-out") {
      setMessage(null);
      queryClient.setQueryData(ASSOCIATIONS_QUERY, "signed-out");
      return;
    }
    setMessage(
      outcome.error === "invalid-name"
        ? "invalidName"
        : outcome.error === "name-taken"
          ? "nameTaken"
          : "createFailed",
    );
  }

  function content() {
    if (list.isError) {
      return <p className="unavailable">{t("associationsUnavailable")}</p>;
    }
    if (list.data === undefined) {
      return null;
    }
    if (list.data === "signed-out") {
      return (
        <>
          <p className="content-note">{t("signInNeeded")}</p>
          <Link className="other" to="/signin">
            {t("signIn")}
          </Link>
        </>
      );
    }
    return (
      <>
        {list.data.length > 0 ? (
          <ul className="association-list">
            {list.data.map((association) => (
              <li key={association.slug}>
                <Link to={`/associations/${association.slug}`}>
                  {association.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="content-note">{t("noAssociation")}</p>
        )}
        <form
          className="association-form"
          onSubmit={(event) => void submit(event)}
          noValidate
        >
          <label htmlFor={`${id}-name`}>{t("associationName")}</label>
          <input
            id={`${id}-name`}
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <button type="submit" disabled={waiting}>
            {t("createAssociation")}
          </button>
        </form>
        {message && (
          <p className="form-message" role="alert">
            {t(message)}
          </p>
        )}
      </>
    );
  }

  return (
    <main className="form-page">
      <h1>{t("myAssociations")}</h1>
      {content()}
    </main>
  );
}
