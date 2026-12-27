import { expect, type Page, test } from "@playwright/test";

// Unique names per run, so repeated runs against the same test user do not see each other's rows.
const run = Date.now().toString(36);

async function signIn(page: Page) {
  const user = process.env.E2E_USER;
  const password = process.env.E2E_PASSWORD;
  if (!user || !password) throw new Error("Set E2E_USER and E2E_PASSWORD (a throwaway dev test user)");
  await page.goto("/api/auth/login");
  await page.locator('input[name="uidField"]').fill(user);
  await page.getByRole("button", { name: /log in|continue|sign in/i }).click();
  await page.getByRole("textbox", { name: "Password" }).fill(password);
  await page.getByRole("button", { name: /log in|continue|sign in/i }).click();
  // "commit": the Hub streams its status section, so waiting for "load" can take long on a busy machine.
  await page.waitForURL((url) => url.host === new URL(process.env.E2E_BASE_URL ?? "http://localhost").host, { waitUntil: "commit" });
}

/** Opens a page and waits until it is interactive (forms submit through React, not as plain HTML). */
async function open(page: Page, path: string) {
  await page.goto(path);
  await hydrated(page);
}

/** React has taken over the page (its fiber is on <main>): forms now submit through React. "Network idle" is not used:
 * Next keeps link prefetches open for a long time. */
async function hydrated(page: Page) {
  await page.waitForFunction(() => {
    const main = document.querySelector("main");
    return !!main && Object.keys(main).some((k) => k.startsWith("__reactFiber"));
  });
}

const expenses = (page: Page) => page.getByRole("region", { name: "Expenses" });
const expense = (page: Page, text: string) => expenses(page).getByRole("listitem").filter({ hasText: text }).first();

async function quickAdd(page: Page, text: string) {
  const form = page.getByRole("form", { name: "Add an expense" });
  await form.getByLabel("Expense", { exact: true }).fill(text);
  await form.getByRole("button", { name: "Add" }).click();
}

test("signed out, Finance asks to sign in and the Hub's quick-add is a demo", async ({ page }) => {
  await open(page, "/finance");
  await expect(page.getByRole("link", { name: "Sign in" }).last()).toBeVisible();
  await open(page, "/");
  await expect(page.getByText("sample data · demo household")).toBeVisible();
  const demo = page.getByRole("form", { name: "Try quick-add" });
  await demo.getByLabel("Expense", { exact: true }).fill(`demo coffee ${run} 2.50`);
  await demo.getByRole("button", { name: "Add" }).click();
  await expect(page.getByText(`demo coffee ${run}`)).toBeVisible();
  await page.reload();
  await expect(page.getByText(`demo coffee ${run}`)).toHaveCount(0);
});

