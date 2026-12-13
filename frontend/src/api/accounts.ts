import type { AccountAnswer, ErrorAnswer } from "./generated";

/** Beyond this delay, a request without answer is given up. */
const TIMEOUT_MS = 10_000;

/** The login the browser is signed in as, or null when signed out. */
export async function fetchAccount(): Promise<string | null> {
  const response = await fetch("/api/account", {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Account answered ${response.status}`);
  }
  const answer = (await response.json()) as AccountAnswer;
  return answer.login ?? null;
}

/** What a sign-up or a sign-in came to: the login signed in, the error
 * the API named, or `failed` for any other answer or no answer. */
export type Outcome =
  | { signedIn: string }
  | { error: "login-taken" | "wrong-credentials" | "locked" | "failed" };

const NAMED_ERRORS = ["login-taken", "wrong-credentials", "locked"] as const;

function postJson(path: string, body: unknown): Promise<Response> {
  return fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

async function signInOutcome(
  path: string,
  login: string,
  password: string,
): Promise<Outcome> {
  try {
    const response = await postJson(path, { login, password });
    if (response.ok) {
      const answer = (await response.json()) as AccountAnswer;
      return answer.login ? { signedIn: answer.login } : { error: "failed" };
    }
    const answer = (await response.json()) as Partial<ErrorAnswer>;
    const named = NAMED_ERRORS.find((error) => error === answer.error);
    return { error: named ?? "failed" };
  } catch {
    return { error: "failed" };
  }
}

export function signUp(login: string, password: string): Promise<Outcome> {
  return signInOutcome("/api/signup", login, password);
}

export function signIn(login: string, password: string): Promise<Outcome> {
  return signInOutcome("/api/signin", login, password);
}

export async function signOut(): Promise<void> {
  try {
    await postJson("/api/signout", {});
  } catch {
    // The account is read again in any case.
  }
}
