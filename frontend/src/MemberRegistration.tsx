import { useId, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import {
  registerMember,
  type MemberInput,
  type RegisterOutcome,
} from "./api/associations";
import { NamesakeDialog } from "./NamesakeDialog";

type Values = Omit<MemberInput, "confirmed">;

const EMPTY: Values = { name: "", phone: "", email: "" };

const MESSAGES = {
  "invalid-name": "invalidMemberName",
  "invalid-phone": "invalidPhone",
  "invalid-email": "invalidEmail",
  failed: "registerFailed",
} as const;

/** The form that registers a member in the association of `slug`;
 * `onAnswer` when what is shown of the association may have changed: a
 * member registered, or an association no longer managed or signed in to,
 * even once the form is gone. */
export function MemberRegistration({
  slug,
  onAnswer,
}: {
  slug: string;
  onAnswer: () => void;
}) {
  const { t } = useTranslation();
  const id = useId();
  const [values, setValues] = useState(EMPTY);
  const [message, setMessage] = useState<
    (typeof MESSAGES)[keyof typeof MESSAGES] | null
  >(null);
  // Whether a run of Register, and one of Confirm, waits for its answer:
  // both can at once, as the dialog leaves the form within reach.
  const [registering, setRegistering] = useState(false);
  const [confirming, setConfirming] = useState(false);
  // How many times the dialog was opened.
  const openings = useRef(0);
  // While the dialog is open, the values to confirm, those the refused run
  // sent, and the number of this opening.
  const [namesake, setNamesake] = useState<{
    opening: number;
    values: Values;
  } | null>(null);

  async function run(member: MemberInput): Promise<RegisterOutcome> {
    const setWaiting = member.confirmed ? setConfirming : setRegistering;
    setWaiting(true);
    const outcome = await registerMember(slug, member);
    setWaiting(false);
    if ("registered" in outcome) {
      setValues(EMPTY);
      onAnswer();
    } else if (
      outcome.error === "signed-out" ||
      outcome.error === "not-found"
    ) {
      onAnswer();
    }
    return outcome;
  }

  async function register() {
    const outcome = await run({ ...values, confirmed: false });
    if ("registered" in outcome) {
      setMessage(null);
      return;
    }
    switch (outcome.error) {
      case "signed-out":
      case "not-found":
        setMessage(null);
        return;
      case "namesake":
        setMessage(null);
        openings.current += 1;
        setNamesake({ opening: openings.current, values });
        return;
      default:
        setMessage(MESSAGES[outcome.error]);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void register();
  }

  function field(name: keyof Values, label: string) {
    return (
      <>
        <label htmlFor={`${id}-${name}`}>{label}</label>
        <input
          id={`${id}-${name}`}
          type="text"
          value={values[name]}
          onChange={(event) => {
            const { value } = event.target;
            setValues((before) => ({ ...before, [name]: value }));
          }}
        />
      </>
    );
  }

  return (
    <>
      <form className="association-form" onSubmit={submit} noValidate>
        {field("name", t("memberName"))}
        {field("phone", t("memberPhoneOptional"))}
        {field("email", t("memberEmailOptional"))}
        <button type="submit" disabled={registering || confirming}>
          {t("registerMember")}
        </button>
      </form>
      {message && (
        <p className="form-message" role="alert">
          {t(message)}
        </p>
      )}
      {namesake && (
        <NamesakeDialog
          // Each opening starts afresh, and closes only itself.
          key={namesake.opening}
          name={namesake.values.name}
          waiting={confirming}
          onConfirm={() => run({ ...namesake.values, confirmed: true })}
          onClose={() =>
            setNamesake((open) => (open === namesake ? null : open))
          }
        />
      )}
    </>
  );
}