test.describe("signed in", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("one-line expenses, currencies, refusals and categories", async ({ page }) => {
    await open(page, "/finance");
    await quickAdd(page, `крекери ${run} 1.40`);
    await expect(expense(page, `крекери ${run}`)).toContainText("Groceries");
    await expect(expense(page, `крекери ${run}`)).toContainText("€1.40");

    await quickAdd(page, `ramen ${run} 400 JPY`);
    await expect(expense(page, `ramen ${run}`)).toContainText("¥400");
    await expect(expense(page, `ramen ${run}`)).toContainText("= €");

    await quickAdd(page, `hotel ${run} 300 XYZ`);
    await expect(page.getByRole("form", { name: "Add an expense" }).getByRole("alert")).toContainText("XYZ has no exchange rate");

    const row = expense(page, `крекери ${run}`);
    await row.getByText("Change").click();
    await row.getByLabel("Category").selectOption("GOING_OUT");
    await row.getByRole("button", { name: "Save" }).click();
    await expect(expense(page, `крекери ${run}`)).toContainText("Going out");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("the Hub's Finance button opens Finance", async ({ page }) => {
    await open(page, "/");
    await page.getByRole("link", { name: /Finance/ }).first().click();
    await page.waitForURL("**/finance");
  });

  test("English product names find Bulgarian prices", async ({ page }) => {
    await open(page, "/shopping");
    const name = `Milk ${run}`;
    await page.getByLabel("Product", { exact: true }).fill(name);
    await page.getByRole("form", { name: "Add a product" }).getByRole("button", { name: "Add" }).click();
    await page.getByRole("region", { name: "On the list" }).getByRole("listitem").filter({ hasText: name }).getByRole("link").click();
    await expect(page.getByRole("heading", { name: `Price of ${name}` })).toBeVisible();
    await expect(page.getByRole("region", { name: "Typical products" }).getByRole("listitem").first()).toContainText(/мляко/i);
  });

  test("budget, curve and the Hub tile", async ({ page }) => {
    await open(page, "/finance");
    await page.locator("summary", { hasText: /budget/i }).click();
    await page.getByLabel("Monthly budget in EUR").fill("1200");
    await page.getByRole("form", { name: "Monthly budget" }).getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("of the €1,200.00 budget")).toBeVisible();
    await expect(page.getByRole("img", { name: /Spent .* of €1,200\.00/ })).toBeVisible();

    await open(page, "/");
    const tile = page.getByLabel("Your money");
    await expect(tile).toContainText("of the €1,200.00 budget");
    await expect(page.getByText("sample data · demo household")).toHaveCount(0);
    await tile.getByLabel("Expense", { exact: true }).fill(`hub taxi ${run} 7`);
    await tile.getByRole("button", { name: "Add" }).click();
    await expect(tile).toContainText(`hub taxi ${run}`);
  });

  test("fixed cost asks Paid? and income stays private", async ({ page }) => {
    await open(page, "/finance/plan");
    await page.getByLabel("Usual monthly income (EUR)").fill("2500");
    await page.getByRole("form", { name: "Monthly income" }).getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Left per month")).toBeVisible();
    await page.getByLabel("Name").fill(`leasing ${run}`);
    await page.getByRole("form", { name: "Add a fixed cost" }).getByLabel("Amount").fill("350");
    await page.getByLabel("Day of the month").fill("1");
    await page.getByRole("form", { name: "Add a fixed cost" }).getByRole("button", { name: "Add" }).click();
    await expect(page.getByRole("region", { name: "Fixed costs" })).toContainText(`leasing ${run}`);

    await open(page, "/finance");
    const prompt = page.getByRole("list", { name: "Paid?" }).getByRole("listitem").filter({ hasText: `leasing ${run}` });
    await expect(prompt).toBeVisible();
    await prompt.getByRole("button", { name: "Paid" }).click();
    await expect(prompt).toHaveCount(0);
    await expect(expense(page, `leasing ${run}`)).toContainText("Fixed costs");
  });

  test("a ticked product becomes an estimated grocery expense", async ({ page }) => {
    await open(page, "/shopping");
    const name = `Яйца ${run}`;
    await page.getByLabel("Product", { exact: true }).fill(name);
    await page.getByRole("form", { name: "Add a product" }).getByRole("button", { name: "Add" }).click();
    const row = page.getByRole("region", { name: "On the list" }).getByRole("listitem").filter({ hasText: name });
    await row.getByRole("button", { name: "Bought" }).click();
    await expect(page.getByRole("region", { name: "Bought before" }).getByRole("listitem").filter({ hasText: name })).toBeVisible();

    // The event travels Shopping → broker → Finance; give it a few seconds.
    // Only reading here: a plain load is enough (waiting for network idle also waits for Next's link prefetches).
    await expect(async () => {
      await page.goto("/finance");
      await expect(expense(page, name)).toContainText("estimated");
    }).toPass({ timeout: 60_000 });
  });

  test("a receipt photo is read on the device and confirmed line by line", async ({ page }) => {
    const photo = process.env.E2E_RECEIPT;
    test.skip(!photo, "Set E2E_RECEIPT to a receipt photo (kept outside the repository)");
    // OCR runs in the browser: the first run downloads ~10 MB and reads for a while.
    test.setTimeout(240_000);
    await open(page, "/finance/receipt");
    await expect(page.locator('input[type="file"]')).toBeEnabled();
    await page.locator('input[type="file"]').setInputFiles(photo!);
    await expect(page.getByRole("region", { name: "Receipt" })).toBeVisible({ timeout: 120_000 });
    await expect(page.getByRole("img", { name: /Your receipt photo/ })).toBeVisible();
    await page.getByLabel("Store").fill(`Receipt ${run}`);
    // The sample is an old receipt; dated now, it lands in this month's list.
    const now = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
    await page.getByLabel("Date and time").fill(now);
    await page.getByRole("button", { name: "Save receipt" }).click();
    await page.waitForURL("**/finance");
    await expect(expense(page, `Receipt ${run}`)).toBeVisible();
  });
});
