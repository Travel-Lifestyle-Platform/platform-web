import { type Browser, expect, type Page, test } from "@playwright/test";

// Unique names per run, so repeated runs against the same test users do not see each other's trips.
const run = Date.now().toString(36);
const city = `Rome ${run}`;

async function signIn(page: Page, user = process.env.E2E_USER, password = process.env.E2E_PASSWORD) {
  if (!user || !password) throw new Error("Set E2E_USER and E2E_PASSWORD (a throwaway dev test user)");
  await page.goto("/api/auth/login");
  await page.locator('input[name="uidField"]').fill(user);
  await page.getByRole("button", { name: /log in|continue|sign in/i }).click();
  await page.getByRole("textbox", { name: "Password" }).fill(password);
  await page.getByRole("button", { name: /log in|continue|sign in/i }).click();
  await page.waitForURL((url) => url.host === new URL(process.env.E2E_BASE_URL ?? "http://localhost").host, { waitUntil: "commit" });
}

/** Opens a page and waits until it is interactive (forms submit through React). */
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

const trip = (page: Page, name: string) => page.getByRole("region", { name: "Goals" }).getByRole("listitem").filter({ hasText: name }).first();

async function setIncome(page: Page, amount: string) {
  await open(page, "/finance/plan");
  await page.getByLabel("Usual monthly income (EUR)").fill(amount);
  await page.getByRole("form", { name: "Monthly income" }).getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Left per month")).toBeVisible();
}

