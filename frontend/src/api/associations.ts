import type {
  AssociationAnswer,
  AssociationsAnswer,
  ErrorAnswer,
} from "./generated";

/** Beyond this delay, a request without answer is given up. */
const TIMEOUT_MS = 10_000;

/** The names of the associations the signed-in account manages, in the
 * API's order, or `signed-out`. Throws on any other answer. */
export async function fetchAssociations(): Promise<string[] | "signed-out"> {
  const response = await fetch("/api/associations", {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 401) {
    return "signed-out";
  }
  if (!response.ok) {
    throw new Error(`Associations answered ${response.status}`);
  }
  const answer = (await response.json()) as AssociationsAnswer;
  return answer.associations.map((association) => association.name);
}

/** What a creation came to: the name created, the error the API named,
 * or `failed` for any other answer or no answer. */
export type CreateOutcome =
  | { created: string }
  | { error: "signed-out" | "invalid-name" | "name-taken" | "failed" };

const NAMED_ERRORS = ["signed-out", "invalid-name", "name-taken"] as const;

export async function createAssociation(name: string): Promise<CreateOutcome> {
  try {
    const response = await fetch("/api/associations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) {
      const answer = (await response.json()) as AssociationAnswer;
      return { created: answer.name };
    }
    const answer = (await response.json()) as Partial<ErrorAnswer>;
    const named = NAMED_ERRORS.find((error) => error === answer.error);
    return { error: named ?? "failed" };
  } catch {
    return { error: "failed" };
  }
}
