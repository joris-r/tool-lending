import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import {
  fetchAssociation,
  registerMember,
  type Member,
} from "./api/associations";
import { ACCOUNT_QUERY, ASSOCIATIONS_QUERY } from "./Header";
import { MemberRemovalDialog } from "./MemberRemovalDialog";
import { useDocumentTitle } from "./useDocumentTitle";

type Message =
  "invalidMemberName" | "invalidPhone" | "invalidEmail" | "registerFailed";

const MESSAGES = {
  "invalid-name": "invalidMemberName",
  "invalid-phone": "invalidPhone",
  "invalid-email": "invalidEmail",
  failed: "registerFailed",
} as const satisfies Record<string, Message>;

export function AssociationPage() {
  const { slug = "" } = useParams();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const id = useId();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [namesake, setNamesake] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  // Whether a run of Register or of Confirm waits for its answer.
  const [waiting, setWaiting] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  // Under the list's key, so that signing out shows it again.
  const queryKey = [...ASSOCIATIONS_QUERY, slug];
  // Not kept once the page is left: each arrival starts empty.
  const shown = useQuery({
    queryKey,
    queryFn: () => fetchAssociation(slug),
    gcTime: 0,
  });
  const data = shown.data;
  const signedOut = data === "signed-out";
  const [lastName, setLastName] = useState<string | null>(null);
  const resultName = typeof data === "object" ? data.name : null;

  // The name of the last result, kept when a later show has none.
  if (resultName !== null && resultName !== lastName) {
    setLastName(resultName);
  }

  useDocumentTitle(lastName ?? t("appName"));

  useEffect(() => {
    if (signedOut) {
      void queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY });
    }
  }, [signedOut, queryClient]);

  async function register(confirmed: boolean) {
    setWaiting(true);
    const outcome = await registerMember(slug, {
      name,
      phone,
      email,
      confirmed,
    });
    setWaiting(false);
    if ("registered" in outcome) {
      setName("");
      setPhone("");
      setEmail("");
      setNamesake(false);
      setMessage(null);
      void queryClient.invalidateQueries({ queryKey });
      return;
    }
    switch (outcome.error) {
      case "signed-out":
      case "not-found":
        setNamesake(false);
        setMessage(null);
        queryClient.setQueryData(queryKey, outcome.error);
        return;
      case "namesake":
        setMessage(null);
        setNamesake(true);
        return;
      case "failed":
        setMessage(MESSAGES.failed);
        return;
      default:
        // By Confirm, an invalid value hides the namesake text.
        if (confirmed) {
          setNamesake(false);
        }
        setMessage(MESSAGES[outcome.error]);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void register(false);
  }

  function content() {
    if (shown.isError) {
      return <p className="unavailable">{t("associationUnavailable")}</p>;
    }
    if (data === undefined) {
      return null;
    }
    if (data === "signed-out") {
      return (
        <>
          <p className="content-note">{t("associationSignInNeeded")}</p>
          <Link className="other" to="/signin">
            {t("signIn")}
          </Link>
        </>
      );
    }
    if (data === "not-found") {
      return <p className="content-note">{t("associationNotFound")}</p>;
    }
    return (
      <>
        {data.members.length > 0 ? (
          <table className="member-table">
            <thead>
              <tr>
                <th>{t("memberName")}</th>
                <th>{t("memberPhone")}</th>
                <th>{t("memberEmail")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.members.map((member) => (
                <tr key={member.id}>
                  <td>{member.name}</td>
                  <td>{member.phone ?? ""}</td>
                  <td>{member.email ?? ""}</td>
                  <td className="row-action">
                    <button
                      type="button"
                      className="remove"
                      onClick={() => setRemoving(member)}
                    >
                      {t("remove")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="content-note">{t("noMember")}</p>
        )}
        <form className="association-form" onSubmit={submit} noValidate>
          <label htmlFor={`${id}-name`}>{t("memberName")}</label>
          <input
            id={`${id}-name`}
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setNamesake(false);
            }}
          />
          <label htmlFor={`${id}-phone`}>{t("memberPhoneOptional")}</label>
          <input
            id={`${id}-phone`}
            type="text"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
          <label htmlFor={`${id}-email`}>{t("memberEmailOptional")}</label>
          <input
            id={`${id}-email`}
            type="text"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <button type="submit" disabled={waiting}>
            {t("registerMember")}
          </button>
        </form>
        {namesake && (
          <div className="namesake">
            <p>{t("namesake")}</p>
            <button
              type="button"
              disabled={waiting}
              onClick={() => void register(true)}
            >
              {t("registerAnyway")}
            </button>
          </div>
        )}
        {message && (
          <p className="form-message" role="alert">
            {t(message)}
          </p>
        )}
      </>
    );
  }

  return (
    <>
      <main className="form-page">
        <h1>{lastName ?? ""}</h1>
        {content()}
      </main>
      {removing && (
        <MemberRemovalDialog
          key={removing.id}
          slug={slug}
          member={removing}
          onAnswer={() => void queryClient.invalidateQueries({ queryKey })}
          onClose={() => setRemoving(null)}
        />
      )}
    </>
  );
}
