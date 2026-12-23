import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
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
// they are found as the text of <main> outside the heading, the labels,
// the buttons, the links, the table and the message (role "alert").

const SLUG = "outils-partages";
const PATH = `/associations/${SLUG}`;
const SHOW = `GET /api/associations/${SLUG}`;
const REGISTER = `POST /api/associations/${SLUG}/members`;
const NAME = "Outils partagés";

const LABELS = {
  name: "Nom",
  phone: "Téléphone (facultatif)",
  email: "Courriel (facultatif)",
};
const REGISTER_BUTTON = "Inscrire le membre";
const CONFIRM = "Inscrire quand même";

interface Member {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
}

const MARIE: Member = {
  id: 4,
  name: "Marie Tremblay",
  phone: "514 555-0123",
  email: null,
};

function main() {
  return within(screen.getByRole("main"));
}

function banner() {
  return within(screen.getByRole("banner"));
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

/** The free text of <main>: its text nodes outside the heading, labels,
 * buttons, links, table and message, joined. */
function freeTexts(): HTMLElement[] {
  const root = screen.getByRole("main");
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found: HTMLElement[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement as HTMLElement;
    const quoted = parent.closest("h1, label, button, a, table, [role=alert]");
    if (node.textContent?.trim() && !quoted && !found.includes(parent)) {
      found.push(parent);
    }
  }
  return found;
}

function freeText(): string {
  return freeTexts()
    .map((element) => element.textContent?.trim() ?? "")
    .join(" ")
    .trim();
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

function registrations(requests: ApiRequest[]) {
  return requests.filter(
    (request) => `${request.method} ${request.path}` === REGISTER,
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

const association =
  (...members: Member[]): Handler =>
  () =>
    json({ name: NAME, slug: SLUG, members });

const refusal =
  (status: number, error: string): Handler =>
  () =>
    json({ error }, status);

const showSignedOut = refusal(401, "signed-out");
const notFound = refusal(404, "not-found");

const registered =
  (member: Member = MARIE): Handler =>
  () =>
    json(member, 201);

function api(routes: Routes) {
  return stubApi({
    "GET /api/account": signedInAs("alice"),
    ...routes,
  });
}

function field(name: keyof typeof LABELS) {
  return main().getByLabelText(LABELS[name]);
}

/** The form is shown: waits for its name field. */
async function form() {
  return main().findByLabelText(LABELS.name);
}

function expectNoForm() {
  for (const label of Object.values(LABELS)) {
    expect(main().queryByLabelText(label)).toBeNull();
  }
  expect(main().queryByRole("button", { name: REGISTER_BUTTON })).toBeNull();
  expect(main().queryByRole("button", { name: CONFIRM })).toBeNull();
}

function confirmButton() {
  return main().queryByRole("button", { name: CONFIRM });
}

/** The namesake text and Confirm are hidden. */
function expectNoNamesake() {
  expect(confirmButton()).toBeNull();
  expect(freeText()).toBe("");
}

/** The namesake text and Confirm are shown, after Register. */
async function expectNamesake() {
  const confirm = await main().findByRole("button", { name: CONFIRM });
  expect(freeText()).not.toBe("");
  expectInOrder([
    main().getByRole("button", { name: REGISTER_BUTTON }),
    freeTexts()[0] as HTMLElement,
    confirm,
  ]);
}

/** The rows of the member table, as elements. */
function memberRows(): HTMLElement[] {
  const table = main().getByRole("table");
  return within(table)
    .getAllByRole("row")
    .filter((row) => within(row).queryAllByRole("cell").length > 0);
}

/** The rows of the member table, each the texts of its name, phone and
 * email cells. */
function rows(): string[][] {
  return memberRows().map((row) =>
    within(row)
      .getAllByRole("cell")
      .slice(0, 3)
      .map((cell) => cell.textContent?.trim() ?? ""),
  );
}

/** The quoted headings of the member table; any other heading is empty. */
function headings(): string[] {
  return within(main().getByRole("table"))
    .getAllByRole("columnheader")
    .map((cell) => cell.textContent?.trim() ?? "")
    .filter((text) => text !== "");
}

async function expectSignInNeeded() {
  const signIn = await main().findByRole("link", { name: "Se connecter" });
  expect(freeText()).not.toBe("");
  expectInOrder([freeTexts()[0] as HTMLElement, signIn]);
  expect(main().queryByRole("table")).toBeNull();
  expectNoForm();
}

async function expectNotFound() {
  await waitFor(() => expect(freeText()).not.toBe(""));
  await waitFor(() => expectNoForm());
  expect(main().queryByRole("table")).toBeNull();
  expect(main().queryByRole("link")).toBeNull();
}

/** Opens the page with one member, fills the fields and clicks Register,
 * with Register answering by `handler`. */
async function submit(
  values: Partial<Record<keyof typeof LABELS, string>>,
  handler: Handler,
  routes: Routes = {},
) {
  const requests = api({
    [SHOW]: association(MARIE),
    [REGISTER]: handler,
    ...routes,
  });
  await visit(PATH);
  const user = userEvent.setup();
  await form();
  for (const [name, value] of Object.entries(values)) {
    await user.type(field(name as keyof typeof LABELS), value);
  }
  await user.click(main().getByRole("button", { name: REGISTER_BUTTON }));
  return { requests, user };
}

/** Reaches the namesake outcome, then clicks Confirm, answered by
 * `handler`. */
async function confirmWith(handler: Handler, routes: Routes = {}) {
  const result = await submit(
    { name: "marie tremblay", phone: "514 555-9999" },
    inTurn(refusal(409, "namesake"), handler),
    routes,
  );
  await expectNamesake();
  await result.user.click(main().getByRole("button", { name: CONFIRM }));
  return result;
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

describe("Association page: show", () => {
  // /ui/page-association/title
  // /ui/page-association/header
  // /ui/page-association/heading
  // /ui/page-association/content
  // /ui/page-association/show
  test("while the association is not answered, the page is empty", async () => {
    const requests = api({ [SHOW]: never });
    await visit(PATH);

    const main = await screen.findByRole("main");
    expectInOrder([screen.getByRole("banner"), main]);
    await waitFor(() =>
      expect(count(requests, "GET", `/api/associations/${SLUG}`)).toBe(1),
    );
    await waitFor(() => expect(document.title).toBe("Prêt d'outils"));
    expect(main.textContent?.trim()).toBe("");
    expect(
      within(main).queryByRole("heading", { level: 1, name: /./ }),
    ).toBeNull();
    expectNoForm();
  });

  // /ui/page-association/show
  // /ui/page-association/show/result
  // /ui/page-association/title
  // /ui/page-association/heading
  // /ui/page-association/members
  // /ui/page-association/name
  // /ui/page-association/phone
  // /ui/page-association/email
  // /ui/page-association/register
  // /ui/page-association/namesake
  // /ui/page-association/confirm
  // /ui/page-association/message
  test("shows the name, the members in their order, then the form", async () => {
    api({
      [SHOW]: association(
        { id: 9, name: "Zoé Roy", phone: null, email: "zoe@exemple.ca" },
        MARIE,
        {
          id: 2,
          name: "anne",
          phone: "438 555-0000",
          email: "anne@exemple.ca",
        },
      ),
    });
    await visit(PATH);

    const name = await form();
    const heading = main().getByRole("heading", { level: 1, name: NAME });
    await waitFor(() => expect(document.title).toBe(NAME));
    const table = main().getByRole("table");
    expect(headings()).toEqual(["Nom", "Téléphone", "Courriel"]);
    expect(rows()).toEqual([
      ["Zoé Roy", "", "zoe@exemple.ca"],
      ["Marie Tremblay", "514 555-0123", ""],
      ["anne", "438 555-0000", "anne@exemple.ca"],
    ]);
    for (const input of [name, field("phone"), field("email")]) {
      expect(input).toHaveValue("");
    }
    expectNoNamesake();
    expect(message()).toBeNull();
    expectInOrder([
      heading,
      table,
      name,
      field("phone"),
      field("email"),
      main().getByRole("button", { name: REGISTER_BUTTON }),
    ]);
  });

  // /ui/page-association/show/result
  // /ui/page-association/none
  test("with no member, it says so, then shows the form", async () => {
    api({ [SHOW]: association() });
    await visit(PATH);

    const name = await form();
    expect(main().queryByRole("table")).toBeNull();
    expect(freeText()).not.toBe("");
    expectInOrder([
      main().getByRole("heading", { level: 1, name: NAME }),
      freeTexts()[0] as HTMLElement,
      name,
    ]);
    expect(confirmButton()).toBeNull();
  });

  // /ui/page-association/show
  test("show is run for the slug of the address", async () => {
    const requests = api({
      "GET /api/associations/atelier-rosemont-2": association(),
    });
    await visit("/associations/atelier-rosemont-2");

    await form();
    expect(count(requests, "GET", "/api/associations/atelier-rosemont-2")).toBe(
      1,
    );
  });

  // /ui/page-association/show/signed-out
  // /ui/page-association/sign-in-needed
  // /ui/page-association/sign-in
  test("signed out, it asks to sign in", async () => {
    api({ "GET /api/account": signedOut, [SHOW]: showSignedOut });
    await visit(PATH);

    await expectSignInNeeded();
    expect(document.title).toBe("Prêt d'outils");
  });

  // /ui/page-association/show/not-managed
  // /ui/page-association/not-found
  test("an association not managed is not found", async () => {
    api({ [SHOW]: notFound });
    await visit(PATH);

    await expectNotFound();
    expect(main().queryByRole("heading", { level: 1, name: NAME })).toBeNull();
  });

  // /ui/page-association/show/no-answer
  // /ui/page-association/unavailable
  test.each([
    ["an error answer", () => json({}, 500)],
    ["a network failure", networkFailure],
  ])(
    "%s shows that the association is unavailable",
    async (_label, handler) => {
      api({ [SHOW]: handler });
      await visit(PATH);

      await waitFor(() => expect(freeText()).not.toBe(""), {
        timeout: 15_000,
      });
      expectNoForm();
      expect(main().queryByRole("table")).toBeNull();
      expect(main().queryByRole("link")).toBeNull();
    },
    20_000,
  );

  // /ui/page-association/none
  // /ui/page-association/not-found
  // /ui/page-association/unavailable
  test("the none, not-found and unavailable texts differ", async () => {
    api({ [SHOW]: association() });
    await visit(PATH);
    await form();
    const none = freeText();
    cleanup();

    api({ [SHOW]: notFound });
    await visit(PATH);
    await expectNotFound();
    const notFoundText = freeText();
    cleanup();

    api({ [SHOW]: () => json({}, 500) });
    await visit(PATH);
    await waitFor(() => expect(freeText()).not.toBe(""), { timeout: 15_000 });
    const unavailable = freeText();

    expect(new Set([none, notFoundText, unavailable]).size).toBe(3);
  }, 20_000);

  // /ui/page-association/members
  // /ui/page-association/name
  // /ui/page-association/phone
  // /ui/page-association/email
  // /ui/page-association/register
  // /ui/page-association/confirm
  // /ui/page-association/sign-in
  test("in English", async () => {
    localStorage.setItem("language", "en");
    api({ [SHOW]: association(MARIE), [REGISTER]: refusal(409, "namesake") });
    const user = userEvent.setup();
    await visit(PATH);

    await main().findByLabelText("Name");
    expect(headings()).toEqual(["Name", "Phone", "Email"]);
    expect(main().getByLabelText("Phone (optional)")).toBeInTheDocument();
    expect(main().getByLabelText("Email (optional)")).toBeInTheDocument();
    await user.type(main().getByLabelText("Name"), "Marie Tremblay");
    await user.click(main().getByRole("button", { name: "Register member" }));
    expect(
      await main().findByRole("button", { name: "Register anyway" }),
    ).toBeInTheDocument();
    cleanup();

    api({ "GET /api/account": signedOut, [SHOW]: showSignedOut });
    await visit(PATH);
    expect(
      await main().findByRole("link", { name: "Sign in" }),
    ).toBeInTheDocument();
  });

  // /ui/page-association/sign-in-click
  test("Sign in opens the Sign-in page", async () => {
    api({ "GET /api/account": signedOut, [SHOW]: showSignedOut });
    const user = userEvent.setup();
    await visit(PATH);

    await user.click(await main().findByRole("link", { name: "Se connecter" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Se connecter" }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/signin");
  });

  // /ui/page-association/show
  // /ui/page-association/show/signed-out
  // /ui/component-header/sign-out-click/ended
  // /ui/component-header/sign-out-click/no-answer
  test.each([
    ["ended", noContent],
    ["no-answer", networkFailure],
  ])("Sign out (%s) shows the association again", async (_label, signOut) => {
    const requests = api({
      "GET /api/account": inTurn(signedInAs("alice"), signedOut),
      [SHOW]: inTurn(association(MARIE), showSignedOut),
      "POST /api/signout": signOut,
    });
    const user = userEvent.setup();
    await visit(PATH);
    await form();

    await user.click(banner().getByRole("button", { name: "Se déconnecter" }));

    await expectSignInNeeded();
    expect(
      count(requests, "GET", `/api/associations/${SLUG}`),
    ).toBeGreaterThanOrEqual(2);
    expect(window.location.pathname).toBe(PATH);
  });
});

describe("Association page: register", () => {
  // /ui/page-association/register-click
  // /ui/page-association/register-click/registered
  // /ui/page-association/show
  // /ui/page-association/show/result
  test("Register runs Register member with the fields, unconfirmed, then empties them and shows the association again", async () => {
    const requests = api({
      [SHOW]: inTurn(
        association(),
        association({
          id: 4,
          name: "Marie Tremblay",
          phone: "514 555-0123",
          email: "marie@exemple.ca",
        }),
      ),
      [REGISTER]: registered(),
    });
    await visit(PATH);
    const user = userEvent.setup();
    await user.type(await form(), "Marie Tremblay");
    await user.type(field("phone"), "514 555-0123");
    await user.type(field("email"), "marie@exemple.ca");
    await user.click(main().getByRole("button", { name: REGISTER_BUTTON }));

    await waitFor(() =>
      expect(rows()).toEqual([
        ["Marie Tremblay", "514 555-0123", "marie@exemple.ca"],
      ]),
    );
    for (const name of ["name", "phone", "email"] as const) {
      expect(field(name)).toHaveValue("");
    }
    expectNoNamesake();
    expect(message()).toBeNull();
    const sent = registrations(requests);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.contentType).toMatch(/^application\/json/);
    expect(sent[0]?.body).toEqual({
      name: "Marie Tremblay",
      phone: "514 555-0123",
      email: "marie@exemple.ca",
      confirmed: false,
    });
    expect(count(requests, "GET", `/api/associations/${SLUG}`)).toBe(2);
    expect(window.location.pathname).toBe(PATH);
  });

  // /ui/page-association/register-click
  test("empty fields are sent empty", async () => {
    const { requests } = await submit({}, refusal(422, "invalid-name"));

    await messageText();
    expect(registrations(requests)[0]?.body).toEqual({
      name: "",
      phone: "",
      email: "",
      confirmed: false,
    });
  });

  // /ui/page-association/register-click
  test.each(["name", "phone", "email"] as const)(
    "Enter in the %s field runs Register member",
    async (name) => {
      const requests = api({
        [SHOW]: association(),
        [REGISTER]: registered(),
      });
      await visit(PATH);
      const user = userEvent.setup();
      await user.type(await form(), "Marie Tremblay");
      await user.type(field(name), name === "name" ? "{Enter}" : "x{Enter}");

      await waitFor(() => expect(registrations(requests)).toHaveLength(1));
      const body = registrations(requests)[0]?.body as Record<string, unknown>;
      expect(body.confirmed).toBe(false);
      expect(body.name).toBe("Marie Tremblay");
    },
  );

  // /ui/page-association/register-click/invalid-name
  // /ui/page-association/register-click/invalid-phone
  // /ui/page-association/register-click/invalid-email
  // /ui/page-association/register-click/no-answer
  // /model/member-name/form
  // /model/phone/form
  // /model/email/form
  test("each invalid value and a failure show different messages", async () => {
    const texts: string[] = [];
    const handlers: Handler[] = [
      refusal(422, "invalid-name"),
      refusal(422, "invalid-phone"),
      refusal(422, "invalid-email"),
      () => json({}, 500),
      networkFailure,
    ];
    for (const handler of handlers) {
      await submit({ name: "Jean Roy" }, handler);
      texts.push(await messageText());
      expectInOrder([
        main().getByRole("button", { name: REGISTER_BUTTON }),
        message() as HTMLElement,
      ]);
      expect(rows()).toEqual([["Marie Tremblay", "514 555-0123", ""]]);
      expect(field("name")).toHaveValue("Jean Roy");
      cleanup();
    }
    // The two failures may say the same.
    expect(new Set(texts.slice(0, 4)).size).toBe(4);
    expect(texts.slice(0, 3)).not.toContain(texts[4]);
  });

  // /ui/page-association/register-click/namesake
  // /ui/page-association/namesake
  // /ui/page-association/confirm
  test("a same name shows the namesake text and Confirm, and hides the message", async () => {
    const { user } = await submit(
      { name: "Jean Roy", phone: "x" },
      inTurn(refusal(422, "invalid-phone"), refusal(409, "namesake")),
    );
    await messageText();
    await user.clear(field("phone"));
    await user.click(main().getByRole("button", { name: REGISTER_BUTTON }));

    await expectNamesake();
    expect(message()).toBeNull();
    expect(field("name")).toHaveValue("Jean Roy");
    expect(rows()).toEqual([["Marie Tremblay", "514 555-0123", ""]]);
  });

  // /ui/page-association/register-click/registered
  test("a registration hides the namesake text, Confirm and the message", async () => {
    const { user } = await submit(
      { name: "marie tremblay" },
      inTurn(refusal(409, "namesake"), registered()),
      {
        [SHOW]: inTurn(
          association(MARIE),
          association(MARIE, { ...MARIE, id: 5, name: "marie tremblay" }),
        ),
      },
    );
    await expectNamesake();
    await user.type(field("phone"), "1");
    await user.click(main().getByRole("button", { name: REGISTER_BUTTON }));

    await waitFor(() => expect(rows()).toHaveLength(2));
    expectNoNamesake();
    expect(message()).toBeNull();
    expect(field("name")).toHaveValue("");
    expect(field("phone")).toHaveValue("");
  });

  // /ui/page-association/register-click/signed-out
  test("a signed-out registration asks to sign in", async () => {
    await submit({ name: "Jean Roy" }, refusal(401, "signed-out"), {
      "GET /api/account": inTurn(signedInAs("alice"), signedOut),
      [SHOW]: inTurn(association(MARIE), showSignedOut),
    });

    await expectSignInNeeded();
  });

  // /ui/page-association/register-click/not-managed
  test("a registration not managed shows that it is not found", async () => {
    await submit({ name: "Jean Roy" }, notFound, {
      [SHOW]: inTurn(association(MARIE), notFound),
    });

    await expectNotFound();
  });

  // /ui/page-association/name-change
  test("changing the name hides the namesake text and Confirm", async () => {
    const { user } = await submit(
      { name: "marie tremblay" },
      refusal(409, "namesake"),
    );
    await expectNamesake();

    await user.type(field("name"), "x");

    expectNoNamesake();
    expect(field("name")).toHaveValue("marie tremblayx");
  });

  // /ui/page-association/name-change
  test("changing the phone or email keeps the namesake text and Confirm", async () => {
    const { user } = await submit(
      { name: "marie tremblay" },
      refusal(409, "namesake"),
    );
    await expectNamesake();

    await user.type(field("phone"), "1");
    await user.type(field("email"), "a");

    expect(confirmButton()).not.toBeNull();
    expect(freeText()).not.toBe("");
  });
});

describe("Association page: confirm", () => {
  // /ui/page-association/confirm-click
  // /ui/page-association/confirm-click/registered
  // /ui/page-association/show
  // /ui/page-association/show/result
  test("Confirm runs Register member with the fields, confirmed, then empties them and shows the association again", async () => {
    const twins: Member = {
      id: 5,
      name: "marie tremblay",
      phone: "514 555-9999",
      email: null,
    };
    const { requests } = await confirmWith(registered(twins), {
      [SHOW]: inTurn(association(MARIE), association(MARIE, twins)),
    });

    await waitFor(() => expect(rows()).toHaveLength(2));
    for (const name of ["name", "phone", "email"] as const) {
      expect(field(name)).toHaveValue("");
    }
    expectNoNamesake();
    expect(message()).toBeNull();
    const sent = registrations(requests);
    expect(sent).toHaveLength(2);
    expect(sent[1]?.body).toEqual({
      name: "marie tremblay",
      phone: "514 555-9999",
      email: "",
      confirmed: true,
    });
    expect(count(requests, "GET", `/api/associations/${SLUG}`)).toBe(2);
  });

  // /ui/page-association/confirm-click/invalid-name
  // /ui/page-association/confirm-click/invalid-phone
  // /ui/page-association/confirm-click/invalid-email
  // /ui/page-association/confirm-click/no-answer
  test("an invalid value hides the namesake text and Confirm and shows its message; a failure shows a message", async () => {
    const texts: string[] = [];
    const handlers: Handler[] = [
      refusal(422, "invalid-name"),
      refusal(422, "invalid-phone"),
      refusal(422, "invalid-email"),
      () => json({}, 500),
      networkFailure,
    ];
    for (const [i, handler] of handlers.entries()) {
      await confirmWith(handler);
      texts.push(await messageText());
      if (i < 3) {
        expectNoNamesake();
      } else {
        // A failure changes nothing else.
        expect(confirmButton()).not.toBeNull();
      }
      expect(field("name")).toHaveValue("marie tremblay");
      expect(rows()).toHaveLength(1);
      cleanup();
    }
    expect(new Set(texts.slice(0, 3)).size).toBe(3);
    expect(texts.slice(0, 3)).not.toContain(texts[3]);
    expect(texts.slice(0, 3)).not.toContain(texts[4]);
  });

  // /ui/page-association/confirm-click/invalid-name
  // /ui/page-association/register-click/invalid-name
  test("Confirm and Register show the same rule for an invalid name", async () => {
    await confirmWith(refusal(422, "invalid-name"));
    const byConfirm = await messageText();
    cleanup();

    await submit({ name: "x" }, refusal(422, "invalid-name"));
    expect(await messageText()).toBe(byConfirm);
  });

  // /ui/page-association/confirm-click/signed-out
  test("a signed-out confirmation asks to sign in", async () => {
    await confirmWith(refusal(401, "signed-out"), {
      "GET /api/account": inTurn(signedInAs("alice"), signedOut),
      [SHOW]: inTurn(association(MARIE), showSignedOut),
    });

    await expectSignInNeeded();
  });

  // /ui/page-association/confirm-click/not-managed
  test("a confirmation not managed shows that it is not found", async () => {
    await confirmWith(notFound, {
      [SHOW]: inTurn(association(MARIE), notFound),
    });

    await expectNotFound();
  });
});

describe("Association page: while a registration waits", () => {
  const register = () => main().getByRole("button", { name: REGISTER_BUTTON });
  const confirm = () => main().getByRole("button", { name: CONFIRM });

  // /ui/page-association/register
  test.each([
    ["a refusal", refusal(422, "invalid-name")],
    ["a namesake", refusal(409, "namesake")],
    ["a registration", registered()],
    ["a network failure", networkFailure],
  ])(
    "Register is disabled until its answer, %s",
    async (_label, answeredBy) => {
      const run = held();
      const requests = api({
        [SHOW]: association(MARIE),
        [REGISTER]: run.handler,
      });
      await visit(PATH);
      const user = userEvent.setup();
      await user.type(await form(), "Jean Roy");
      expect(register()).toBeEnabled();

      await user.click(register());

      await waitFor(() => expect(register()).toBeDisabled());
      await user.click(register());
      run.answer(answeredBy);
      await waitFor(() => expect(register()).toBeEnabled());
      expect(registrations(requests)).toHaveLength(1);
    },
  );

  // /ui/page-association/confirm
  test("Confirm is disabled while a run of Register waits", async () => {
    const run = held();
    const { requests, user } = await submit(
      { name: "marie tremblay" },
      inTurn(refusal(409, "namesake"), run.handler),
    );
    await expectNamesake();
    await waitFor(() => expect(confirm()).toBeEnabled());

    await user.click(register());

    await waitFor(() => expect(confirm()).toBeDisabled());
    await user.click(confirm());
    run.answer(networkFailure);
    await waitFor(() => expect(confirm()).toBeEnabled());
    expect(registrations(requests)).toHaveLength(2);
  });

  // /ui/page-association/register
  // /ui/page-association/confirm
  test("Register and Confirm are disabled while a run of Confirm waits", async () => {
    const run = held();
    const { requests, user } = await confirmWith(run.handler);

    await waitFor(() => expect(confirm()).toBeDisabled());
    expect(register()).toBeDisabled();
    await user.click(confirm());
    await user.click(register());
    run.answer(networkFailure);
    await waitFor(() => expect(confirm()).toBeEnabled());
    expect(register()).toBeEnabled();
    expect(registrations(requests)).toHaveLength(2);
  });

  // /ui/page-association/register
  test.each([
    ["a registration", registered()],
    ["an invalid name", refusal(422, "invalid-name")],
    ["an invalid phone", refusal(422, "invalid-phone")],
    ["an invalid email", refusal(422, "invalid-email")],
  ])(
    "Register is disabled until the answer to Confirm, %s",
    async (_label, answeredBy) => {
      const run = held();
      await confirmWith(run.handler);
      await waitFor(() => expect(register()).toBeDisabled());

      run.answer(answeredBy);

      await waitFor(() => expect(register()).toBeEnabled());
    },
  );

  // /ui/page-association/waiting-enter
  test.each([
    [
      "Register",
      1,
      (handler: Handler) => submit({ name: "marie tremblay" }, handler),
    ],
    ["Confirm", 2, (handler: Handler) => confirmWith(handler)],
  ])(
    "while a run of %s waits, Enter in a field does nothing",
    async (_label, sent, start) => {
      const run = held();
      const { requests, user } = await start(run.handler);
      await waitFor(() => expect(register()).toBeDisabled());

      for (const name of ["name", "phone", "email"] as const) {
        await user.type(field(name), "{Enter}");
      }

      run.answer(networkFailure);
      await waitFor(() => expect(register()).toBeEnabled());
      expect(registrations(requests)).toHaveLength(sent);
      // Once answered, Enter runs Register member again.
      await user.type(field("name"), "{Enter}");
      await waitFor(() =>
        expect(registrations(requests)).toHaveLength(sent + 1),
      );
    },
  );
});

describe("Association page: remove", () => {
  const JEAN: Member = {
    id: 7,
    name: "Jean Gagnon",
    phone: null,
    email: "jean@exemple.ca",
  };
  const removal = (member: Member) =>
    `DELETE /api/associations/${SLUG}/members/${member.id}`;

  /** An answer for each outcome of the removal. */
  const REMOVAL_ANSWERS: [string, Handler][] = [
    ["removed", noContent],
    ["signed-out", refusal(401, "signed-out")],
    ["not-managed", notFound],
    ["unknown-member", refusal(404, "unknown-member")],
    ["no-answer", networkFailure],
  ];

  function removals(requests: ApiRequest[]) {
    return requests.filter((request) => request.method === "DELETE");
  }

  function dialog() {
    return within(screen.getByRole("dialog"));
  }

  /** The association was only shown at arrival. */
  async function expectNotShownAgain(requests: ApiRequest[]) {
    // Leaves a wrong request the time to be made.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(count(requests, "GET", `/api/associations/${SLUG}`)).toBe(1);
  }

  /** The row of the member named `name`. */
  function rowOf(name: string): HTMLElement {
    const row = memberRows().find(
      (found) => within(found).getAllByRole("cell")[0]?.textContent === name,
    );
    expect(row).toBeDefined();
    return row as HTMLElement;
  }

  /** Opens the page with Jean and Marie, then clicks Remove on the row of
   * `member`. */
  async function openRemoval(member: Member, routes: Routes = {}) {
    const requests = api({
      [SHOW]: association(JEAN, MARIE),
      ...routes,
    });
    await visit(PATH);
    const user = userEvent.setup();
    await form();
    await user.click(
      within(rowOf(member.name)).getByRole("button", { name: "Retirer" }),
    );
    await screen.findByRole("dialog");
    return { requests, user };
  }

  // /ui/page-association/members
  // /ui/page-association/remove
  // /ui/page-association/removal
  test("each member row ends with Remove, and the dialog is closed", async () => {
    api({ [SHOW]: association(JEAN, MARIE) });
    await visit(PATH);
    await form();

    expect(rows()).toEqual([
      ["Jean Gagnon", "", "jean@exemple.ca"],
      ["Marie Tremblay", "514 555-0123", ""],
    ]);
    for (const row of memberRows()) {
      const cells = within(row).getAllByRole("cell");
      const remove = within(row).getByRole("button", { name: "Retirer" });
      expect(within(cells[2] as HTMLElement).queryByRole("button")).toBeNull();
      expectInOrder([cells[2] as HTMLElement, remove]);
    }
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  // /ui/page-association/remove-click
  // /ui/dialog-member-removal/question
  // /ui/dialog-member-removal/message
  // /ui/dialog-member-removal/cancel
  // /ui/dialog-member-removal/remove
  test("Remove opens the dialog for the member of its row", async () => {
    const { requests } = await openRemoval(MARIE);

    const question = dialog().getByText(/Marie Tremblay/);
    expect(screen.getByRole("dialog").textContent).not.toContain(JEAN.name);
    const cancel = dialog().getByRole("button", { name: "Annuler" });
    const remove = dialog().getByRole("button", { name: "Retirer" });
    expectInOrder([question, cancel, remove]);
    expect(dialog().queryByRole("alert")).toBeNull();
    expect(removals(requests)).toHaveLength(0);
  });

  // /ui/dialog-member-removal/cancel-click
  // /ui/page-association/show
  test("Cancel closes the dialog, without removing nor showing the association again", async () => {
    const { requests, user } = await openRemoval(MARIE);

    await user.click(dialog().getByRole("button", { name: "Annuler" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await expectNotShownAgain(requests);
    expect(removals(requests)).toHaveLength(0);
    expect(rows()).toHaveLength(2);
  });

  // /ui/dialog-member-removal/remove-click
  // /ui/dialog-member-removal/remove-click/removed
  // /ui/page-association/show
  // /ui/page-association/show/result
  test("Remove in the dialog runs Remove member for the member of its row, closes the dialog and shows the association again", async () => {
    const { requests, user } = await openRemoval(MARIE, {
      [SHOW]: inTurn(association(JEAN, MARIE), association(JEAN)),
      [removal(MARIE)]: noContent,
    });

    await user.click(dialog().getByRole("button", { name: "Retirer" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() =>
      expect(rows()).toEqual([["Jean Gagnon", "", "jean@exemple.ca"]]),
    );
    const sent = removals(requests);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.path).toBe(`/api/associations/${SLUG}/members/4`);
    expect(count(requests, "GET", `/api/associations/${SLUG}`)).toBe(2);
    expect(window.location.pathname).toBe(PATH);
  });

  // /ui/dialog-member-removal/remove-click
  test("the removal is run for the slug of the address", async () => {
    const path = "/api/associations/atelier-rosemont-2/members/7";
    const requests = api({
      "GET /api/associations/atelier-rosemont-2": association(JEAN),
      [`DELETE ${path}`]: noContent,
    });
    await visit("/associations/atelier-rosemont-2");
    const user = userEvent.setup();
    await form();
    await user.click(main().getByRole("button", { name: "Retirer" }));
    await screen.findByRole("dialog");
    await user.click(dialog().getByRole("button", { name: "Retirer" }));

    await waitFor(() => expect(removals(requests)).toHaveLength(1));
    expect(removals(requests)[0]?.path).toBe(path);
  });

  // /ui/dialog-member-removal/remove-click/signed-out
  // /ui/dialog-member-removal/remove-click/not-managed
  // /ui/dialog-member-removal/remove-click/unknown-member
  // /ui/page-association/show
  test.each([
    ["signed-out", 401, "signed-out"],
    ["not-managed", 404, "not-found"],
    ["unknown-member", 404, "unknown-member"],
  ])(
    "a %s answer closes the dialog and shows the association again",
    async (_label, status, error) => {
      const { requests, user } = await openRemoval(MARIE, {
        [SHOW]: inTurn(association(JEAN, MARIE), association(JEAN)),
        [removal(MARIE)]: refusal(status, error),
      });

      await user.click(dialog().getByRole("button", { name: "Retirer" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await waitFor(() =>
        expect(rows()).toEqual([["Jean Gagnon", "", "jean@exemple.ca"]]),
      );
      expect(count(requests, "GET", `/api/associations/${SLUG}`)).toBe(2);
    },
  );

  // /ui/dialog-member-removal/remove-click/no-answer
  // /ui/dialog-member-removal/message
  // /ui/page-association/show
  test.each([
    ["an error answer", () => json({}, 500)],
    ["a network failure", networkFailure],
  ])(
    "%s shows a message in the dialog, which stays open, and shows the association again",
    async (_label, handler) => {
      // The member was removed, though no answer said so.
      const { requests, user } = await openRemoval(MARIE, {
        [SHOW]: inTurn(association(JEAN, MARIE), association(JEAN)),
        [removal(MARIE)]: handler,
      });

      await user.click(dialog().getByRole("button", { name: "Retirer" }));

      const shown = await waitFor(
        () => {
          const element = dialog().queryByRole("alert");
          expect(element).not.toBeNull();
          return element as HTMLElement;
        },
        { timeout: 15_000 },
      );
      expect(shown.textContent?.trim()).not.toBe("");
      await waitFor(() =>
        expect(rows()).toEqual([["Jean Gagnon", "", "jean@exemple.ca"]]),
      );
      expect(count(requests, "GET", `/api/associations/${SLUG}`)).toBe(2);
      expectInOrder([
        dialog().getByText(/Marie Tremblay/),
        dialog().getByRole("alert"),
        dialog().getByRole("button", { name: "Annuler" }),
        dialog().getByRole("button", { name: "Retirer" }),
      ]);
    },
    20_000,
  );

  // /ui/page-association/show
  // /ui/dialog-member-removal/remove-click/removed
  // /ui/dialog-member-removal/remove-click/signed-out
  // /ui/dialog-member-removal/remove-click/not-managed
  // /ui/dialog-member-removal/remove-click/unknown-member
  // /ui/dialog-member-removal/remove-click/no-answer
  test.each(REMOVAL_ANSWERS)(
    "a %s answer after Cancel shows the association again",
    async (_label, answeredBy) => {
      const run = held();
      const { requests, user } = await openRemoval(MARIE, {
        [SHOW]: inTurn(association(JEAN, MARIE), association(JEAN)),
        [removal(MARIE)]: run.handler,
      });
      await user.click(dialog().getByRole("button", { name: "Retirer" }));
      await waitFor(() => expect(removals(requests)).toHaveLength(1));
      await user.click(dialog().getByRole("button", { name: "Annuler" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await expectNotShownAgain(requests);

      run.answer(answeredBy);

      await waitFor(() =>
        expect(rows()).toEqual([["Jean Gagnon", "", "jean@exemple.ca"]]),
      );
      expect(count(requests, "GET", `/api/associations/${SLUG}`)).toBe(2);
      expect(screen.queryByRole("dialog")).toBeNull();
    },
  );

  // /ui/page-association/show
  // /ui/dialog-member-removal/remove-click/removed
  // /ui/dialog-member-removal/remove-click/signed-out
  // /ui/dialog-member-removal/remove-click/not-managed
  // /ui/dialog-member-removal/remove-click/unknown-member
  // /ui/dialog-member-removal/remove-click/no-answer
  test.each(REMOVAL_ANSWERS)(
    "a %s answer of a dialog closed before it leaves the one opened since",
    async (_label, answeredBy) => {
      const run = held();
      const { requests, user } = await openRemoval(MARIE, {
        [SHOW]: inTurn(association(JEAN, MARIE), association(JEAN)),
        [removal(MARIE)]: run.handler,
      });
      await user.click(dialog().getByRole("button", { name: "Retirer" }));
      await waitFor(() => expect(removals(requests)).toHaveLength(1));
      await user.click(dialog().getByRole("button", { name: "Annuler" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await expectNotShownAgain(requests);
      await user.click(
        within(rowOf(JEAN.name)).getByRole("button", { name: "Retirer" }),
      );
      await screen.findByRole("dialog");

      run.answer(answeredBy);

      await waitFor(() =>
        expect(rows()).toEqual([["Jean Gagnon", "", "jean@exemple.ca"]]),
      );
      expect(count(requests, "GET", `/api/associations/${SLUG}`)).toBe(2);
      expect(dialog().getByText(/Jean Gagnon/)).toBeInTheDocument();
      expect(dialog().queryByRole("alert")).toBeNull();
    },
  );

  // /ui/page-association/remove
  // /ui/dialog-member-removal/cancel
  // /ui/dialog-member-removal/remove
  test("in English", async () => {
    localStorage.setItem("language", "en");
    api({ [SHOW]: association(MARIE) });
    const user = userEvent.setup();
    await visit(PATH);
    await main().findByLabelText("Name");

    await user.click(
      within(rowOf(MARIE.name)).getByRole("button", { name: "Remove" }),
    );

    await screen.findByRole("dialog");
    expect(
      dialog().getByRole("button", { name: "Cancel" }),
    ).toBeInTheDocument();
    expect(
      dialog().getByRole("button", { name: "Remove" }),
    ).toBeInTheDocument();
  });
});

describe("Header", () => {
  // /ui/component-header/show
  // /ui/page-association/show/signed-out
  test("a signed-out show reads the account again", async () => {
    const requests = api({
      "GET /api/account": inTurn(signedInAs("alice"), signedOut),
      [SHOW]: showSignedOut,
    });
    await visit(PATH);

    expect(
      await banner().findByRole("link", { name: "Se connecter" }),
    ).toBeInTheDocument();
    expect(count(requests, "GET", "/api/account")).toBeGreaterThanOrEqual(2);
  });

  // /ui/component-header/show
  // /ui/page-association/register-click/signed-out
  test("a signed-out registration reads the account again", async () => {
    const { requests } = await submit(
      { name: "Jean Roy" },
      refusal(401, "signed-out"),
      { "GET /api/account": inTurn(signedInAs("alice"), signedOut) },
    );

    expect(
      await banner().findByRole("link", { name: "Se connecter" }),
    ).toBeInTheDocument();
    expect(count(requests, "GET", "/api/account")).toBeGreaterThanOrEqual(2);
  });

  // /ui/component-header/show
  // /ui/page-association/confirm-click/signed-out
  test("a signed-out confirmation reads the account again", async () => {
    const { requests } = await confirmWith(refusal(401, "signed-out"), {
      "GET /api/account": inTurn(signedInAs("alice"), signedOut),
    });

    expect(
      await banner().findByRole("link", { name: "Se connecter" }),
    ).toBeInTheDocument();
    expect(count(requests, "GET", "/api/account")).toBeGreaterThanOrEqual(2);
  });
});
