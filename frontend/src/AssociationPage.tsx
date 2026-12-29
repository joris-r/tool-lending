import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { fetchAssociation, type Member } from "./api/associations";
import { ACCOUNT_QUERY, ASSOCIATIONS_QUERY } from "./Header";
import { MemberRegistration } from "./MemberRegistration";
import { MemberRemovalDialog } from "./MemberRemovalDialog";
import { useDocumentTitle } from "./useDocumentTitle";

export function AssociationPage() {
  const { slug = "" } = useParams();
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  // How many times the removal dialog was opened.
  const openings = useRef(0);
  // While it is open, the member to remove and the number of this opening.
  const [removal, setRemoval] = useState<{
    opening: number;
    member: Member;
  } | null>(null);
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
  const formShown = !shown.isError && typeof data === "object";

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

  function showAgain() {
    void queryClient.invalidateQueries({ queryKey });
  }

  function openRemoval(member: Member) {
    openings.current += 1;
    setRemoval({ opening: openings.current, member });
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
    if (data.members.length === 0) {
      return <p className="content-note">{t("noMember")}</p>;
    }
    return (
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
                  onClick={() => openRemoval(member)}
                >
                  {t("remove")}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }

  return (
    <>
      <main className="form-page">
        <h1>{lastName ?? ""}</h1>
        {content()}
        {/* Hidden rather than removed, so that it keeps its values. */}
        <div hidden={!formShown}>
          <MemberRegistration key={slug} slug={slug} onAnswer={showAgain} />
        </div>
      </main>
      {removal && (
        <MemberRemovalDialog
          // Each opening starts afresh, even for the same member.
          key={removal.opening}
          slug={slug}
          member={removal.member}
          onAnswer={showAgain}
          onClose={() => setRemoval(null)}
        />
      )}
    </>
  );
}
