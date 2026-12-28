import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  WELCOME,
  expectNoAnswer,
  expectNoUnexpectedRequest,
  held,
  json,
  networkFailure,
  never,
  noContent,
  signedInAs,
  signedOut,
  stubApi,
  visit,
  type ApiRequest,
  type Handler,
  type Routes,
} from "./test-api";

// The message of a Sign-up or Sign-in page: its text is free; it is the
// element of role "alert" in <main>.
function message(): HTMLElement | null {
  return within(screen.getByRole("main")).queryByRole("alert");
}

async function messageText(): Promise<string> {
  const shown = await waitFor(() => {
    const element = message();
    expect(element).not.toBeNull();
    return element as HTMLElement;
  });
  expect(shown.textContent?.trim()).not.toBe("");
  return shown.textContent ?? "";
}

function banner() {
  return within(screen.getByRole("banner"));
}

function main() {
  return within(screen.getByRole("main"));
}

/** Each element follows the one before it in the document. */
function expectInOrder(elements: HTMLElement[]) {
  for (let i = 1; i < elements.length; i++) {
    const before = elements[i - 1] as HTMLElement;
    const after = elements[i] as HTMLElement;
    expect(
      before.compareDocumentPosition(after) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  }
}

function posts(requests: ApiRequest[], path: string) {
  return requests.filter(
    (request) => request.method === "POST" && request.path === path,
  );
}

function accountReads(requests: ApiRequest[]) {
  return requests.filter(
    (request) => request.method === "GET" && request.path === "/api/account",
  ).length;
}

/** Answers each account read in turn, then keeps the last one. */
function accountAnswers(...answers: Handler[]): Handler {
  let read = 0;
  return (request) => {
    const handler = answers[Math.min(read, answers.length - 1)] as Handler;
    read += 1;
    return handler(request);
  };
}

function api(routes: Routes) {
  return stubApi({
    "GET /api/account": signedOut,
    ...routes,
  });
}

/** Types the login and the password, an empty one left untouched. */
async function fill(login: string, password: string) {
  const user = userEvent.setup();
  if (login !== "") {
    await user.type(screen.getByLabelText("Identifiant"), login);
  }
  if (password !== "") {
    await user.type(screen.getByLabelText("Mot de passe"), password);
  }
  return user;
}

/** The message the Sign-up page shows for `login` and `password`, with
 * Sign up answering by `handler`. */
async function signUpMessage(
  login: string,
  password: string,
  handler: Handler = () => json({}, 500),
): Promise<string> {
  api({ "POST /api/signup": handler });
  await visit("/signup");
  await screen.findByRole("heading", { level: 1, name: "Créer un compte" });
  const user = await fill(login, password);
  await user.click(main().getByRole("button", { name: "Créer le compte" }));
  const text = await messageText();
  expect(window.location.pathname).toBe("/signup");
  expectInOrder([
    main().getByRole("button", { name: "Créer le compte" }),
    message() as HTMLElement,
    main().getByRole("link", { name: "Se connecter" }),
  ]);
  cleanup();
  return text;
}

/** The message the Sign-in page shows when Sign in answers by `handler`. */
async function signInMessage(handler: Handler): Promise<string> {
  api({ "POST /api/signin": handler });
  await visit("/signin");
  await screen.findByRole("heading", { level: 1, name: "Se connecter" });
  const user = await fill("alice", "correct horse");
  await user.click(main().getByRole("button", { name: "Se connecter" }));
  const text = await messageText();
  expect(window.location.pathname).toBe("/signin");
  expectInOrder([
    main().getByRole("button", { name: "Se connecter" }),
    message() as HTMLElement,
    main().getByRole("link", { name: "Créer un compte" }),
  ]);
  cleanup();
  return text;
}

/** Submits the form of the page at `path`, then checks that, until the
 * answer, its button is disabled and Enter does nothing. */
async function expectRunsOnce(
  page: { path: string; api: string; button: string },
  answeredBy: Handler,
) {
  const run = held();
  const requests = api({ [`POST ${page.api}`]: run.handler });
  await visit(page.path);
  const button = () => main().getByRole("button", { name: page.button });
  await waitFor(() => expect(button()).toBeEnabled());
  const user = await fill("alice", "correct horse");

  await user.click(button());

  await waitFor(() => expect(button()).toBeDisabled());
  await user.click(button());
  await user.type(main().getByLabelText("Identifiant"), "{Enter}");
  await user.type(main().getByLabelText("Mot de passe"), "{Enter}");
  run.answer(answeredBy);
  await waitFor(() => expect(button()).toBeEnabled());
  expect(posts(requests, page.api)).toHaveLength(1);
  // Once answered, Enter submits again.
  await user.type(main().getByLabelText("Mot de passe"), "{Enter}");
  await waitFor(() => expect(posts(requests, page.api)).toHaveLength(2));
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

describe("Header", () => {
  // /ui/component-header/account
  // /ui/component-header/show
  test("while the account is not answered, the account area is empty", async () => {
    api({ "GET /api/account": never });
    await visit();

    await screen.findByText(WELCOME.fr);
    expect(banner().queryByRole("link", { name: "Se connecter" })).toBeNull();
    expect(
      banner().queryByRole("link", { name: "Créer un compte" }),
    ).toBeNull();
    expect(
      banner().queryByRole("button", { name: "Se déconnecter" }),
    ).toBeNull();
    expect(
      banner().getByRole("button", { name: "English" }),
    ).toBeInTheDocument();
  });

  // /ui/component-header/show/no-login
  // /ui/component-header/app-name
  // /ui/component-header/sign-in
  // /ui/component-header/sign-up
  // /ui/component-header/language-switch
  // /users/operations/get-account/no-login
  test("signed out, it links to Sign in and Sign up", async () => {
    api({});
    await visit();

    const signIn = await banner().findByRole("link", { name: "Se connecter" });
    const signUp = banner().getByRole("link", { name: "Créer un compte" });
    expectInOrder([
      banner().getByRole("link", { name: "Prêt d'outils" }),
      signIn,
      signUp,
      banner().getByRole("button", { name: "English" }),
    ]);
    expect(
      banner().queryByRole("button", { name: "Se déconnecter" }),
    ).toBeNull();
    expect(
      banner().queryByRole("link", { name: "Mes associations" }),
    ).toBeNull();
  });

  // /ui/component-header/show/no-answer
  test.each([
    ["an error answer", () => json({}, 500)],
    ["a network failure", networkFailure],
  ])(
    "%s reads as signed out",
    async (_label, handler) => {
      api({ "GET /api/account": handler });
      await visit();

      expect(
        await banner().findByRole(
          "link",
          { name: "Se connecter" },
          { timeout: 15_000 },
        ),
      ).toBeInTheDocument();
    },
    20_000,
  );

  // /ui/component-header/show/signed-in
  // /ui/component-header/associations
  // /ui/component-header/login
  // /ui/component-header/sign-out
  // /users/operations/get-account/signed-in
  test("signed in, it shows My associations, the login and Sign out", async () => {
    api({ "GET /api/account": signedInAs("alice") });
    await visit();

    expect(
      await banner().findByRole("button", { name: "Se déconnecter" }),
    ).toBeInTheDocument();
    expect(
      banner().getByRole("link", { name: "Mes associations" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("banner")).toHaveTextContent("alice");
    expect(banner().queryByRole("link", { name: "Se connecter" })).toBeNull();
    expect(
      banner().queryByRole("link", { name: "Créer un compte" }),
    ).toBeNull();
  });

  // /ui/component-header/app-name
  // /ui/component-header/show/signed-in
  // /ui/component-header/language-switch
  test("shows the app name, the account area, then the language switch", async () => {
    api({ "GET /api/account": signedInAs("alice") });
    await visit();

    const signOut = await banner().findByRole("button", {
      name: "Se déconnecter",
    });
    expectInOrder([
      banner().getByRole("link", { name: "Prêt d'outils" }),
      banner().getByRole("link", { name: "Mes associations" }),
      banner().getByText("alice"),
      signOut,
      banner().getByRole("button", { name: "English" }),
    ]);
  });

  // /ui/component-header/associations
  // /ui/component-header/sign-out
  // /ui/component-header/sign-in
  // /ui/component-header/sign-up
  test("in English", async () => {
    localStorage.setItem("language", "en");
    api({ "GET /api/account": signedInAs("alice") });
    await visit();
    expect(
      await banner().findByRole("button", { name: "Sign out" }),
    ).toBeInTheDocument();
    expect(
      banner().getByRole("link", { name: "My associations" }),
    ).toBeInTheDocument();
    cleanup();

    api({});
    await visit();
    expect(
      await banner().findByRole("link", { name: "Sign in" }),
    ).toBeInTheDocument();
    expect(banner().getByRole("link", { name: "Sign up" })).toBeInTheDocument();
  });

  // /ui/component-header/sign-in-click
  test("Sign in opens the Sign-in page", async () => {
    api({});
    const user = userEvent.setup();
    await visit();

    await user.click(
      await banner().findByRole("link", { name: "Se connecter" }),
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: "Se connecter" }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/signin");
  });

  // /ui/component-header/sign-up-click
  test("Sign up opens the Sign-up page", async () => {
    api({});
    const user = userEvent.setup();
    await visit();

    await user.click(
      await banner().findByRole("link", { name: "Créer un compte" }),
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: "Créer un compte" }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/signup");
  });

  // /ui/component-header/app-name-click
  test("the app name opens the Home page", async () => {
    api({});
    const user = userEvent.setup();
    await visit("/signin");

    await user.click(
      await screen.findByRole("link", { name: "Prêt d'outils" }),
    );

    expect(await screen.findByText(WELCOME.fr)).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
  });

  // /ui/component-header/sign-out-click
  // /ui/component-header/sign-out-click/ended
  // /ui/component-header/show
  // /ui/component-header/show/no-login
  test("Sign out runs Sign out, stays on the page, and reads the account again", async () => {
    const requests = api({
      "GET /api/account": accountAnswers(signedInAs("alice"), signedOut),
      "POST /api/signout": noContent,
    });
    const user = userEvent.setup();
    await visit("/signin");

    await user.click(
      await screen.findByRole("button", { name: "Se déconnecter" }),
    );

    expect(
      await banner().findByRole("link", { name: "Se connecter" }),
    ).toBeInTheDocument();
    const signOuts = posts(requests, "/api/signout");
    expect(signOuts).toHaveLength(1);
    expect(signOuts[0]?.contentType).toMatch(/^application\/json/);
    expect(accountReads(requests)).toBeGreaterThanOrEqual(2);
    expect(window.location.pathname).toBe("/signin");
  });

  // /ui/component-header/sign-out-click/no-answer
  // /ui/component-header/show
  test("Sign out without an answer stays on the page, and reads the account again", async () => {
    const requests = api({
      "GET /api/account": accountAnswers(signedInAs("alice"), signedOut),
      "POST /api/signout": networkFailure,
    });
    const user = userEvent.setup();
    await visit("/signin");

    await user.click(
      await screen.findByRole("button", { name: "Se déconnecter" }),
    );

    expect(
      await banner().findByRole("link", { name: "Se connecter" }),
    ).toBeInTheDocument();
    expect(posts(requests, "/api/signout")).toHaveLength(1);
    expect(accountReads(requests)).toBeGreaterThanOrEqual(2);
    expect(window.location.pathname).toBe("/signin");
  });

  // /ui/component-header/sign-out-click/ended
  // /ui/component-header/show
  test("while the account is read again after Sign out, the account area is empty", async () => {
    api({
      "GET /api/account": accountAnswers(signedInAs("alice"), never),
      "POST /api/signout": noContent,
    });
    const user = userEvent.setup();
    await visit();

    await user.click(
      await banner().findByRole("button", { name: "Se déconnecter" }),
    );

    await waitFor(() =>
      expect(
        banner().queryByRole("button", { name: "Se déconnecter" }),
      ).toBeNull(),
    );
    expect(screen.getByRole("banner")).not.toHaveTextContent("alice");
    expect(banner().queryByRole("link", { name: "Se connecter" })).toBeNull();
    expect(
      banner().queryByRole("link", { name: "Créer un compte" }),
    ).toBeNull();
  });

  // /ui/component-header/show
  test("moving between pages keeps the account area, without reading it again", async () => {
    const requests = api({ "GET /api/account": signedInAs("alice") });
    const user = userEvent.setup();
    await visit("/signin");
    await banner().findByRole("button", { name: "Se déconnecter" });

    await user.click(main().getByRole("link", { name: "Créer un compte" }));
    await screen.findByRole("heading", { level: 1, name: "Créer un compte" });
    await user.click(banner().getByRole("link", { name: "Prêt d'outils" }));
    await screen.findByText(WELCOME.fr);

    expect(window.location.pathname).toBe("/");
    expect(screen.getByRole("banner")).toHaveTextContent("alice");
    expect(
      banner().getByRole("button", { name: "Se déconnecter" }),
    ).toBeInTheDocument();
    expect(accountReads(requests)).toBe(1);
  });

  // /ui/component-header/language-switch-click
  // /ui/component-header/language-switch-click/chosen
  test("the language switch works on the Sign-in page", async () => {
    api({});
    const user = userEvent.setup();
    await visit("/signin");

    await user.click(await screen.findByRole("button", { name: "English" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Sign in" }),
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
    expect(window.location.pathname).toBe("/signin");
  });
});

describe("Sign-up page", () => {
  // /ui/page-sign-up/title
  // /ui/page-sign-up/header
  // /ui/page-sign-up/heading
  // /ui/page-sign-up/form
  // /ui/page-sign-up/message
  // /ui/page-sign-up/other
  // /ui/component-credentials-form/login
  // /ui/component-credentials-form/password
  // /ui/component-credentials-form/button
  test("shows its form, in French", async () => {
    api({});
    await visit("/signup");

    const heading = await screen.findByRole("heading", {
      level: 1,
      name: "Créer un compte",
    });
    await waitFor(() => expect(document.title).toBe("Créer un compte"));
    expect(
      banner().getByRole("button", { name: "English" }),
    ).toBeInTheDocument();
    const login = main().getByLabelText("Identifiant");
    const password = main().getByLabelText("Mot de passe");
    expect(login).toHaveValue("");
    expect(password).toHaveValue("");
    expect(password).toHaveAttribute("type", "password");
    expect(message()).toBeNull();
    expectInOrder([
      screen.getByRole("banner"),
      heading,
      login,
      password,
      main().getByRole("button", { name: "Créer le compte" }),
      main().getByRole("link", { name: "Se connecter" }),
    ]);
  });

  // /ui/page-sign-up/title
  // /ui/page-sign-up/heading
  // /ui/page-sign-up/form
  // /ui/page-sign-up/other
  // /ui/component-credentials-form/login
  // /ui/component-credentials-form/password
  test("shows its form, in English", async () => {
    localStorage.setItem("language", "en");
    api({});
    await visit("/signup");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Sign up" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe("Sign up"));
    expect(main().getByLabelText("Login")).toBeInTheDocument();
    expect(main().getByLabelText("Password")).toBeInTheDocument();
    expect(
      main().getByRole("button", { name: "Create account" }),
    ).toBeInTheDocument();
    expect(main().getByRole("link", { name: "Sign in" })).toBeInTheDocument();
  });

  // /ui/page-sign-up/form-submit
  // /ui/page-sign-up/form-submit/created
  // /ui/component-credentials-form/submit
  // /ui/component-header/show
  // /ui/component-header/show/signed-in
  test("a valid form runs Sign up, then opens the Home page", async () => {
    const requests = api({
      "GET /api/account": accountAnswers(signedOut, signedInAs("alice")),
      "POST /api/signup": () => json({ login: "alice" }, 201),
    });
    await visit("/signup");
    await banner().findByRole("link", { name: "Se connecter" });
    const user = await fill("Alice", "correct horse");

    await user.click(main().getByRole("button", { name: "Créer le compte" }));

    expect(await screen.findByText(WELCOME.fr)).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
    expect(
      await banner().findByRole("button", { name: "Se déconnecter" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("banner")).toHaveTextContent("alice");
    const signUps = posts(requests, "/api/signup");
    expect(signUps).toHaveLength(1);
    expect(signUps[0]?.body).toEqual({
      login: "Alice",
      password: "correct horse",
    });
    expect(signUps[0]?.contentType).toMatch(/^application\/json/);
  });

  // /ui/page-sign-up/form-submit
  // /users/model/login/form
  // /users/model/password/length
  test.each([
    ["abc", "x".repeat(8)],
    ["a".repeat(32), "x".repeat(256)],
    ["A.b_c-9", "correct horse"],
    ["alice", "😀".repeat(8)],
    ["alice", "😀".repeat(256)],
    ["alice", "é".repeat(256)],
  ])(
    "the login %j with a valid password is submitted",
    async (login, password) => {
      const requests = api({
        "POST /api/signup": () => json({ login: login.toLowerCase() }, 201),
      });
      await visit("/signup");
      await screen.findByRole("heading", { level: 1, name: "Créer un compte" });
      const user = await fill(login, password);

      await user.click(main().getByRole("button", { name: "Créer le compte" }));

      await waitFor(() =>
        expect(posts(requests, "/api/signup")).toHaveLength(1),
      );
      expect(posts(requests, "/api/signup")[0]?.body).toEqual({
        login,
        password,
      });
    },
  );

  // /ui/component-credentials-form/submit
  test("Enter in the password field submits the form", async () => {
    const requests = api({
      "POST /api/signup": () => json({ login: "alice" }, 201),
    });
    await visit("/signup");
    await screen.findByRole("heading", { level: 1, name: "Créer un compte" });
    const user = await fill("alice", "correct horse");

    await user.keyboard("{Enter}");

    await waitFor(() => expect(posts(requests, "/api/signup")).toHaveLength(1));
  });

  // /ui/page-sign-up/form-submit/login
  // /users/model/login/form
  test.each(["", "ab", "a".repeat(33), "andré", "a b", "alice@home"])(
    "the login %j is refused without a request",
    async (login) => {
      const requests = api({});
      await visit("/signup");
      await screen.findByRole("heading", { level: 1, name: "Créer un compte" });
      const user = await fill(login, "correct horse");

      await user.click(main().getByRole("button", { name: "Créer le compte" }));

      await messageText();
      expect(posts(requests, "/api/signup")).toHaveLength(0);
      expect(window.location.pathname).toBe("/signup");
    },
  );

  // /ui/page-sign-up/form-submit/password
  // /users/model/password/length
  test.each(["", "seven77", "x".repeat(257), "😀".repeat(4), "é".repeat(257)])(
    "the password %j is refused without a request",
    async (password) => {
      const requests = api({});
      await visit("/signup");
      await screen.findByRole("heading", { level: 1, name: "Créer un compte" });
      const user = await fill("alice", password);

      await user.click(main().getByRole("button", { name: "Créer le compte" }));

      await messageText();
      expect(posts(requests, "/api/signup")).toHaveLength(0);
    },
  );

  // /ui/page-sign-up/form-submit/login
  // /ui/page-sign-up/form-submit/password
  test("the login message comes first, and differs from the password's", async () => {
    const loginMessage = await signUpMessage("ab", "correct horse");
    const passwordMessage = await signUpMessage("alice", "short");
    const bothMessage = await signUpMessage("ab", "short");

    expect(passwordMessage).not.toBe(loginMessage);
    expect(bothMessage).toBe(loginMessage);
  });

  // /ui/page-sign-up/form-submit/taken
  // /ui/page-sign-up/form-submit/no-answer
  test("a taken login and a failure show different messages", async () => {
    const taken = await signUpMessage("alice", "correct horse", () =>
      json({ error: "login-taken" }, 409),
    );

    const failures: Handler[] = [
      () => json({}, 500),
      () => json({ detail: [] }, 422),
      networkFailure,
    ];
    for (const failure of failures) {
      const failed = await signUpMessage("alice", "correct horse", failure);
      expect(failed).not.toBe(taken);
    }
  });

  // /ui/page-sign-up/form-submit/no-answer
  test.each([
    ["fr", "Identifiant", "Mot de passe", "Créer le compte"],
    ["en", "Login", "Password", "Create account"],
  ] as const)(
    "without an answer, the message says so, in %s",
    async (language, loginLabel, passwordLabel, button) => {
      localStorage.setItem("language", language);
      api({ "POST /api/signup": networkFailure });
      await visit("/signup");
      const user = userEvent.setup();
      await user.type(await screen.findByLabelText(loginLabel), "alice");
      await user.type(screen.getByLabelText(passwordLabel), "correct horse");

      await user.click(main().getByRole("button", { name: button }));

      expectNoAnswer(await messageText(), language);
      expect(window.location.pathname).toBe("/signup");
    },
  );

  // /ui/general/undefined-answer
  test.each([
    ["fr", "Identifiant", "Mot de passe", "Créer le compte"],
    ["en", "Login", "Password", "Create account"],
  ] as const)(
    "an error answer shows the message of no answer, in %s",
    async (language, loginLabel, passwordLabel, button) => {
      localStorage.setItem("language", language);
      api({ "POST /api/signup": () => json({}, 500) });
      await visit("/signup");
      const user = userEvent.setup();
      await user.type(await screen.findByLabelText(loginLabel), "alice");
      await user.type(screen.getByLabelText(passwordLabel), "correct horse");

      await user.click(main().getByRole("button", { name: button }));

      expectNoAnswer(await messageText(), language);
    },
  );

  // /ui/page-sign-up/form
  // /ui/component-credentials-form/button
  // /ui/component-credentials-form/busy-enter
  test.each([
    ["a refusal", () => json({ error: "login-taken" }, 409)],
    ["a network failure", networkFailure],
  ])(
    "until its answer, %s, the form is not submitted again",
    async (_label, answeredBy) => {
      await expectRunsOnce(
        { path: "/signup", api: "/api/signup", button: "Créer le compte" },
        answeredBy,
      );
    },
  );

  // /ui/page-sign-up/form
  test.each([
    ["login", "ab", "correct horse"],
    ["password", "alice", "short"],
  ])(
    "a %s refused without a request leaves the button enabled",
    async (_label, login, password) => {
      api({});
      await visit("/signup");
      await screen.findByRole("heading", { level: 1, name: "Créer un compte" });
      const user = await fill(login, password);

      await user.click(main().getByRole("button", { name: "Créer le compte" }));

      await messageText();
      expect(
        main().getByRole("button", { name: "Créer le compte" }),
      ).toBeEnabled();
    },
  );

  // /ui/page-sign-up/other-click
  test("Sign in opens the Sign-in page", async () => {
    api({});
    const user = userEvent.setup();
    await visit("/signup");

    await user.click(await main().findByRole("link", { name: "Se connecter" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Se connecter" }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/signin");
  });
});

describe("Sign-in page", () => {
  // /ui/page-sign-in/title
  // /ui/page-sign-in/header
  // /ui/page-sign-in/heading
  // /ui/page-sign-in/form
  // /ui/page-sign-in/message
  // /ui/page-sign-in/other
  test("shows its form, in French", async () => {
    api({});
    await visit("/signin");

    const heading = await screen.findByRole("heading", {
      level: 1,
      name: "Se connecter",
    });
    await waitFor(() => expect(document.title).toBe("Se connecter"));
    expect(
      banner().getByRole("button", { name: "English" }),
    ).toBeInTheDocument();
    const login = main().getByLabelText("Identifiant");
    const password = main().getByLabelText("Mot de passe");
    expect(login).toHaveValue("");
    expect(password).toHaveValue("");
    expect(password).toHaveAttribute("type", "password");
    expect(message()).toBeNull();
    expectInOrder([
      screen.getByRole("banner"),
      heading,
      login,
      password,
      main().getByRole("button", { name: "Se connecter" }),
      main().getByRole("link", { name: "Créer un compte" }),
    ]);
  });

  // /ui/page-sign-in/title
  // /ui/page-sign-in/heading
  // /ui/page-sign-in/form
  // /ui/page-sign-in/other
  test("shows its form, in English", async () => {
    localStorage.setItem("language", "en");
    api({});
    await visit("/signin");

    expect(
      await screen.findByRole("heading", { level: 1, name: "Sign in" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe("Sign in"));
    expect(main().getByLabelText("Login")).toBeInTheDocument();
    expect(main().getByLabelText("Password")).toBeInTheDocument();
    expect(main().getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(main().getByRole("link", { name: "Sign up" })).toBeInTheDocument();
  });

  // /ui/page-sign-in/form-submit
  // /ui/page-sign-in/form-submit/signed-in
  // /ui/component-credentials-form/submit
  // /ui/component-header/show
  // /ui/component-header/show/signed-in
  test("the form runs Sign in as typed, then opens the Home page", async () => {
    const requests = api({
      "GET /api/account": accountAnswers(signedOut, signedInAs("alice")),
      "POST /api/signin": () => json({ login: "alice" }),
    });
    await visit("/signin");
    await banner().findByRole("link", { name: "Se connecter" });
    // No rule is checked before the request.
    const user = await fill("ALICE", "short");

    await user.click(main().getByRole("button", { name: "Se connecter" }));

    expect(await screen.findByText(WELCOME.fr)).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
    expect(
      await banner().findByRole("button", { name: "Se déconnecter" }),
    ).toBeInTheDocument();
    const signIns = posts(requests, "/api/signin");
    expect(signIns).toHaveLength(1);
    expect(signIns[0]?.body).toEqual({ login: "ALICE", password: "short" });
    expect(signIns[0]?.contentType).toMatch(/^application\/json/);
  });

  // /ui/component-credentials-form/submit
  test("Enter in the login field submits the form", async () => {
    const requests = api({
      "POST /api/signin": () => json({ login: "alice" }),
    });
    await visit("/signin");
    await screen.findByRole("heading", { level: 1, name: "Se connecter" });
    const user = await fill("", "correct horse");

    await user.type(main().getByLabelText("Identifiant"), "alice{Enter}");

    await waitFor(() => expect(posts(requests, "/api/signin")).toHaveLength(1));
    expect(posts(requests, "/api/signin")[0]?.body).toEqual({
      login: "alice",
      password: "correct horse",
    });
  });

  // /ui/page-sign-in/form-submit/unknown
  // /ui/page-sign-in/form-submit/lock
  // /ui/page-sign-in/form-submit/wrong
  // /ui/page-sign-in/form-submit/locked
  // /ui/page-sign-in/form-submit/no-answer
  test("wrong credentials, a lock and a failure show three different messages", async () => {
    const texts = [
      await signInMessage(() => json({ error: "wrong-credentials" }, 401)),
      await signInMessage(() => json({ error: "locked" }, 429)),
      await signInMessage(() => json({}, 500)),
    ];
    expect(new Set(texts).size).toBe(3);
  });

  // /ui/page-sign-in/form-submit/no-answer
  test.each([
    ["a network failure", networkFailure],
    ["a malformed refusal", () => json({ detail: [] }, 422)],
  ])("%s shows a failure message", async (_label, handler) => {
    const wrong = await signInMessage(() =>
      json({ error: "wrong-credentials" }, 401),
    );
    const locked = await signInMessage(() => json({ error: "locked" }, 429));

    const failed = await signInMessage(handler);
    expect(failed).not.toBe(wrong);
    expect(failed).not.toBe(locked);
  });

  // /ui/page-sign-in/form-submit/no-answer
  test.each([
    ["fr", "Identifiant", "Mot de passe", "Se connecter"],
    ["en", "Login", "Password", "Sign in"],
  ] as const)(
    "without an answer, the message says so, in %s",
    async (language, loginLabel, passwordLabel, button) => {
      localStorage.setItem("language", language);
      api({ "POST /api/signin": networkFailure });
      await visit("/signin");
      const user = userEvent.setup();
      await user.type(await screen.findByLabelText(loginLabel), "alice");
      await user.type(screen.getByLabelText(passwordLabel), "correct horse");

      await user.click(main().getByRole("button", { name: button }));

      expectNoAnswer(await messageText(), language);
      expect(window.location.pathname).toBe("/signin");
    },
  );

  // /ui/page-sign-in/form
  // /ui/component-credentials-form/button
  // /ui/component-credentials-form/busy-enter
  test.each([
    ["a refusal", () => json({ error: "wrong-credentials" }, 401)],
    ["a network failure", networkFailure],
  ])(
    "until its answer, %s, the form is not submitted again",
    async (_label, answeredBy) => {
      await expectRunsOnce(
        { path: "/signin", api: "/api/signin", button: "Se connecter" },
        answeredBy,
      );
    },
  );

  // /ui/page-sign-in/other-click
  test("Sign up opens the Sign-up page", async () => {
    api({});
    const user = userEvent.setup();
    await visit("/signin");

    await user.click(
      await main().findByRole("link", { name: "Créer un compte" }),
    );

    expect(
      await screen.findByRole("heading", { level: 1, name: "Créer un compte" }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/signup");
  });
});