async function addTrip(page: Page, name: string, country: string, mode = "PLANE") {
  await open(page, "/travel");
  const form = page.getByRole("form", { name: "Add a trip" });
  await form.getByLabel("City").fill(name);
  await form.getByLabel("Country").selectOption({ label: country });
  const next = new Date();
  next.setMonth(next.getMonth() + 3);
  await form.getByLabel("Month").fill(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`);
  await form.getByLabel("How").selectOption(mode);
  await form.getByRole("button", { name: "Add trip" }).click();
  await expect(trip(page, name)).toBeVisible();
}

/** Opens a trip's details directly: a click can land while the list re-renders after the last action and be undone. */
async function expand(row: ReturnType<Page["locator"]>) {
  await row.locator("details").evaluate((d) => ((d as HTMLDetailsElement).open = true));
}

/** Repeated runs reuse the same test user: start from an empty list. */
async function clearTrips(page: Page) {
  await open(page, "/travel");
  // The list streams in after the page shell: wait for it before counting.
  await page.getByRole("heading", { name: "Your trips" }).waitFor();
  const rows = page.getByRole("region", { name: "Goals" }).getByRole("listitem");
  while ((await rows.count()) > 0) {
    const before = await rows.count();
    const first = rows.first();
    await expand(first);
    await first.getByRole("button", { name: /Delete trip|Leave trip/ }).click();
    await expect(rows).toHaveCount(before - 1);
  }
}

test("signed out, Travel and Profile ask to sign in", async ({ page }) => {
  for (const path of ["/travel", "/profile"]) {
    await page.goto(path);
    await expect(page.getByRole("link", { name: "Sign in" }).last()).toBeVisible();
  }
});

test.describe("signed in", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  test("a trip gets a rough cost and a date from what Finance says is left", async ({ page }) => {
    await clearTrips(page);
    await setIncome(page, "2500");
    await addTrip(page, city, "Italy");
    const row = trip(page, city);
    await expect(row).toContainText("€");
    await expect(row).toContainText(/affordable|covered/);
    await expect(page.getByText(/You can put aside about/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test("by car the cost has fuel and road charges", async ({ page }) => {
    // A real city: the route needs to find it (a made-up name says "distance unknown").
    await addTrip(page, "Belgrade", "Serbia", "CAR");
    await expect(trip(page, "Belgrade")).toContainText(/fuel .*road charges/);
    await expect(trip(page, "Belgrade")).toContainText("km each way");
  });

  test("putting money aside and reordering", async ({ page }) => {
    await open(page, "/travel");
    const row = trip(page, city);
    await expand(row);
    await row.getByLabel("Amount put aside").fill("100");
    await row.getByRole("button", { name: "Put aside" }).click();
    await expect(trip(page, city)).toContainText("€100.00 of");
    const belgrade = trip(page, "Belgrade");
    await expand(belgrade);
    await belgrade.getByRole("button", { name: "↑ Earlier" }).click();
    await expect(page.getByRole("region", { name: "Goals" }).getByRole("listitem").first()).toContainText("Belgrade");
  });

  test("a budget change becomes a card in the Hub, which can be dismissed", async ({ page }) => {
    test.setTimeout(120_000);
    await setIncome(page, "2500");
    await page.goto("/travel");
    await setIncome(page, "900");
    await page.goto("/travel");
    const card = page.getByRole("list", { name: "For you" }).getByRole("listitem").filter({ hasText: "What you can put aside changed" }).first();
    await expect(async () => {
      await page.goto("/");
      await expect(card).toBeVisible();
    }).toPass({ timeout: 30_000 });
    // Interactive before the click (the Hub streams for a while, so "network idle" is not a usable signal there).
    await page.getByRole("form", { name: "Add an expense" }).getByRole("button", { name: "Add" }).waitFor();
    await card.getByRole("button", { name: /Dismiss/ }).click();
    await expect(async () => {
      await page.goto("/");
      await expect(card).toHaveCount(0);
    }).toPass({ timeout: 30_000 });
    await setIncome(page, "2500");
  });

  test("profile: quiet hours and topics are saved; push needs a device first", async ({ page }) => {
    await open(page, "/profile");
    await page.getByLabel("Quiet from").fill("23:00");
    await page.getByLabel("Morning message at").fill("07:30");
    await page.getByLabel("Shopping").uncheck();
    await page.getByRole("form", { name: "Notification settings" }).getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Saved.")).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Quiet from")).toHaveValue("23:00");
    await expect(page.getByLabel("Shopping")).not.toBeChecked();
    await page.getByLabel("Shopping").check();
    await page.getByRole("form", { name: "Notification settings" }).getByRole("button", { name: "Save" }).click();
    await page.getByRole("button", { name: "Send me a test" }).click();
    await expect(page.getByText(/No device received it|Sent to/)).toBeVisible();
  });

  test("a shared trip: invite by email, the other person joins, savings stay private", async ({ page, browser }) => {
    const second = process.env.E2E_USER2;
    test.skip(!second || !process.env.E2E_PASSWORD2, "Set E2E_USER2 / E2E_PASSWORD2 (a second throwaway user)");
    await open(page, "/travel");
    const row = trip(page, city);
    await expand(row);
    await row.getByLabel("Email of the person to save with").fill(`${second}@example.com`);
    await row.getByRole("button", { name: "Invite" }).click();
    await expect(page.getByText(/Invitation sent/)).toBeVisible();

    const other = await newPage(browser);
    await signIn(other, second, process.env.E2E_PASSWORD2);
    await open(other, "/travel");
    await other.getByText(new RegExp(`save together for ${city}`)).waitFor();
    await other.getByRole("button", { name: "Join" }).click();
    const shared = trip(other, city);
    await expect(shared).toContainText("shared with 1");
    await expand(shared);
    await shared.getByLabel("Amount put aside").fill("50");
    await shared.getByRole("button", { name: "Put aside" }).click();
    await expect(trip(other, city)).toContainText("yours: €50.00");

    await open(page, "/travel");
    await expect(trip(page, city)).toContainText("€150.00 of");
    await expect(trip(page, city)).toContainText("yours: €100.00");
    await other.close();
  });
});

async function newPage(browser: Browser) {
  const context = await browser.newContext({ ...test.info().project.use });
  return context.newPage();
}
