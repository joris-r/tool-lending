import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { removeMember, type Member } from "./api/associations";

/** Asks whether to remove `member` from the association of `slug`, and
 * removes it on confirmation; `onAnswer` on each outcome of the removal,
 * even once closed, `onClose` when it closes. */
export function MemberRemovalDialog({
  slug,
  member,
  onAnswer,
  onClose,
}: {
  slug: string;
  member: Member;
  onAnswer: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const questionId = useId();
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  // An answer that comes once this dialog is closed changes nothing in it.
  const open = useRef(true);

  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  async function remove() {
    setWaiting(true);
    const outcome = await removeMember(slug, member.id);
    setWaiting(false);
    onAnswer();
    if (!open.current) {
      return;
    }
    if (outcome === "failed") {
      setFailed(true);
      return;
    }
    onClose();
  }

  return (
    <div className="dialog-backdrop">
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={questionId}
      >
        <p id={questionId}>{t("removeQuestion", { name: member.name })}</p>
        {failed && (
          <p className="form-message" role="alert">
            {t("removeFailed")}
          </p>
        )}
        <div className="actions">
          <button
            type="button"
            className="cancel"
            disabled={waiting}
            onClick={onClose}
          >
            {t("cancel")}
          </button>
          <button
            type="button"
            className="confirm-remove"
            disabled={waiting}
            onClick={() => void remove()}
          >
            {t("remove")}
          </button>
        </div>
      </div>
    </div>
  );
}
