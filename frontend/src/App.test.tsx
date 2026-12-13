import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Welcome texts answered by the mocked API, distinct from the real ones,
// so that the page is seen to show the answer.
const ANSWERED = { fr: "Texte d'accueil du test", en: "Test welcome text" };

// The browser's slowest path to the unavailable message (retries included)
// must fit in this delay.
const UNAVAILABLE_DELAY = 15_000;

type Language = "fr" | "en";

function requestedLanguage(input: RequestInfo | URL): string | null {
  const url = new URL(
    input instanceof Request ? input.url : String(input),
    "http://localhost",
  );
  expect(url.pathname).toBe("/api/greeting");
  return url.searchParams.get("language");
}

// A visit: the app loaded afresh, as on a new page load of the same
// browser; only the browser's storage carries over.
async function visit() {
  vi.resetModules();
  const { App } = await import("./App");
  return render(<App />);
}

// The unavailable message: what <main> shows, other than a welcome text.
function expectUnavailableMessage() {
  const main = screen.getByRole("main");
  expect(main).not.toHaveTextContent(/^$/);
  expect(main).not.toHaveTextContent(ANSWERED.fr);
  expect(main).not.toHaveTextContent(ANSWERED.en);
}

function apiAnswering() {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const language = requestedLanguage(input) as Language;
    return new Response(JSON.stringify({ text: ANSWERED[language] }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function requestedLanguages(fetchMock: ReturnType<typeof vi.fn>) {
  return fetchMock.mock.calls.map(([input]) =>
    requestedLanguage(input as RequestInfo | URL),
  );
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("lang");
  document.title = "";
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// /operations/initial-state/new-visitor
// /model/visitor/display-language
// /ui/general/display-language
// /ui/home-page/title
// /ui/home-page/header
// /ui/home-page/welcome
test("a new visitor sees the Home page in French", async () => {
  const fetchMock = apiAnswering();
  await visit();

  expect(await screen.findByText(ANSWERED.fr)).toBeInTheDocument();
  expect(requestedLanguages(fetchMock)).toContain("fr");
  expect(requestedLanguages(fetchMock)).not.toContain("en");
  expect(document.documentElement.lang).toBe("fr");
  expect(document.title).toBe("Prêt d'outils");
  expect(
    screen.getByRole("heading", { level: 1, name: "Prêt d'outils" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "English" })).toBeInTheDocument();
});

// /ui/home-page/loading
test("while the welcome text is not answered, nothing is in its place", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => new Promise<Response>(() => {})),
  );
  await visit();

  const heading = await screen.findByRole("heading", { level: 1 });
  expect(heading).toHaveTextContent("Prêt d'outils");
  const main = screen.getByRole("main");
  expect(main).toHaveTextContent(/^$/);
});

// /ui/home-page/unavailable
describe("when the welcome text cannot be answered", () => {
  test.each([
    ["an error answer", 500],
    ["a refusal", 422],
  ])(
    "%s shows the unavailable message",
    async (_label, status) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => new Response("{}", { status })),
      );
      await visit();

      await waitFor(expectUnavailableMessage, { timeout: UNAVAILABLE_DELAY });
    },
    UNAVAILABLE_DELAY + 5_000,
  );

  test(
    "a network failure shows the unavailable message",
    async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => {
          throw new TypeError("Failed to fetch");
        }),
      );
      await visit();

      await waitFor(expectUnavailableMessage, { timeout: UNAVAILABLE_DELAY });
    },
    UNAVAILABLE_DELAY + 5_000,
  );
});

// /ui/home-page/switch
// /operations/choose-language/chosen
// /model/visitor/display-language
// /ui/general/display-language
// /ui/home-page/title
// /ui/home-page/header
// /ui/home-page/welcome
test("the language switch shows the Home page in English, then in French", async () => {
  const fetchMock = apiAnswering();
  const user = userEvent.setup();
  await visit();
  await screen.findByText(ANSWERED.fr);

  await user.click(screen.getByRole("button", { name: "English" }));

  expect(await screen.findByText(ANSWERED.en)).toBeInTheDocument();
  expect(requestedLanguages(fetchMock)).toContain("en");
  expect(screen.queryByText(ANSWERED.fr)).not.toBeInTheDocument();
  expect(document.documentElement.lang).toBe("en");
  await waitFor(() => expect(document.title).toBe("Tool Lending"));
  expect(
    screen.getByRole("heading", { level: 1, name: "Tool Lending" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Français" })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Français" }));

  expect(await screen.findByText(ANSWERED.fr)).toBeInTheDocument();
  expect(document.documentElement.lang).toBe("fr");
  await waitFor(() => expect(document.title).toBe("Prêt d'outils"));
  expect(screen.getByRole("button", { name: "English" })).toBeInTheDocument();
});

// /operations/choose-language/kept
test("the chosen language stays for the next visit", async () => {
  apiAnswering();
  const user = userEvent.setup();
  await visit();
  await screen.findByText(ANSWERED.fr);
  await user.click(screen.getByRole("button", { name: "English" }));
  await screen.findByText(ANSWERED.en);
  cleanup();

  await visit();

  expect(await screen.findByText(ANSWERED.en)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Français" })).toBeInTheDocument();
});

// /operations/general/unknown-language
test("a kept language that is not a language of the app is read as none", async () => {
  apiAnswering();
  localStorage.setItem("language", "de");
  await visit();

  expect(await screen.findByText(ANSWERED.fr)).toBeInTheDocument();
  expect(document.documentElement.lang).toBe("fr");
});
