import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import type { RegisterOutcome } from "./api/associations";

/** Asks whether to register a member whose `name` is already taken;
 * `onConfirm` registers them, and `onClose` closes the dialog. */
export function NamesakeDialog({
  name,
  onConfirm,
  onClose,
}: {
  name: string;
  onConfirm: () => Promise<RegisterOutcome>;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const questionId = useId();
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);

  async function confirm() {
    setWaiting(true);
    const outcome = await onConfirm();
    setWaiting(false);
    if ("registered" in outcome) {
      onClose();
      return;
    }
    switch (outcome.error) {
      case "signed-out":
      case "not-found":
        onClose();
        return;
      case "failed":
        setFailed(true);
        return;
      default:
      // Not possible: the values were found valid, and are confirmed.
    }
  }

  return (
    <div className="dialog-backdrop">
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={questionId}
      >
        <p id={questionId}>{t("namesakeQuestion", { name })}</p>
        {failed && (
          <p className="form-message" role="alert">
            {t("registerFailed")}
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
            className="confirm-namesake"
            disabled={waiting}
            onClick={() => void confirm()}
          >
            {t("registerAnyway")}
          </button>
        </div>
      </div>
    </div>
  );
}
