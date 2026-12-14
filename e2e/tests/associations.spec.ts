import { expect, test } from "@playwright/test";

// The browser tests share one database for the whole run: this scenario
// uses a login and association names of its own.

// /scenarios/creating-an-association
test("Creating an association", async ({ page }) => {
  const stored = await page.request.post("/api/signup", {
    data: { login: "dora", password: "correct horse" },
  });
  expect(stored.status()).toBe(201);

  await page.goto("/");
  const banner = page.getByRole("banner");
  const main = page.getByRole("main");
  await banner.getByRole("link", { name: "Mes associations" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Mes associations" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/associations$/);
  const field = main.getByLabel("Nom de l'association");
  await expect(field).toBeVisible();
  await expect(main.getByRole("listitem")).toHaveCount(0);
  // A text says that alice manages no association yet: <main> holds
  // more than its heading, its field and its button.
  const quoted = [
    "Mes associations",
    "Nom de l'association",
    "Créer l'association",
  ];
  let rest = (await main.innerText()).trim();
  for (const text of quoted) {
    rest = rest.replace(text, "");
  }
  expect(rest.trim()).not.toBe("");

  await field.fill("Outils partagés");
  await main.getByRole("button", { name: "Créer l'association" }).click();

  await expect(main.getByRole("listitem")).toHaveText(["Outils partagés"]);
  await expect(field).toHaveValue("");

  await field.fill("OUTILS PARTAGÉS");
  await main.getByRole("button", { name: "Créer l'association" }).click();

  await expect(main.getByRole("alert")).toBeVisible();
  await expect(main.getByRole("listitem")).toHaveText(["Outils partagés"]);

  await banner.getByRole("button", { name: "Se déconnecter" }).click();

  await expect(main.getByRole("link", { name: "Se connecter" })).toBeVisible();
  await expect(main.getByRole("listitem")).toHaveCount(0);
  await expect(field).toHaveCount(0);
});
