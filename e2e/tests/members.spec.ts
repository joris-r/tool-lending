import { expect, test } from "@playwright/test";

// The browser tests share one database for the whole run: this scenario
// uses a login and an association name of its own, in place of alice and
// `Outils partagés`, which /scenarios/creating-an-association takes.

const NAME = "Outils partagés de Rosemont";
const SLUG = "outils-partages-de-rosemont";

// /scenarios/registering-members
test("Registering members", async ({ page }) => {
  const signedUp = await page.request.post("/api/signup", {
    data: { login: "emma", password: "correct horse" },
  });
  expect(signedUp.status()).toBe(201);
  const created = await page.request.post("/api/associations", {
    data: { name: NAME },
  });
  expect(created.status()).toBe(201);

  await page.goto("/associations");
  const main = page.getByRole("main");
  await main.getByRole("link", { name: NAME }).click();

  await expect(page).toHaveURL(new RegExp(`/associations/${SLUG}$`));
  await expect(
    page.getByRole("heading", { level: 1, name: NAME }),
  ).toBeVisible();
  const name = main.getByLabel("Nom", { exact: true });
  const phone = main.getByLabel("Téléphone (facultatif)");
  await expect(name).toBeVisible();
  // No member yet: no table, and a text says so: <main> holds more than
  // its heading, its labels and its button.
  await expect(main.getByRole("table")).toHaveCount(0);
  let rest = (await main.innerText()).trim();
  for (const text of [
    NAME,
    "Nom",
    "Téléphone (facultatif)",
    "Courriel (facultatif)",
    "Inscrire le membre",
  ]) {
    rest = rest.replace(text, "");
  }
  expect(rest.trim()).not.toBe("");

  await name.fill("Marie Tremblay");
  await phone.fill("514 555-0123");
  await main.getByRole("button", { name: "Inscrire le membre" }).click();

  const rows = main.getByRole("row").filter({ has: page.getByRole("cell") });
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("Marie Tremblay");
  await expect(rows.first()).toContainText("514 555-0123");
  await expect(name).toHaveValue("");
  await expect(phone).toHaveValue("");

  await name.fill("marie tremblay");
  await main.getByRole("button", { name: "Inscrire le membre" }).click();

  const confirm = main.getByRole("button", { name: "Inscrire quand même" });
  await expect(confirm).toBeVisible();
  await expect(rows).toHaveCount(1);
  // A text says that a member already has this name: <main> holds text
  // outside its heading, labels, buttons, table and message.
  const freeText = await main.evaluate((root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let text = "";
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const quoted = node.parentElement?.closest(
        "h1, label, button, a, table, [role=alert]",
      );
      if (!quoted) {
        text += node.textContent ?? "";
      }
    }
    return text.trim();
  });
  expect(freeText).not.toBe("");

  await confirm.click();

  await expect(rows).toHaveCount(2);
  const names = await rows.evaluateAll((found) =>
    found.map((row) => row.querySelector("td")?.textContent?.trim()),
  );
  expect(names.sort()).toEqual(["Marie Tremblay", "marie tremblay"]);
});

// The same, for this scenario: its own login and association name.
const REMOVAL_NAME = "Outils partagés de Villeray";
const REMOVAL_SLUG = "outils-partages-de-villeray";

// /scenarios/removing-a-member
test("Removing a member", async ({ page }) => {
  const signedUp = await page.request.post("/api/signup", {
    data: { login: "felix", password: "correct horse" },
  });
  expect(signedUp.status()).toBe(201);
  const created = await page.request.post("/api/associations", {
    data: { name: REMOVAL_NAME },
  });
  expect(created.status()).toBe(201);
  for (const name of ["Jean Gagnon", "Marie Tremblay"]) {
    const registered = await page.request.post(
      `/api/associations/${REMOVAL_SLUG}/members`,
      { data: { name, phone: "", email: "", confirmed: false } },
    );
    expect(registered.status()).toBe(201);
  }

  await page.goto(`/associations/${REMOVAL_SLUG}`);
  const main = page.getByRole("main");
  const rows = main.getByRole("row").filter({ has: page.getByRole("cell") });
  const names = () =>
    rows.evaluateAll((found) =>
      found.map((row) => row.querySelector("td")?.textContent?.trim()),
    );
  await expect(rows).toHaveCount(2);
  expect((await names()).sort()).toEqual(["Jean Gagnon", "Marie Tremblay"]);
  const jean = rows.filter({ hasText: "Jean Gagnon" });

  await jean.getByRole("button", { name: "Retirer" }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("Jean Gagnon");

  await dialog.getByRole("button", { name: "Annuler" }).click();

  await expect(dialog).toHaveCount(0);
  await expect(rows).toHaveCount(2);
  expect((await names()).sort()).toEqual(["Jean Gagnon", "Marie Tremblay"]);

  await jean.getByRole("button", { name: "Retirer" }).click();
  await dialog.getByRole("button", { name: "Retirer" }).click();

  await expect(dialog).toHaveCount(0);
  await expect(rows).toHaveCount(1);
  expect(await names()).toEqual(["Marie Tremblay"]);

  await page.reload();

  await expect(rows).toHaveCount(1);
  expect(await names()).toEqual(["Marie Tremblay"]);
});
