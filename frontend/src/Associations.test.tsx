import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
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

// The texts of the content area other than its quoted labels are free:
// they are found as the text of <main> left once the heading, the labels
// and the buttons are taken out.

const HEADING = "Mes associations";
const FIELD = "Nom de l'association";
const CREATE = "Créer l'association";

function banner() {
  return within(screen.getByRole("banner"));
}

function main() {
  return within(screen.getByRole("main"));
}

/** The message of the page: the element of role "alert" in <main>. */
function message(): HTMLElement | null {
  return main().queryByRole("alert");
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

/** The text of <main> without the given quoted texts. */
function freeText(...quoted: string[]): string {
  let text = screen.getByRole("main").textContent ?? "";
  for (const part of quoted) {
    text = text.replace(part, "");
  }
  return text.trim();
}

/** The element holding the first free text of <main>: text outside the
 * heading, labels, buttons, links, list and message. */
function freeTextElement(): HTMLElement {
  const root = screen.getByRole("main");
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement as HTMLElement;
    const quoted = parent.closest("h1, label, button, a, ul, ol, [role=alert]");
    if (node.textContent?.trim() && !quoted) {
      return parent;
    }
  }
  throw new Error("No free text in <main>");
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

function count(requests: ApiRequest[], method: string, path: string) {
  return requests.filter(
    (request) => request.method === method && request.path === path,
  ).length;
}

function creations(requests: ApiRequest[]) {
  return requests.filter(
    (request) =>
      request.method === "POST" && request.path === "/api/associations",
  );
}

/** Answers each call in turn, then keeps the last answer. */
function inTurn(...answers: Handler[]): Handler {
  let call = 0;
  return (request) => {
    const handler = answers[Math.min(call, answers.length - 1)] as Handler;
    call += 1;
    return handler(request);
  };
}

/** A slug of the valid form for each name; the page only passes it on. */
function slugOf(name: string): string {
  return `slug-${name.length}-${name.charCodeAt(0)}`;
}

const names =
  (...list: string[]): Handler =>
  () =>
    json({ associations: list.map((name) => ({ name, slug: slugOf(name) })) });

const listSignedOut: Handler = () => json({ error: "signed-out" }, 401);

function api(routes: Routes) {
  return stubApi({
    "GET /api/account": signedInAs("alice"),
    ...routes,
  });
}

async function pageOpened() {
  await screen.findByRole("heading", { level: 1, name: HEADING });
}

/** The form is shown: waits for its field. */
async function form() {
  return main().findByLabelText(FIELD);
}

function expectNoForm() {
  expect(main().queryByLabelText(FIELD)).toBeNull();
  expect(main().queryByRole("button", { name: CREATE })).toBeNull();
}

async function expectSignInNeeded() {
  const signIn = await main().findByRole("link", { name: "Se connecter" });
  expect(freeText(HEADING, "Se connecter")).not.toBe("");
  expectInOrder([
    main().getByRole("heading", { level: 1, name: HEADING }),
    signIn,
  ]);
  expect(main().queryByRole("list")).toBeNull();
  expectNoForm();
}

function listed(): string[] {
  return main()
    .getAllByRole("listitem")
    .map((item) => item.textContent?.trim() ?? "");
}

/** Types `name` and clicks Create, with Create answering by `handler`;
 * returns the requests and the user. */
async function submit(name: string, handler: Handler, routes: Routes = {}) {
  const requests = api({
    "GET /api/associations": names("Outils partagés"),
    "POST /api/associations": handler,
    ...routes,
  });
  await visit("/associations");
  const user = userEvent.setup();
  await user.type(await form(), name);
  await user.click(main().getByRole("button", { name: CREATE }));
  return { requests, user };
}

/** The message shown when Create answers by `handler`. */
async function createMessage(handler: Handler): Promise<string> {
  await submit("Atelier Villeray", handler);
  const text = await messageText();
  expectInOrder([
    main().getByRole("button", { name: CREATE }),
    message() as HTMLElement,
  ]);
  expect(listed()).toEqual(["Outils partagés"]);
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
  // /ui/component-header/associations-click
  test("My associations opens the My associations page", async () => {
    api({ "GET /api/associations": names() });
    const user = userEvent.setup();
    await visit();

    await user.click(
      await banner().findByRole("link", { name: "Mes associations" }),
    );

    await pageOpened();
    expect(window.location.pathname).toBe("/associations");
  });

  // /ui/component-header/show
  // /ui/page-my-associations/show/signed-out
  test("a signed-out list reads the account again", async () => {
    const requests = api({
      "GET /api/account": inTurn(signedInAs("alice"), signedOut),
      "GET /api/associations": listSignedOut,
    });
    await visit("/associations");

    expect(
      await banner().findByRole("link", { name: "Se connecter" }),
    ).toBeInTheDocument();
    expect(count(requests, "GET", "/api/account")).toBeGreaterThanOrEqual(2);
  });

  // /ui/component-header/show
  // /ui/page-my-associations/create-click/signed-out
  test("a signed-out creation reads the account again", async () => {
    const { requests } = await submit(
      "Atelier Villeray",
      () => json({ error: "signed-out" }, 401),
      { "GET /api/account": inTurn(signedInAs("alice"), signedOut) },
    );

    expect(
      await banner().findByRole("link", { name: "Se connecter" }),
    ).toBeInTheDocument();
    expect(count(requests, "GET", "/api/account")).toBeGreaterThanOrEqual(2);
  });
});

