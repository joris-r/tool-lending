import { expect, test } from "@playwright/test";

const FRENCH_WELCOME =
  "Ce service permet aux associations de quartier de gérer le prêt d'outils entre leurs membres.";
const ENGLISH_WELCOME =
  "This service lets neighbourhood associations manage tool lending among their members.";

declare global {
  interface Window {
    sameDocument?: boolean;
  }
}

// /scenarios/switching-language
// /ui/home-page/switch
test("Switching language", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: "Prêt d'outils" }),
  ).toBeVisible();
  await expect(page.getByText(FRENCH_WELCOME)).toBeVisible();
  await expect(page.getByRole("button", { name: "English" })).toBeVisible();

  await page.evaluate(() => {
    window.sameDocument = true;
  });
  await page.getByRole("button", { name: "English" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "Tool Lending" }),
  ).toBeVisible();
  await expect(page.getByText(ENGLISH_WELCOME)).toBeVisible();
  await expect(page.getByRole("button", { name: "Français" })).toBeVisible();
  // Without reloading.
  expect(await page.evaluate(() => window.sameDocument)).toBe(true);

  await page.reload();

  await expect(
    page.getByRole("heading", { level: 1, name: "Tool Lending" }),
  ).toBeVisible();
  await expect(page.getByText(ENGLISH_WELCOME)).toBeVisible();
  await expect(page.getByRole("button", { name: "Français" })).toBeVisible();
});
