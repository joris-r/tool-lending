import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  ANSWERED,
  expectNoUnexpectedRequest,
  greetingAnswered,
  json,
  networkFailure,
  never,
  signedOut,
  stubApi,
  visit,
  type ApiRequest,
} from "./test-api";

// The browser's slowest path to the unavailable message (retries included)
// must fit in this delay.
const UNAVAILABLE_DELAY = 15_000;

// The unavailable message: what <main> shows, other than a welcome text.
function expectUnavailableMessage() {
  const main = screen.getByRole("main");
  expect(main).not.toHaveTextContent(/^$/);
  expect(main).not.toHaveTextContent(ANSWERED.fr);
  expect(main).not.toHaveTextContent(ANSWERED.en);
}

function apiAnswering() {
  return stubApi({
    "GET /api/greeting": greetingAnswered,
    "GET /api/account": signedOut,
  });
}

function requestedLanguages(requests: ApiRequest[]) {
  return requests
    .filter((request) => request.path === "/api/greeting")
    .map((request) => request.search.get("language"));
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("lang");
  document.title = "";
});

afterEach(() => {
  cleanup();
  expectNoUnexpectedRequest();
  vi.unstubAllGlobals();
});

// /users/operations/initial-state/new-visitor
// /users/model/visitor/display-language
// /ui/general/display-language
// /ui/page-home/view/title
// /ui/page-home/view/header
// /ui/page-home/events/greet
// /ui/page-home/events/greet/result
// /ui/component-header/view/app-name
// /ui/component-header/view/language-switch
test("a new visitor sees the Home page in French", async () => {
  const requests = apiAnswering();
  await visit();

  expect(await screen.findByText(ANSWERED.fr)).toBeInTheDocument();
  expect(requestedLanguages(requests)).toContain("fr");
  expect(requestedLanguages(requests)).not.toContain("en");
  expect(document.documentElement.lang).toBe("fr");
  expect(document.title).toBe("Prêt d'outils");
  const banner = screen.getByRole("banner");
  expect(banner).toHaveTextContent("Prêt d'outils");
  expect(screen.getByRole("button", { name: "English" })).toBeInTheDocument();
});

// /ui/page-home/view/welcome
test("while the welcome text is not answered, nothing is in its place", async () => {
  stubApi({ "GET /api/greeting": never, "GET /api/account": signedOut });
  await visit();

  await screen.findByRole("link", { name: "Se connecter" });
  expect(screen.getByRole("banner")).toHaveTextContent("Prêt d'outils");
  const main = screen.getByRole("main");
  expect(main).toHaveTextContent(/^$/);
});

// /ui/page-home/events/greet/no-answer
describe("when the welcome text cannot be answered", () => {
  test.each([
    ["an error answer", 500],
    ["a refusal", 422],
  ])(
    "%s shows the unavailable message",
    async (_label, status) => {
      stubApi({
        "GET /api/greeting": () => json({}, status),
        "GET /api/account": signedOut,
      });
      await visit();

      await waitFor(expectUnavailableMessage, { timeout: UNAVAILABLE_DELAY });
    },
    UNAVAILABLE_DELAY + 5_000,
  );

  test(
    "a network failure shows the unavailable message",
    async () => {
      stubApi({
        "GET /api/greeting": networkFailure,
        "GET /api/account": signedOut,
      });
      await visit();

      await waitFor(expectUnavailableMessage, { timeout: UNAVAILABLE_DELAY });
    },
    UNAVAILABLE_DELAY + 5_000,
  );
});

// /ui/component-header/events/language-switch
// /ui/component-header/events/language-switch/chosen
// /ui/page-home/events/greet
// /users/operations/choose-language/chosen
// /users/model/visitor/display-language
// /ui/general/display-language
// /ui/page-home/view/title
// /ui/page-home/events/greet/result
// /ui/component-header/view/app-name
// /ui/component-header/view/language-switch
test("the language switch shows the Home page in English, then in French", async () => {
  const requests = apiAnswering();
  const user = userEvent.setup();
  await visit();
  await screen.findByText(ANSWERED.fr);

  await user.click(screen.getByRole("button", { name: "English" }));

  expect(await screen.findByText(ANSWERED.en)).toBeInTheDocument();
  expect(requestedLanguages(requests)).toContain("en");
  expect(screen.queryByText(ANSWERED.fr)).not.toBeInTheDocument();
  expect(document.documentElement.lang).toBe("en");
  await waitFor(() => expect(document.title).toBe("Tool Lending"));
  expect(screen.getByRole("banner")).toHaveTextContent("Tool Lending");
  expect(screen.getByRole("button", { name: "Français" })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Français" }));

  expect(await screen.findByText(ANSWERED.fr)).toBeInTheDocument();
  expect(document.documentElement.lang).toBe("fr");
  await waitFor(() => expect(document.title).toBe("Prêt d'outils"));
  expect(screen.getByRole("button", { name: "English" })).toBeInTheDocument();
});

// /ui/page-home/events/greet
// /ui/component-header/events/language-switch/chosen
test("after the language switch, the welcome text is empty until answered", async () => {
  stubApi({
    "GET /api/greeting": (request) =>
      request.search.get("language") === "en"
        ? never()
        : greetingAnswered(request),
    "GET /api/account": signedOut,
  });
  const user = userEvent.setup();
  await visit();
  await screen.findByText(ANSWERED.fr);

  await user.click(screen.getByRole("button", { name: "English" }));

  await screen.findByRole("button", { name: "Français" });
  expect(screen.getByRole("main")).toHaveTextContent(/^$/);
});

// /users/operations/choose-language/chosen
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

// /ui/general/unknown-language
test("a kept language that is not a language of the app is read as none", async () => {
  apiAnswering();
  localStorage.setItem("language", "de");
  await visit();

  expect(await screen.findByText(ANSWERED.fr)).toBeInTheDocument();
  expect(document.documentElement.lang).toBe("fr");
});
