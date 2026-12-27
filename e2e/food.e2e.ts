import { type Browser, expect, type Page, test } from "@playwright/test";

// Unique names per run, so repeated runs against the same test user do not see each other's items.
const run = Date.now().toString(36);
const milk = `Milk ${run}`;
const bread = `Bread ${run}`;
const toast = `Toast ${run}`;

async function signIn(page: Page, user = process.env.E2E_USER, password = process.env.E2E_PASSWORD) {
  if (!user || !password) throw new Error("Set E2E_USER and E2E_PASSWORD (a throwaway dev test user)");
  await page.goto("/api/auth/login");
  await page.locator('input[name="uidField"]').fill(user);
  await page.getByRole("button", { name: /log in|continue|sign in/i }).click();
  // The password step is rendered after the username step; wait for its own field.
  await page.getByRole("textbox", { name: "Password" }).fill(password);
  await page.getByRole("button", { name: /log in|continue|sign in/i }).click();
  // Back on the platform (Authentik lives on its own host).
  await page.waitForURL((url) => url.host === new URL(process.env.E2E_BASE_URL ?? "http://localhost").host);
}

const section = (page: Page, name: string) => page.getByRole("region", { name });
const row = (page: Page, list: string, item: string) => section(page, list).getByRole("listitem").filter({ hasText: item });

test("signed out, Shopping and Food ask to sign in", async ({ page }) => {
  for (const path of ["/shopping", "/food"]) {
    await page.goto(path);
    await expect(page.getByRole("link", { name: "Sign in" }).last()).toBeVisible();
  }
});

test.describe("signed in", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("Shopping and Food fit a phone screen (no sideways scrolling)", async ({ page }) => {
    for (const path of ["/shopping", "/food"]) {
      await page.goto(path);
      await page.getByRole("link", { name: "Sign out" }).waitFor();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });

  test("add, buy and add again keeps the note", async ({ page }) => {
    await page.goto("/shopping");
    await page.getByLabel("Product", { exact: true }).fill(milk);
    await page.getByLabel("Note").fill("2 litres");
    await page.getByRole("form", { name: "Add a product" }).getByRole("button", { name: "Add" }).click();
    await expect(row(page, "On the list", milk)).toContainText("2 litres");

    await row(page, "On the list", milk).getByRole("button", { name: "Bought" }).click();
    await expect(row(page, "Bought before", milk)).toContainText("bought today");
    await expect(row(page, "On the list", milk)).toHaveCount(0);

    await row(page, "Bought before", milk).getByRole("button", { name: "Add" }).click();
    await expect(row(page, "On the list", milk)).toContainText("2 litres");
    await row(page, "On the list", milk).getByRole("button", { name: "Remove" }).click();
    await expect(row(page, "On the list", milk)).toHaveCount(0);
  });

  test("a recipe sends what is missing to the list; bought counts as at home; cooked takes it down", async ({ page }) => {
    await page.goto("/food");
    await page.getByText("New recipe").click();
    await page.locator("#new-name").fill(toast);
    await page.locator("#new-ingredients").fill(`${bread}, 2 slices`);
    await page.getByRole("button", { name: "Add recipe" }).click();

    const recipe = section(page, "Recipes").getByRole("listitem").filter({ hasText: toast }).first();
    await expect(recipe.getByRole("listitem").filter({ hasText: bread })).toContainText("missing");
    await recipe.getByRole("button", { name: "Add 1 missing to the shopping list" }).click();
    await expect(recipe).toContainText("on the list");

    await page.goto("/shopping");
    await row(page, "On the list", bread).getByRole("button", { name: "Bought" }).click();
    await expect(row(page, "Bought before", bread)).toBeVisible();

    await page.goto("/food");
    await expect(row(page, "Fridge", bread)).toContainText("Plenty");
    await expect(recipe.getByRole("listitem").filter({ hasText: bread })).toContainText("at home");
    await recipe.getByRole("button", { name: "Cooked" }).click();
    await expect(row(page, "Fridge", bread)).toContainText("A little left");

    await recipe.getByText("Delete…").click();
    await recipe.getByRole("button", { name: "Yes, delete" }).click();
    await expect(section(page, "Recipes").getByText(toast)).toHaveCount(0);
  });

  test("a household: invite by email, the other joins, one shared list, leaving keeps it with the others", async ({ page, browser }) => {
    const second = process.env.E2E_USER2;
    test.skip(!second || !process.env.E2E_PASSWORD2, "Set E2E_USER2 / E2E_PASSWORD2 (a second throwaway user)");
    const butter = `Butter ${run}`;
    await page.goto("/profile");
    await page.getByLabel("Email of the person to share with").fill(`${second}@example.com`);
    await page.getByRole("form", { name: "Invite to household" }).getByRole("button", { name: "Invite" }).click();
    await expect(page.getByText(/Invitation sent/)).toBeVisible();

    const other = await newPage(browser);
    await signIn(other, second, process.env.E2E_PASSWORD2);
    await other.goto("/profile");
    await other.getByText(/invited you to their household/).waitFor();
    await other.getByRole("button", { name: "Join" }).click();
    await expect(other.getByRole("list", { name: "Members" }).getByRole("listitem")).toHaveCount(2);

    // What one adds, the other sees, with who added it; Finance stays apart (not tested here: unchanged service).
    await other.goto("/shopping");
    await other.getByLabel("Product", { exact: true }).fill(butter);
    await other.getByRole("form", { name: "Add a product" }).getByRole("button", { name: "Add" }).click();
    await expect(row(other, "On the list", butter)).toBeVisible();
    await page.goto("/shopping");
    await expect(row(page, "On the list", butter)).toContainText(`added by ${second}`);
    await row(page, "On the list", butter).getByRole("button", { name: "Bought" }).click();
    await other.goto("/shopping");
    await expect(row(other, "Bought before", butter)).toContainText(/last bought by/);

    // Leaving: the list stays with the first person; the second starts empty (also resets the users for the next run).
    await other.goto("/profile");
    await other.getByRole("button", { name: "Leave household" }).click();
    await expect(other.getByText(/You left/)).toBeVisible();
    await other.goto("/shopping");
    await expect(row(other, "Bought before", butter)).toHaveCount(0);
    await page.goto("/shopping");
    await expect(row(page, "Bought before", butter)).toBeVisible();
    await other.close();
  });
});

async function newPage(browser: Browser) {
  const context = await browser.newContext({ ...test.info().project.use });
  return context.newPage();
}
