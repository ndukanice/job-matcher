import { expect, test } from "@playwright/test";

// playwright.config.ts points Supabase at an address where nothing is listening,
// so these cover the signed-out behaviour without a real project

test("sends signed-out visitors from history to sign in", async ({ page }) => {
  await page.goto("/history");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
});

test("shows an error when signing in fails", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("someone@example.com");
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue("someone@example.com");
});

test("invites signed-out visitors to sign in after a result", async ({ page }) => {
  await page.route("**/api/match", (route) =>
    route.fulfill({
      json: {
        score: 50,
        summary: "Partial match.",
        matchedSkills: [],
        missingSkills: [],
        cvSuggestions: [],
        coverLetter: "Dear Hiring Manager,",
        model: "mock-model",
        saveStatus: "signed-out",
      },
    }),
  );
  await page.goto("/");
  await page.getByLabel("Your CV").fill("CV");
  await page.getByLabel("Job description").fill("Job");
  await page.getByRole("button", { name: "Analyse match" }).click();

  await expect(page.getByText("to save results to your history")).toBeVisible();
});
