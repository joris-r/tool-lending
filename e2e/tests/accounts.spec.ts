import { expect, test, type Page } from "@playwright/test";

// The browser tests share one database for the whole run: each scenario
// uses logins of its own, so that it holds whatever ran before it.

declare global {
  interface Window {
    sameDocument?: boolean;
  }
}

async function fillCredentials(page: Page, login: string, password: string) {
  const main = page.getByRole("main");
  await main.getByLabel("Identifiant").fill(login);
  await main.getByLabel("Mot de passe").fill(password);
}

// /scenarios/signing-up-and-in
// /ui/general/navigation
test("Signing up and in", async ({ browser }) => {
  const first = await (await browser.newContext()).newPage();
  const second = await (await browser.newContext()).newPage();

  await first.goto("/");
  const banner = first.getByRole("banner");
  await expect(
    banner.getByRole("link", { name: "Se connecter" }),
  ).toBeVisible();
  await expect(
    banner.getByRole("link", { name: "Créer un compte" }),
  ).toBeVisible();

  await first.evaluate(() => {
    window.sameDocument = true;
  });
  await banner.getByRole("link", { name: "Créer un compte" }).click();
  await expect(
    first.getByRole("heading", { level: 1, name: "Créer un compte" }),
  ).toBeVisible();
  // Without reloading.
  expect(await first.evaluate(() => window.sameDocument)).toBe(true);
  await fillCredentials(first, "Alice", "correct horse");
  await first.getByRole("button", { name: "Créer le compte" }).click();

  await expect(first).toHaveURL(/\/$/);
  // Still without reloading.
  expect(await first.evaluate(() => window.sameDocument)).toBe(true);
  await expect(banner).toContainText("alice");
  await expect(
    banner.getByRole("button", { name: "Se déconnecter" }),
  ).toBeVisible();

  await second.goto("/signin");
  await fillCredentials(second, "alice", "correct horse");
  await second
    .getByRole("main")
    .getByRole("button", { name: "Se connecter" })
    .click();

  const secondBanner = second.getByRole("banner");
  await expect(second).toHaveURL(/\/$/);
  await expect(secondBanner).toContainText("alice");

  await secondBanner.getByRole("button", { name: "Se déconnecter" }).click();
  await expect(
    secondBanner.getByRole("link", { name: "Se connecter" }),
  ).toBeVisible();

  await second.reload();
  await expect(
    secondBanner.getByRole("link", { name: "Se connecter" }),
  ).toBeVisible();
  await expect(secondBanner).not.toContainText("alice");

  await first.reload();
  await expect(
    banner.getByRole("button", { name: "Se déconnecter" }),
  ).toBeVisible();
  await expect(banner).toContainText("alice");
});

// What the pages cannot show: the session cookie the browser keeps.
// /users/api/keep-token/given
// /users/api/keep-token/kept
// /users/operations/keep-token/kept
// /users/api/forget-token/cleared
// /users/api/forget-token/forgotten
// /users/operations/forget-token/forgotten
test("The browser keeps the last session token, for 30 days or until the sign-out", async ({
  page,
  context,
}) => {
  const DAY = 24 * 60 * 60;
  const main = page.getByRole("main");
  const signOut = page
    .getByRole("banner")
    .getByRole("button", { name: "Se déconnecter" });

  /** Submits the form, and returns the cookie its answer sets, as
   * `<name>=<value>`. */
  async function submit(path: string, button: string): Promise<string> {
    await fillCredentials(page, "gina", "correct horse");
    const answered = page.waitForResponse((response) =>
      response.url().endsWith(path),
    );
    await main.getByRole("button", { name: button }).click();
    const set = await (await answered).headerValue("set-cookie");
    await expect(signOut).toBeVisible();
    return set?.split(";")[0] ?? "";
  }

  /** Checks that the browser keeps the cookie `given`, and no other, for
   * 30 days. */
  async function expectKept(given: string) {
    const cookies = await context.cookies();
    expect(cookies.map(({ name, value }) => `${name}=${value}`)).toEqual([
      given,
    ]);
    const left = (cookies[0]?.expires ?? 0) - Date.now() / 1000;
    expect(Math.abs(left - 30 * DAY)).toBeLessThan(60);
  }

  await page.goto("/signup");
  expect(await context.cookies()).toEqual([]);
  const first = await submit("/api/signup", "Créer le compte");
  await expectKept(first);

  // Signed in again, the browser keeps the new token only.
  await page.goto("/signin");
  const second = await submit("/api/signin", "Se connecter");
  expect(second).not.toBe(first);
  await expectKept(second);

  await signOut.click();
  await expect(
    page.getByRole("banner").getByRole("link", { name: "Se connecter" }),
  ).toBeVisible();
  expect(await context.cookies()).toEqual([]);
});

// /scenarios/taken-login
test("Taken login", async ({ page, request }) => {
  const stored = await request.post("/api/signup", {
    data: { login: "bob", password: "correct horse" },
  });
  expect(stored.status()).toBe(201);

  await page.goto("/signup");
  await fillCredentials(page, "BOB", "another password");
  await page.getByRole("button", { name: "Créer le compte" }).click();

  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(page).toHaveURL(/\/signup$/);
  await expect(
    page.getByRole("banner").getByRole("link", { name: "Se connecter" }),
  ).toBeVisible();
});

// /scenarios/password-guessing
// /security/the-http-interface/password-guessing
test("Password guessing", async ({ playwright, baseURL }) => {
  const owner = await playwright.request.newContext({ baseURL });
  const stored = await owner.post("/api/signup", {
    data: { login: "carol", password: "correct horse" },
  });
  expect(stored.status()).toBe(201);

  const attacker = await playwright.request.newContext({ baseURL });
  for (let attempt = 1; attempt <= 10; attempt++) {
    const answer = await attacker.post("/api/signin", {
      data: { login: "carol", password: `guess ${attempt}` },
    });
    expect(answer.status()).toBe(401);
  }

  const answer = await attacker.post("/api/signin", {
    data: { login: "carol", password: "correct horse" },
  });
  expect(answer.status()).toBe(429);
});
