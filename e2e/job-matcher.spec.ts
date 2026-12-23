import { expect, test } from "@playwright/test";

// The AI and network calls are mocked so tests are fast, free and repeatable
const fakeMatch = {
  score: 78,
  summary: "You are a strong match for this role.",
  matchedSkills: ["React", "TypeScript"],
  missingSkills: ["GraphQL"],
  cvSuggestions: ["Add a bullet about testing with Vitest"],
  coverLetter: "Dear Hiring Manager, I would love to join your team.",
  model: "mock-model",
};

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("shows the page title and the form", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Job Matcher");
  await expect(page.getByLabel("Your CV")).toBeVisible();
  await expect(page.getByLabel("Job description")).toBeVisible();
});

test("requires both fields before analysing", async ({ page }) => {
  await page.getByRole("button", { name: "Analyse match" }).click();
  // The browser blocks submission, so no result appears
  await expect(page.getByText("Matched skills")).toHaveCount(0);
});

test("shows the full report after analysing", async ({ page }) => {
  await page.route("**/api/match", (route) => route.fulfill({ json: fakeMatch }));

  await page.getByLabel("Your CV").fill("React and TypeScript developer");
  await page.getByLabel("Job description").fill("Frontend developer needed");
  await page.getByRole("button", { name: "Analyse match" }).click();

  await expect(page.getByText("78%")).toBeVisible();
  await expect(page.getByText("You are a strong match")).toBeVisible();
  await expect(page.getByText("React", { exact: true })).toBeVisible();
  await expect(page.getByText("GraphQL")).toBeVisible();
  await expect(page.getByText("Add a bullet about testing")).toBeVisible();
  await expect(page.getByText("Dear Hiring Manager")).toBeVisible();
});

test("shows an error when the AI is busy", async ({ page }) => {
  await page.route("**/api/match", (route) =>
    route.fulfill({ status: 503, json: { error: "All AI models are busy right now." } }),
  );

  await page.getByLabel("Your CV").fill("My CV");
  await page.getByLabel("Job description").fill("A job");
  await page.getByRole("button", { name: "Analyse match" }).click();

  await expect(page.getByText("All AI models are busy right now.")).toBeVisible();
});

test("asks the user to wait when they are rate limited", async ({ page }) => {
  // The firewall answers instead of the app, so the body is not JSON
  await page.route("**/api/match", (route) =>
    route.fulfill({ status: 429, contentType: "text/plain", body: "Too Many Requests" }),
  );
  await page.goto("/");
  await page.getByLabel("Your CV").fill("CV");
  await page.getByLabel("Job description").fill("Job");
  await page.getByRole("button", { name: "Analyse match" }).click();

  await expect(page.getByText("Please wait 10 minutes")).toBeVisible();
});

test("fills the CV box from an uploaded file", async ({ page }) => {
  await page.route("**/api/extract", (route) =>
    route.fulfill({ json: { text: "Text extracted from my PDF" } }),
  );

  await page.locator('input[type="file"]').setInputFiles({
    name: "cv.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-fake"),
  });

  await expect(page.getByLabel("Your CV")).toHaveValue("Text extracted from my PDF");
  await expect(page.getByText("cv.pdf")).toBeVisible();
});

test("shows the upload error from the server", async ({ page }) => {
  await page.route("**/api/extract", (route) =>
    route.fulfill({ status: 422, json: { error: "No text found. The file may be a scanned image." } }),
  );

  await page.locator('input[type="file"]').setInputFiles({
    name: "scan.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("x"),
  });

  await expect(page.getByText("No text found")).toBeVisible();
});

test("loads a job description from a link", async ({ page }) => {
  await page.route("**/api/job-url", (route) =>
    route.fulfill({ json: { text: "Senior React developer wanted" } }),
  );

  await page.getByLabel("Job posting link").fill("https://example.com/job");
  await page.getByRole("button", { name: "Load", exact: true }).click();

  await expect(page.getByLabel("Job description")).toHaveValue("Senior React developer wanted");
});

test("shows an error for a link that cannot be read", async ({ page }) => {
  await page.route("**/api/job-url", (route) =>
    route.fulfill({ status: 422, json: { error: "Please paste it instead." } }),
  );

  await page.getByLabel("Job posting link").fill("https://example.com/job");
  await page.getByRole("button", { name: "Load", exact: true }).click();

  await expect(page.getByText("Please paste it instead.")).toBeVisible();
});

test("copies the cover letter", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.route("**/api/match", (route) => route.fulfill({ json: fakeMatch }));

  await page.getByLabel("Your CV").fill("CV");
  await page.getByLabel("Job description").fill("Job");
  await page.getByRole("button", { name: "Analyse match" }).click();
  await page.getByRole("button", { name: "Copy" }).click();

  await expect(page.getByRole("button", { name: "Copied!" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Dear Hiring Manager");
});
