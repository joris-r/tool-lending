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

/** A route whose requests wait until `answer` gives them their handler. */
export function held(): { handler: Handler; answer: (by: Handler) => void } {
  let answer: (by: Handler) => void = () => {};
  const answered = new Promise<Handler>((resolve) => {
    answer = resolve;
  });
  return { handler: async (request) => (await answered)(request), answer };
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

/** The welcome text of Page Home, in each language. */
export const WELCOME = {
  fr: "Ce service permet aux associations de quartier de gérer le prêt d'outils entre leurs membres.",
  en: "This service lets neighbourhood associations manage tool lending among their members.",
};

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