describe("My associations page", () => {
  // /ui/page-my-associations/title
  // /ui/page-my-associations/header
  // /ui/page-my-associations/heading
  // /ui/page-my-associations/content
  // /ui/page-my-associations/show
  test("while the list is not answered, the content area is empty", async () => {
    const requests = api({ "GET /api/associations": never });
    await visit("/associations");

    const heading = await screen.findByRole("heading", {
      level: 1,
      name: HEADING,
    });
    await waitFor(() => expect(document.title).toBe(HEADING));
    expectInOrder([screen.getByRole("banner"), heading]);
    await waitFor(() =>
      expect(count(requests, "GET", "/api/associations")).toBe(1),
    );
    expect(freeText(HEADING)).toBe("");
    expectNoForm();
    expect(main().queryByRole("link")).toBeNull();
  });

  // /ui/page-my-associations/show
  // /ui/page-my-associations/show/result
  // /ui/page-my-associations/list
  // /ui/page-my-associations/creation
  // /ui/page-my-associations/name
  // /ui/page-my-associations/create
  // /ui/page-my-associations/message
  // /operations/list-associations/result
  test("lists the names in their order, then the form", async () => {
    api({
      "GET /api/associations": names(
        "Atelier Rosemont",
        "outils partagés",
        "Zèbre",
      ),
    });
    await visit("/associations");

    const field = await form();
    expect(listed()).toEqual(["Atelier Rosemont", "outils partagés", "Zèbre"]);
    // Each name is a link.
    expect(
      main()
        .getAllByRole("listitem")
        .map((item) => within(item).getByRole("link").textContent?.trim()),
    ).toEqual(["Atelier Rosemont", "outils partagés", "Zèbre"]);
    expect(field).toHaveValue("");
    expect(message()).toBeNull();
    expectInOrder([
      main().getByRole("heading", { level: 1, name: HEADING }),
      main().getByRole("list"),
      field,
      main().getByRole("button", { name: CREATE }),
    ]);
  });

  // /ui/page-my-associations/open
  test("a name opens the Association page of its slug", async () => {
    api({
      "GET /api/associations": names("Atelier Rosemont", "Outils partagés"),
      "GET /api/associations/slug-15-79": never,
    });
    const user = userEvent.setup();
    await visit("/associations");
    await form();

    await user.click(main().getByRole("link", { name: "Outils partagés" }));

    await waitFor(() =>
      expect(window.location.pathname).toBe("/associations/slug-15-79"),
    );
    expect(
      screen.queryByRole("heading", { level: 1, name: HEADING }),
    ).toBeNull();
  });

  // /ui/page-my-associations/show/result
  // /ui/page-my-associations/none
  // /ui/page-my-associations/creation
  test("with no association, it says so, then shows the form", async () => {
    api({ "GET /api/associations": names() });
    await visit("/associations");

    const field = await form();
    expect(main().queryByRole("list")).toBeNull();
    expect(main().queryAllByRole("listitem")).toEqual([]);
    expect(freeText(HEADING, FIELD, CREATE)).not.toBe("");
    expectInOrder([
      main().getByRole("heading", { level: 1, name: HEADING }),
      freeTextElement(),
      field,
      main().getByRole("button", { name: CREATE }),
    ]);
  });

  // /ui/page-my-associations/show/signed-out
  // /ui/page-my-associations/sign-in-needed
  // /ui/page-my-associations/sign-in
  // /operations/list-associations/signed-out
  test("signed out, it asks to sign in", async () => {
    api({
      "GET /api/account": signedOut,
      "GET /api/associations": listSignedOut,
    });
    await visit("/associations");

    await expectSignInNeeded();
  });

  // /ui/page-my-associations/show/no-answer
  // /ui/page-my-associations/unavailable
  // /ui/general/undefined-answer
  test.each([
    ["an error answer", () => json({}, 500)],
    ["a network failure", networkFailure],
  ])(
    "%s shows that the list is unavailable",
    async (_label, handler) => {
      api({ "GET /api/associations": handler });
      await visit("/associations");
      await pageOpened();

      await waitFor(() => expect(freeText(HEADING)).not.toBe(""), {
        timeout: 15_000,
      });
      expectNoForm();
      expect(main().queryByRole("list")).toBeNull();
      expect(main().queryByRole("link")).toBeNull();
    },
    20_000,
  );

  // /ui/page-my-associations/show/no-answer
  // /ui/page-my-associations/show/result
  test("the unavailable text differs from the no-association text", async () => {
    api({ "GET /api/associations": names() });
    await visit("/associations");
    await form();
    const none = freeText(HEADING, FIELD, CREATE);
    cleanup();

    api({ "GET /api/associations": () => json({}, 500) });
    await visit("/associations");
    await pageOpened();
    await waitFor(() => expect(freeText(HEADING)).not.toBe(""), {
      timeout: 15_000,
    });
    expect(freeText(HEADING)).not.toBe(none);
  }, 20_000);

  // /ui/page-my-associations/title
  // /ui/page-my-associations/heading
  // /ui/page-my-associations/name
  // /ui/page-my-associations/create
  // /ui/page-my-associations/sign-in
  test("in English", async () => {
    localStorage.setItem("language", "en");
    api({ "GET /api/associations": names("Outils partagés") });
    await visit("/associations");

    expect(
      await screen.findByRole("heading", { level: 1, name: "My associations" }),
    ).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe("My associations"));
    expect(
      await main().findByLabelText("Association name"),
    ).toBeInTheDocument();
    expect(
      main().getByRole("button", { name: "Create association" }),
    ).toBeInTheDocument();
    cleanup();

    api({
      "GET /api/account": signedOut,
      "GET /api/associations": listSignedOut,
    });
    await visit("/associations");
    expect(
      await main().findByRole("link", { name: "Sign in" }),
    ).toBeInTheDocument();
  });

  // /ui/page-my-associations/sign-in-click
  test("Sign in opens the Sign-in page", async () => {
    api({
      "GET /api/account": signedOut,
      "GET /api/associations": listSignedOut,
    });
    const user = userEvent.setup();
    await visit("/associations");

    await user.click(await main().findByRole("link", { name: "Se connecter" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Se connecter" }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/signin");
  });

  // /ui/page-my-associations/show
  // /ui/page-my-associations/show/signed-out
  // /ui/component-header/sign-out-click/ended
  // /ui/component-header/sign-out-click/no-answer
  test.each([
    ["ended", noContent],
    ["no-answer", networkFailure],
  ])("Sign out (%s) reads the list again", async (_label, signOut) => {
    const requests = api({
      "GET /api/account": inTurn(signedInAs("alice"), signedOut),
      "GET /api/associations": inTurn(names("Outils partagés"), listSignedOut),
      "POST /api/signout": signOut,
    });
    const user = userEvent.setup();
    await visit("/associations");
    await form();

    await user.click(banner().getByRole("button", { name: "Se déconnecter" }));

    await expectSignInNeeded();
    expect(count(requests, "GET", "/api/associations")).toBeGreaterThanOrEqual(
      2,
    );
    expect(window.location.pathname).toBe("/associations");
  });

  // /ui/page-my-associations/create-click
  // /ui/page-my-associations/create-click/created
  // /ui/page-my-associations/show
  // /ui/page-my-associations/show/result
  test("Create runs Create association with the field, then empties it and reads the list again", async () => {
    const requests = api({
      "GET /api/associations": inTurn(
        names("Outils partagés"),
        names("Atelier Villeray", "Outils partagés"),
      ),
      "POST /api/associations": () => json({ name: "Atelier Villeray" }, 201),
    });
    await visit("/associations");
    const user = userEvent.setup();
    await user.type(await form(), "  Atelier Villeray ");
    await user.click(main().getByRole("button", { name: CREATE }));

    await waitFor(() =>
      expect(listed()).toEqual(["Atelier Villeray", "Outils partagés"]),
    );
    expect(main().getByLabelText(FIELD)).toHaveValue("");
    expect(message()).toBeNull();
    const created = creations(requests);
    expect(created).toHaveLength(1);
    expect(created[0]?.contentType).toMatch(/^application\/json/);
    // The name as typed; trimming it before sending is free.
    const body = created[0]?.body as { name: string };
    expect(body.name.trim()).toBe("Atelier Villeray");
    expect(count(requests, "GET", "/api/associations")).toBeGreaterThanOrEqual(
      2,
    );
    expect(window.location.pathname).toBe("/associations");
  });

  // /ui/page-my-associations/create-click
  test("Enter in the field runs Create association", async () => {
    const requests = api({
      "GET /api/associations": names(),
      "POST /api/associations": () => json({ name: "Atelier Villeray" }, 201),
    });
    await visit("/associations");
    const user = userEvent.setup();
    await user.type(await form(), "Atelier Villeray{Enter}");

    await waitFor(() => expect(creations(requests)).toHaveLength(1));
    expect(creations(requests)[0]?.body).toEqual({ name: "Atelier Villeray" });
  });

  // /ui/page-my-associations/create
  // /ui/page-my-associations/waiting-enter
  test.each([
    ["a refusal", () => json({ error: "name-taken" }, 409)],
    ["a creation", () => json({ name: "Atelier Villeray" }, 201)],
    ["a network failure", networkFailure],
  ])(
    "until its answer, %s, Create is disabled and Enter does nothing",
    async (_label, answeredBy) => {
      const run = held();
      const requests = api({
        "GET /api/associations": names("Outils partagés"),
        "POST /api/associations": run.handler,
      });
      await visit("/associations");
      const user = userEvent.setup();
      await user.type(await form(), "Atelier Villeray");
      const create = () => main().getByRole("button", { name: CREATE });
      expect(create()).toBeEnabled();

      await user.click(create());

      await waitFor(() => expect(create()).toBeDisabled());
      await user.click(create());
      await user.type(main().getByLabelText(FIELD), "{Enter}");
      run.answer(answeredBy);
      await waitFor(() => expect(create()).toBeEnabled());
      expect(creations(requests)).toHaveLength(1);
      // Once answered, Enter runs Create association again.
      await user.type(main().getByLabelText(FIELD), "x{Enter}");
      await waitFor(() => expect(creations(requests)).toHaveLength(2));
    },
  );

  // /ui/page-my-associations/create-click/created
  // /ui/page-my-associations/message
  test("a creation hides the message of an earlier one", async () => {
    const { user } = await submit(
      "Outils partagés",
      inTurn(
        () => json({ error: "name-taken" }, 409),
        () => json({ name: "Atelier Villeray" }, 201),
      ),
      {
        "GET /api/associations": inTurn(
          names("Outils partagés"),
          names("Atelier Villeray", "Outils partagés"),
        ),
      },
    );
    await messageText();

    const field = main().getByLabelText(FIELD);
    await user.clear(field);
    await user.type(field, "Atelier Villeray");
    await user.click(main().getByRole("button", { name: CREATE }));

    await waitFor(() => expect(message()).toBeNull());
    expect(main().getByLabelText(FIELD)).toHaveValue("");
  });

  // /ui/page-my-associations/create-click/invalid-name
  // /ui/page-my-associations/create-click/taken
  // /ui/page-my-associations/create-click/no-answer
  // /model/association-name/form
  test("an invalid name, a taken name and a failure show different messages", async () => {
    const invalid = await createMessage(() =>
      json({ error: "invalid-name" }, 422),
    );
    const taken = await createMessage(() => json({ error: "name-taken" }, 409));
    expect(taken).not.toBe(invalid);

    const failures: Handler[] = [() => json({}, 500), networkFailure];
    for (const failure of failures) {
      const failed = await createMessage(failure);
      expect(failed).not.toBe(invalid);
      expect(failed).not.toBe(taken);
    }
  });

  // /ui/page-my-associations/create-click/no-answer
  test.each([
    ["fr", FIELD, CREATE],
    ["en", "Association name", "Create association"],
  ] as const)(
    "without an answer, the message says so, in %s",
    async (language, label, button) => {
      localStorage.setItem("language", language);
      api({
        "GET /api/associations": names("Outils partagés"),
        "POST /api/associations": networkFailure,
      });
      await visit("/associations");
      const user = userEvent.setup();
      await user.type(await screen.findByLabelText(label), "Atelier Villeray");

      await user.click(main().getByRole("button", { name: button }));

      expectNoAnswer(await messageText(), language);
    },
  );

  // /ui/page-my-associations/create-click/signed-out
  // /ui/page-my-associations/sign-in-needed
  // /operations/create-association/signed-out
  test("a signed-out creation asks to sign in", async () => {
    await submit("Atelier Villeray", () => json({ error: "signed-out" }, 401), {
      "GET /api/account": inTurn(signedInAs("alice"), signedOut),
      "GET /api/associations": inTurn(names("Outils partagés"), listSignedOut),
    });

    await expectSignInNeeded();
  });

  // The visitor signed in again in another tab, then a Sign out here
  // without an answer lists the associations again.
  // /ui/page-my-associations/create-click/signed-out
  // /ui/page-my-associations/creation
  // /ui/page-my-associations/show/result
  test("shown again after a signed-out creation, the form keeps its name and has no message", async () => {
    const { requests, user } = await submit(
      "Outils partagés",
      inTurn(
        () => json({ error: "name-taken" }, 409),
        () => json({ error: "signed-out" }, 401),
      ),
      { "POST /api/signout": networkFailure },
    );
    await messageText();
    await user.click(main().getByRole("button", { name: CREATE }));
    await expectSignInNeeded();
    expect(message()).toBeNull();

    // The Header may be reading the account again: clicks once it is there.
    await waitFor(async () => {
      await user.click(
        banner().getByRole("button", { name: "Se déconnecter" }),
      );
      expect(count(requests, "POST", "/api/signout")).toBeGreaterThan(0);
    });

    expect(await form()).toHaveValue("Outils partagés");
    expect(message()).toBeNull();
  });
});
