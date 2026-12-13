import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  ANSWERED,
  expectNoUnexpectedRequest,
  greetingAnswered,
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
    "GET /api/greeting": greetingAnswered,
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
  // /ui/header/loading
  test("while the account is not answered, the account area is empty", async () => {
    api({ "GET /api/account": never });
    await visit();

    await screen.findByText(ANSWERED.fr);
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

  // /ui/header/signed-out
  // /operations/get-account/signed-out
  test("signed out, it links to Sign in and Sign up", async () => {
    api({});
    await visit();

    expect(
      await banner().findByRole("link", { name: "Se connecter" }),
    ).toBeInTheDocument();
    expect(
      banner().getByRole("link", { name: "Créer un compte" }),
    ).toBeInTheDocument();
    expect(
      banner().queryByRole("button", { name: "Se déconnecter" }),
    ).toBeNull();
  });

  // /ui/header/signed-out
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

  // /ui/header/signed-in
  // /operations/get-account/signed-in
  test("signed in, it shows the login and Sign out", async () => {
    api({ "GET /api/account": signedInAs("alice") });
    await visit();

    expect(
      await banner().findByRole("button", { name: "Se déconnecter" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("banner")).toHaveTextContent("alice");
    expect(banner().queryByRole("link", { name: "Se connecter" })).toBeNull();
    expect(
      banner().queryByRole("link", { name: "Créer un compte" }),
    ).toBeNull();
  });

  // /ui/header/app-name
  // /ui/header/signed-in
  // /ui/header/language-switch
  test("shows the app name, the account area, then the language switch", async () => {
    api({ "GET /api/account": signedInAs("alice") });
    await visit();

    const signOut = await banner().findByRole("button", {
      name: "Se déconnecter",
    });
    expectInOrder([
      banner().getByRole("link", { name: "Prêt d'outils" }),
      banner().getByText("alice"),
      signOut,
      banner().getByRole("button", { name: "English" }),
    ]);
  });

  // /ui/header/signed-in
  // /ui/header/signed-out
  test("in English", async () => {
    localStorage.setItem("language", "en");
    api({ "GET /api/account": signedInAs("alice") });
    await visit();
    expect(
      await banner().findByRole("button", { name: "Sign out" }),
    ).toBeInTheDocument();
    cleanup();

    api({});
    await visit();
    expect(
      await banner().findByRole("link", { name: "Sign in" }),
    ).toBeInTheDocument();
    expect(banner().getByRole("link", { name: "Sign up" })).toBeInTheDocument();
  });

  // /ui/header/sign-in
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

  // /ui/header/sign-up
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

  // /ui/header/app-name
  test("the app name opens the Home page", async () => {
    api({});
    const user = userEvent.setup();
    await visit("/signin");

    await user.click(
      await screen.findByRole("link", { name: "Prêt d'outils" }),
    );

    expect(await screen.findByText(ANSWERED.fr)).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
  });

  // /ui/header/sign-out
  // /ui/header/signed-out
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

  // /ui/header/switch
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
  // /ui/sign-up-page/title
  // /ui/sign-up-page/header
  // /ui/sign-up-page/heading
  // /ui/sign-up-page/form
  // /ui/sign-up-page/none
  // /ui/sign-up-page/other
  // /ui/credentials-form/login
  // /ui/credentials-form/password
  // /ui/credentials-form/button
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

  // /ui/sign-up-page/title
  // /ui/sign-up-page/heading
  // /ui/sign-up-page/form
  // /ui/sign-up-page/other
  // /ui/credentials-form/login
  // /ui/credentials-form/password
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

  // /ui/sign-up-page/submit
  // /ui/credentials-form/submit
  // /ui/header/signed-in
  test("a valid form runs Sign up, then opens the Home page", async () => {
    const requests = api({
      "GET /api/account": accountAnswers(signedOut, signedInAs("alice")),
      "POST /api/signup": () => json({ login: "alice" }, 201),
    });
    await visit("/signup");
    await banner().findByRole("link", { name: "Se connecter" });
    const user = await fill("Alice", "correct horse");

    await user.click(main().getByRole("button", { name: "Créer le compte" }));

    expect(await screen.findByText(ANSWERED.fr)).toBeInTheDocument();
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

  // /ui/sign-up-page/submit
  // /model/login/form
  // /model/password/length
  test.each([
    ["abc", "x".repeat(8)],
    ["a".repeat(32), "x".repeat(256)],
    ["A.b_c-9", "correct horse"],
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

  // /ui/credentials-form/submit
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

  // /ui/sign-up-page/invalid-login
  // /model/login/form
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

  // /ui/sign-up-page/invalid-password
  // /model/password/length
  test.each(["", "seven77", "x".repeat(257)])(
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

  // /ui/sign-up-page/invalid-login
  // /ui/sign-up-page/invalid-password
  test("the login message comes first, and differs from the password's", async () => {
    const loginMessage = await signUpMessage("ab", "correct horse");
    const passwordMessage = await signUpMessage("alice", "short");
    const bothMessage = await signUpMessage("ab", "short");

    expect(passwordMessage).not.toBe(loginMessage);
    expect(bothMessage).toBe(loginMessage);
  });

  // /ui/sign-up-page/taken
  // /ui/sign-up-page/failed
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

  // /ui/sign-up-page/sign-in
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
  // /ui/sign-in-page/title
  // /ui/sign-in-page/header
  // /ui/sign-in-page/heading
  // /ui/sign-in-page/form
  // /ui/sign-in-page/none
  // /ui/sign-in-page/other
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

  // /ui/sign-in-page/title
  // /ui/sign-in-page/heading
  // /ui/sign-in-page/form
  // /ui/sign-in-page/other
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

  // /ui/sign-in-page/submit
  // /ui/credentials-form/submit
  // /ui/header/signed-in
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

    expect(await screen.findByText(ANSWERED.fr)).toBeInTheDocument();
    expect(window.location.pathname).toBe("/");
    expect(
      await banner().findByRole("button", { name: "Se déconnecter" }),
    ).toBeInTheDocument();
    const signIns = posts(requests, "/api/signin");
    expect(signIns).toHaveLength(1);
    expect(signIns[0]?.body).toEqual({ login: "ALICE", password: "short" });
    expect(signIns[0]?.contentType).toMatch(/^application\/json/);
  });

  // /ui/credentials-form/submit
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

  // /ui/sign-in-page/wrong
  // /ui/sign-in-page/locked
  // /ui/sign-in-page/failed
  test("wrong credentials, a lock and a failure show three different messages", async () => {
    const texts = [
      await signInMessage(() => json({ error: "wrong-credentials" }, 401)),
      await signInMessage(() => json({ error: "locked" }, 429)),
      await signInMessage(() => json({}, 500)),
    ];
    expect(new Set(texts).size).toBe(3);
  });

  // /ui/sign-in-page/failed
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

  // /ui/sign-in-page/sign-up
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
