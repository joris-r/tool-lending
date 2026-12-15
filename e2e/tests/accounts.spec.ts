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
// /security/threats/the-http-interface/password-guessing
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
