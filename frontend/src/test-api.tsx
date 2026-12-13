// A mocked API for the component tests: each route answers by a handler,
// every request is recorded, and an unexpected request fails the test at
// expectNoUnexpectedRequest (the app itself sees a network failure).

import { render } from "@testing-library/react";

export interface ApiRequest {
  method: string;
  path: string;
  search: URLSearchParams;
  contentType: string | null;
  body: unknown;
}

export type Handler = (request: ApiRequest) => Response | Promise<Response>;

/** Routes keyed by "<METHOD> <path>", e.g. "GET /api/account". */
export type Routes = Record<string, Handler>;

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function noContent(): Response {
  return new Response(null, { status: 204 });
}

export function never(): Promise<Response> {
  return new Promise<Response>(() => {});
}

export function networkFailure(): Promise<Response> {
  return Promise.reject(new TypeError("Failed to fetch"));
}

async function readRequest(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<ApiRequest> {
  const request = new Request(
    new URL(
      input instanceof Request ? input.url : String(input),
      "http://localhost",
    ),
    input instanceof Request ? input : init,
  );
  const url = new URL(request.url);
  const text = await request.text();
  return {
    method: request.method,
    path: url.pathname,
    search: url.searchParams,
    contentType: request.headers.get("Content-Type"),
    body: text === "" ? undefined : (JSON.parse(text) as unknown),
  };
}

let unexpected: string[] = [];

/** Fails if a request matched no route since the last call. */
export function expectNoUnexpectedRequest(): void {
  const found = unexpected;
  unexpected = [];
  expect(found).toEqual([]);
}

/** Stubs `fetch` with the routes; returns the requests made, in order. */
export function stubApi(routes: Routes): ApiRequest[] {
  const requests: ApiRequest[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const request = await readRequest(input, init);
      requests.push(request);
      const handler = routes[`${request.method} ${request.path}`];
      if (!handler) {
        unexpected.push(`${request.method} ${request.path}`);
        throw new Error(`Unexpected request ${request.method} ${request.path}`);
      }
      return handler(request);
    }),
  );
  return requests;
}

/** Answers of the welcome text, distinct from the real ones, so that the
 * page is seen to show the answer. */
export const ANSWERED = {
  fr: "Texte d'accueil du test",
  en: "Test welcome text",
};

export const greetingAnswered: Handler = (request) =>
  json({ text: ANSWERED[request.search.get("language") as "fr" | "en"] });

export const signedOut: Handler = () => json({ login: null });

export const signedInAs =
  (login: string): Handler =>
  () =>
    json({ login });

/** A visit of `path`: the app loaded afresh, as on a new page load of the
 * same browser; only the browser's storage carries over. */
export async function visit(path = "/") {
  window.history.replaceState(null, "", path);
  vi.resetModules();
  const { App } = await import("./App");
  return render(<App />);
}
