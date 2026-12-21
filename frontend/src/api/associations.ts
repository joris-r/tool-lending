import type {
  AssociationAnswer,
  AssociationsAnswer,
  ErrorAnswer,
  MemberAnswer,
  ShowAssociationAnswer,
} from "./generated";

/** Beyond this delay, a request without answer is given up. */
const TIMEOUT_MS = 10_000;

/** The associations the signed-in account manages, in the API's order,
 * or `signed-out`. Throws on any other answer. */
export async function fetchAssociations(): Promise<
  AssociationAnswer[] | "signed-out"
> {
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
  return answer.associations;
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

export type Member = MemberAnswer;
export type ShownAssociation = ShowAssociationAnswer;

/** The association of `slug` with its members, `signed-out`, or
 * `not-found`. Throws on any other answer. */
export async function fetchAssociation(
  slug: string,
): Promise<ShownAssociation | "signed-out" | "not-found"> {
  const response = await fetch(
    `/api/associations/${encodeURIComponent(slug)}`,
    { signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  if (response.status === 401) {
    return "signed-out";
  }
  if (response.status === 404) {
    const answer = (await response.json()) as Partial<ErrorAnswer>;
    if (answer.error === "not-found") {
      return "not-found";
    }
  }
  if (!response.ok) {
    throw new Error(`Association answered ${response.status}`);
  }
  return (await response.json()) as ShowAssociationAnswer;
}

/** What a registration came to: the member registered, the error the API
 * named, or `failed` for any other answer or no answer. */
export type RegisterOutcome =
  | { registered: Member }
  | {
      error:
        | "signed-out"
        | "not-found"
        | "invalid-name"
        | "invalid-phone"
        | "invalid-email"
        | "namesake"
        | "failed";
    };

const REGISTER_ERRORS = [
  "signed-out",
  "not-found",
  "invalid-name",
  "invalid-phone",
  "invalid-email",
  "namesake",
] as const;

export interface MemberInput {
  name: string;
  phone: string;
  email: string;
  confirmed: boolean;
}

export async function registerMember(
  slug: string,
  member: MemberInput,
): Promise<RegisterOutcome> {
  try {
    const response = await fetch(
      `/api/associations/${encodeURIComponent(slug)}/members`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(member),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    );
    if (response.ok) {
      return { registered: (await response.json()) as MemberAnswer };
    }
    const answer = (await response.json()) as Partial<ErrorAnswer>;
    const named = REGISTER_ERRORS.find((error) => error === answer.error);
    return { error: named ?? "failed" };
  } catch {
    return { error: "failed" };
  }
}

/** What a removal came to: the case the API answered, or `failed` for any
 * other answer or no answer. */
export type RemoveOutcome =
  "removed" | "signed-out" | "not-found" | "unknown-member" | "failed";

const REMOVE_ERRORS = ["signed-out", "not-found", "unknown-member"] as const;

export async function removeMember(
  slug: string,
  id: number,
): Promise<RemoveOutcome> {
  try {
    const response = await fetch(
      `/api/associations/${encodeURIComponent(slug)}/members/${id}`,
      { method: "DELETE", signal: AbortSignal.timeout(TIMEOUT_MS) },
    );
    if (response.status === 204) {
      return "removed";
    }
    const answer = (await response.json()) as Partial<ErrorAnswer>;
    return REMOVE_ERRORS.find((error) => error === answer.error) ?? "failed";
  } catch {
    return "failed";
  }
}
