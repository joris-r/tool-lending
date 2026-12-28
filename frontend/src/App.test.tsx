import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  WELCOME,
  expectNoUnexpectedRequest,
  signedOut,
  stubApi,
  visit,
} from "./test-api";

// Any request but those of the account fails the test: Page Home fetches
// nothing for its welcome text.
function apiAnswering() {
  return stubApi({ "GET /api/account": signedOut });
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
  vi.restoreAllMocks();
});

// /users/operations/general/new-visitor
// /users/operations/general/page-language
// /users/model/language/display-language
// /ui/general/display-language
// /ui/page-home/title
// /ui/page-home/header
// /ui/page-home/welcome
// /ui/component-header/app-name
// /ui/component-header/language-switch
test("a new visitor sees the Home page in French", async () => {
  apiAnswering();
  await visit();

  expect(await screen.findByText(WELCOME.fr)).toBeInTheDocument();
  expect(screen.queryByText(WELCOME.en)).not.toBeInTheDocument();
  expect(document.documentElement.lang).toBe("fr");
  expect(document.title).toBe("Prêt d'outils");
  const banner = screen.getByRole("banner");
  expect(banner).toHaveTextContent("Prêt d'outils");
  expect(screen.getByRole("button", { name: "English" })).toBeInTheDocument();
});

// /ui/component-header/language-switch-click
// /ui/component-header/language-switch-click/chosen
// /users/operations/choose-language/chosen
// /ui/general/display-language
// /ui/page-home/title
// /ui/page-home/welcome
// /ui/component-header/app-name
// /ui/component-header/language-switch
test("the language switch shows the Home page in English, then in French", async () => {
  apiAnswering();
  const user = userEvent.setup();
  await visit();
  await screen.findByText(WELCOME.fr);

  await user.click(screen.getByRole("button", { name: "English" }));

  expect(await screen.findByText(WELCOME.en)).toBeInTheDocument();
  expect(screen.queryByText(WELCOME.fr)).not.toBeInTheDocument();
  expect(document.documentElement.lang).toBe("en");
  await waitFor(() => expect(document.title).toBe("Tool Lending"));
  expect(screen.getByRole("banner")).toHaveTextContent("Tool Lending");
  expect(screen.getByRole("button", { name: "Français" })).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Français" }));

  expect(await screen.findByText(WELCOME.fr)).toBeInTheDocument();
  expect(document.documentElement.lang).toBe("fr");
  await waitFor(() => expect(document.title).toBe("Prêt d'outils"));
  expect(screen.getByRole("button", { name: "English" })).toBeInTheDocument();
});

// /ui/component-header/keep-language
// /users/operations/keep-language/kept
// /users/operations/general/page-language
test("the chosen language stays for the next visit", async () => {
  apiAnswering();
  const user = userEvent.setup();
  await visit();
  await screen.findByText(WELCOME.fr);
  await user.click(screen.getByRole("button", { name: "English" }));
  await screen.findByText(WELCOME.en);
  cleanup();

  await visit();

  expect(await screen.findByText(WELCOME.en)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Français" })).toBeInTheDocument();
});

// /ui/component-header/keep-language
// /users/operations/keep-language/kept
test("the last chosen language replaces the one kept", async () => {
  localStorage.setItem("language", "en");
  apiAnswering();
  const user = userEvent.setup();
  await visit();
  await user.click(await screen.findByRole("button", { name: "Français" }));
  await screen.findByText(WELCOME.fr);
  cleanup();

  await visit();

  expect(await screen.findByText(WELCOME.fr)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "English" })).toBeInTheDocument();
});

// /users/operations/general/page-language
// /users/model/language/display-language
test.each([
  ["fr", WELCOME.fr, "English"],
  ["en", WELCOME.en, "Français"],
])(
  "a page starts in the language its browser keeps, %s",
  async (kept, welcome, other) => {
    apiAnswering();
    localStorage.setItem("language", kept);
    await visit();

    expect(await screen.findByText(welcome)).toBeInTheDocument();
    expect(document.documentElement.lang).toBe(kept);
    expect(screen.getByRole("button", { name: other })).toBeInTheDocument();
  },
);

// Another page of the same browser keeps a language: its storage changes,
// and this page receives the event of it.
// /users/operations/general/page-language
test("a language kept by another page leaves the page as it is", async () => {
  apiAnswering();
  await visit();
  await screen.findByText(WELCOME.fr);

  localStorage.setItem("language", "en");
  act(() => {
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "language",
        oldValue: null,
        newValue: "en",
        storageArea: localStorage,
      }),
    );
  });
  // Leaves a wrong change the time to show.
  await new Promise((resolve) => setTimeout(resolve, 50));

  expect(screen.getByText(WELCOME.fr)).toBeInTheDocument();
  expect(document.documentElement.lang).toBe("fr");
  expect(screen.getByRole("button", { name: "English" })).toBeInTheDocument();
});

// /ui/component-header/keep-language/kept
// /ui/component-header/keep-language/no-answer
test.each([
  ["keeps", false],
  ["refuses to keep", true],
])(
  "the page stays open, in the chosen language, when the browser %s it",
  async (_label, refuses) => {
    apiAnswering();
    const user = userEvent.setup();
    await visit("/signin");
    await screen.findByRole("heading", { level: 1, name: "Se connecter" });
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    if (refuses) {
      setItem.mockImplementation(() => {
        throw new DOMException("Storage refused", "QuotaExceededError");
      });
    }

    await user.click(screen.getByRole("button", { name: "English" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Sign in" }),
    ).toBeInTheDocument();
    expect(setItem).toHaveBeenCalled();
    expect(window.location.pathname).toBe("/signin");
  },
);

// /ui/general/unknown-language
// /users/model/language/languages
test.each(["de", "FR", "", "fr-CA"])(
  "a kept language %j, not a language of the app, is read as none",
  async (kept) => {
    apiAnswering();
    localStorage.setItem("language", kept);
    await visit();

    expect(await screen.findByText(WELCOME.fr)).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("fr");
    expect(screen.getByRole("button", { name: "English" })).toBeInTheDocument();
  },
);
