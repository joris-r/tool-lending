import { cleanup, screen, waitFor } from "@testing-library/react";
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
});

// /users/operations/general/new-visitor
// /users/model/visitor/display-language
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
// /users/model/visitor/display-language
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

// /users/operations/choose-language/chosen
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
