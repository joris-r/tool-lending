import type { Language } from "../language";
import type { GreetingAnswer } from "./generated";

/** Beyond this delay, a request without answer is given up. */
const TIMEOUT_MS = 10_000;

export async function fetchGreeting(language: Language): Promise<string> {
  const response = await fetch(
    `/api/greeting?language=${encodeURIComponent(language)}`,
    { signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  if (!response.ok) {
    throw new Error(`Greeting answered ${response.status}`);
  }
  const answer = (await response.json()) as GreetingAnswer;
  return answer.text;
}
