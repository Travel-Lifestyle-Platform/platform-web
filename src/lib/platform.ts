import { redirect } from "next/navigation";

// Server-side calls to the platform through api-gateway (cluster-internal); the access token never reaches the browser.
export type Me = { identityId: string; displayName: string | null; status: string; accessUntil: string | null; owner: boolean };
export type Person = Me;

export type Reason = "DUE" | "SOON";
export type Price = { amount: number; currency: string; source: "RECEIPT" | "MINE" | "GENERIC" };
export type Item = {
  id: string; name: string; note: string | null; onList: boolean; rhythmDays: number | null; daysSince: number | null; reason: Reason | null;
  price: Price | null; addedBy: string | null; boughtBy: string | null;
};
export type PriceOption = { category: number; sample: string; median: number };
export type PriceChoice = { name: string; price: Price | null; options: PriceOption[]; category: number | null };
export type ShoppingPage = { list: Item[]; suggested: Item[]; known: Item[] };
export type Level = "PLENTY" | "LITTLE" | "OUT";
export type Shelf = { name: string; level: Level; daysSince: number; rhythmDays: number | null };
export type Needed = { name: string; amount: string | null; have: boolean; onList: boolean };
export type Dish = { id: string; name: string; ingredients: Needed[] };
export type KitchenPage = { fridge: Shelf[]; recipes: Dish[] };
export type HouseholdPage = {
  members: { identityId: string; name: string | null; you: boolean }[];
  invited: { id: string; email: string }[];
  invitations: { id: string; from: string[] }[];
};
export type Ingredient = { name: string; amount: string | null };

export const CATEGORIES = ["GROCERIES", "EATING_OUT", "GOING_OUT", "TRANSPORT", "TRAVEL", "HOME", "HEALTH", "SHOPPING", "FIXED", "OTHER"] as const;
export type Category = (typeof CATEGORIES)[number];
export type Line = { position: number; name: string; productKey: string | null; amount: number | null; boughtAt: string | null };
export type Expense = {
  id: string; spentAt: string; category: Category; note: string; amount: number | null; currency: string; amountEur: number | null;
  rate: number; rateDate: string; status: "ESTIMATED" | "UNCONFIRMED" | "CONFIRMED"; source: "MANUAL" | "SHOPPING" | "RECEIPT" | "RECURRING";
  lines: Line[]; missing: number;
};
export type Forecast = { income: number | null; recurring: number; variable: number; left: number | null; rough: boolean; months: number };
export type Month = {
  month: string; days: number; budget: number | null; spent: number; estimated: number; byCategory: Partial<Record<Category, number>>;
  curve: { day: number; spent: number }[]; missing: number; paid: { id: string; note: string; amount: number | null; currency: string }[];
  forecast: Forecast | null;
};
export type Income = { base: number | null; months: Record<string, number> };
export type Recurring = {
  id: string; name: string; category: Category; amount: number; currency: string; dayOfMonth: number;
  months: Record<string, { amount: number | null; skipped: boolean }>;
};
export type Rates = { currencies: string[]; rates: Record<string, number> };
export type Match = { name: string; productKey: string | null; estimate: number | null };
export type ReceiptLine = { name: string; amount: number; productKey: string | null };

export type Country = { code: string; name: string };
export type TripCost = { flights: number; stay: number; food: number; fuel: number; vignettes: number; ferry: number; total: number; km: number | null; straightLine: boolean };
export type Goal = {
  id: string; city: string; country: string; countryName: string; origin: string; month: string; startDate: string | null; nights: number;
  travellers: number; mode: "PLANE" | "CAR"; remindMonths: number; tickets: number | null; cost: TripCost; saved: number; mine: number;
  months: number | null; now: boolean; owner: boolean; members: number; bestMonth: number | null;
};
export type TripInvitation = { id: string; goalId: string; city: string; countryName: string; month: string };
export type TravelPage = { leftPerMonth: number | null; goals: Goal[]; invitations: TripInvitation[]; goNow: { goal: string; insteadOf: string } | null };
export type NewGoal = { city: string; country: string; origin?: string; month: string; startDate?: string | null; nights: number; travellers: number; mode: string; remindMonths?: number };
export const TOPICS = ["FOOD", "SHOPPING", "FINANCE", "TRAVEL"] as const;
export type NotificationProfile = { quietFrom: string; quietTo: string; morning: string; topics: string[]; homeCity: string | null; zone: string };
export type ProfilePage = { profile: NotificationProfile; vapidPublicKey: string; devices: number };
export type NudgeCard = { id: string; topic: string; text: string; url: string | null; createdAt: string };

/** A call whose refusal the person should read ("Currency CHF has no exchange rate."). */
export type Sent<T> = { ok: true; data: T } | { ok: false; error: string };

/**
 * `blockedSignsOut`: a 403 means the person was blocked or deleted (TC-L11) — their access token still looks valid,
 * so they are signed out at once. Owner-only identity endpoints answer 403 to others and do not set it.
 */
async function send<T>(accessToken: string, path: string, method = "GET", body?: unknown, blockedSignsOut = false): Promise<Sent<T>> {
  const gateway = process.env.GATEWAY_URL;
  if (!gateway) return { ok: false, error: "The platform cannot be reached right now." };
  let status = 0;
  let error = "Something went wrong. Try again in a minute.";
  try {
    const response = await fetch(`${gateway}${path}`, {
      method,
      headers: { Authorization: `Bearer ${accessToken}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    status = response.status;
    // 202/204 come without a body (e.g. "invitation sent"): nothing to parse.
    if (response.ok) {
      const body = await response.text();
      return { ok: true, data: (body ? JSON.parse(body) : {}) as T };
    }
    console.error(`${method} ${path} failed`, response.status);
    // A 400 carries our own service's message, written to be shown.
    if (status === 400) error = ((await response.json().catch(() => null)) as { error?: string } | null)?.error ?? error;
  } catch (e) {
    console.error(`${method} ${path} failed`, e instanceof Error ? e.message : e);
  }
  // Outside the try: redirect() works by throwing.
  if (status === 403 && blockedSignsOut) redirect("/api/auth/logout?blocked=1");
  return { ok: false, error };
}

async function call<T>(accessToken: string, path: string, method = "GET", body?: unknown, blockedSignsOut = false): Promise<T | null> {
  const sent = await send<T>(accessToken, path, method, body, blockedSignsOut);
  return sent.ok ? sent.data : null;
}

const identity = <T>(token: string, path: string, method = "GET") => call<T>(token, `/api/identity${path}`, method);
// food-service answers 403 only for blocked or deleted people.
const food = <T>(token: string, path: string, method = "GET", body?: unknown) => call<T>(token, `/api/food${path}`, method, body, true);
const foodSend = <T>(token: string, path: string, method: string, body?: unknown) => send<T>(token, `/api/food${path}`, method, body, true);

// finance-service answers 403 only for blocked or deleted people, like food-service.
const finance = <T>(token: string, path: string, method = "GET", body?: unknown) => call<T>(token, `/api/finance${path}`, method, body, true);
const financeSend = <T>(token: string, path: string, method: string, body?: unknown) => send<T>(token, `/api/finance${path}`, method, body, true);

const travel = <T>(token: string, path: string, method = "GET", body?: unknown) => call<T>(token, `/api/travel${path}`, method, body, true);
const travelSend = <T>(token: string, path: string, method: string, body?: unknown) => send<T>(token, `/api/travel${path}`, method, body, true);
const notifications = <T>(token: string, path: string, method = "GET", body?: unknown) =>
  call<T>(token, `/api/notifications${path}`, method, body, true);
const notificationsSend = <T>(token: string, path: string, method: string, body?: unknown) =>
  send<T>(token, `/api/notifications${path}`, method, body, true);

export const getMe = (accessToken: string) => call<Me>(accessToken, "/api/identity/me", "GET", undefined, true);
export const getPeople = (accessToken: string) => identity<Person[]>(accessToken, "/people");
export const extendPerson = (accessToken: string, id: string) => identity<Person>(accessToken, `/people/${id}/extend`, "POST");
export const unblockPerson = (accessToken: string, id: string) => identity<object>(accessToken, `/people/${id}/unblock`, "POST");
export const blockPerson = (accessToken: string, id: string) => identity<object>(accessToken, `/people/${id}/block`, "POST");
export const deletePerson = (accessToken: string, id: string) => identity<object>(accessToken, `/people/${id}`, "DELETE");

export const getShopping = (accessToken: string) => food<ShoppingPage>(accessToken, "/shopping");
export const addItem = (accessToken: string, name: string, note: string | null) => food<{ id: string }>(accessToken, "/shopping/items", "POST", { name, note });
export const itemAction = (accessToken: string, id: string, action: "bought" | "remove" | "snooze") =>
  food<object>(accessToken, `/shopping/items/${encodeURIComponent(id)}/${action}`, "POST");

export const getKitchen = (accessToken: string) => food<KitchenPage>(accessToken, "/kitchen");
export const createRecipe = (accessToken: string, name: string, ingredients: Ingredient[]) =>
  food<{ id: string }>(accessToken, "/kitchen/recipes", "POST", { name, ingredients });
export const replaceRecipe = (accessToken: string, id: string, name: string, ingredients: Ingredient[]) =>
  food<object>(accessToken, `/kitchen/recipes/${encodeURIComponent(id)}`, "PUT", { name, ingredients });
export const deleteRecipe = (accessToken: string, id: string) => food<object>(accessToken, `/kitchen/recipes/${encodeURIComponent(id)}`, "DELETE");
export const recipeAction = (accessToken: string, id: string, action: "shop" | "cooked") =>
  food<object>(accessToken, `/kitchen/recipes/${encodeURIComponent(id)}/${action}`, "POST");

export const getHousehold = (t: string) => food<HouseholdPage>(t, "/household");
export const inviteToHousehold = (t: string, email: string) => foodSend<object>(t, "/household/invites", "POST", { email });
export const cancelHouseholdInvite = (t: string, id: string) => food<object>(t, `/household/invites/${encodeURIComponent(id)}`, "DELETE");
export const answerHouseholdInvite = (t: string, id: string, accept: boolean) =>
  food<object>(t, `/household/invites/${encodeURIComponent(id)}/${accept ? "accept" : "decline"}`, "POST");
export const leaveHousehold = (t: string) => foodSend<object>(t, "/household/leave", "POST");
export const getPriceChoice = (accessToken: string, id: string) => food<PriceChoice>(accessToken, `/shopping/items/${encodeURIComponent(id)}/price`);
export const setPrice = (accessToken: string, id: string, change: { category?: number | null; amount?: number | null }) =>
  food<object>(accessToken, `/shopping/items/${encodeURIComponent(id)}/price`, "PUT", change);

const month = (m?: string) => (m ? `?month=${encodeURIComponent(m)}` : "");
export const getMonth = (accessToken: string, m?: string) => finance<Month>(accessToken, `/month${month(m)}`);
export const getExpenses = (accessToken: string, m?: string) => finance<Expense[]>(accessToken, `/expenses${month(m)}`);
export const addExpense = (accessToken: string, input: { text?: string; note?: string; amount?: number; currency?: string; category?: string; spentAt?: string }) =>
  financeSend<Expense>(accessToken, "/expenses", "POST", input);
export const changeExpense = (accessToken: string, id: string, change: Record<string, unknown>) =>
  financeSend<Expense>(accessToken, `/expenses/${encodeURIComponent(id)}`, "PATCH", change);
export const confirmExpense = (accessToken: string, id: string, amount?: number) =>
  financeSend<Expense>(accessToken, `/expenses/${encodeURIComponent(id)}/confirm`, "POST", amount === undefined ? {} : { amount });
export const deleteExpense = (accessToken: string, id: string) => finance<object>(accessToken, `/expenses/${encodeURIComponent(id)}`, "DELETE");
export const setBudget = (accessToken: string, monthlyEur: number) => financeSend<object>(accessToken, "/budget", "PUT", { monthlyEur });
export const getRates = (accessToken: string) => finance<Rates>(accessToken, "/rates");
export const getIncome = (accessToken: string) => finance<Income>(accessToken, "/income");
export const setIncome = (accessToken: string, m: string, amount: number | null) => financeSend<object>(accessToken, "/income", "PUT", { month: m, amount });
export const getRecurring = (accessToken: string) => finance<Recurring[]>(accessToken, "/recurring");
export const addRecurring = (accessToken: string, r: { name: string; amount: number; currency?: string; dayOfMonth: number }) =>
  financeSend<{ id: string }>(accessToken, "/recurring", "POST", r);
export const deleteRecurring = (accessToken: string, id: string) => finance<object>(accessToken, `/recurring/${encodeURIComponent(id)}`, "DELETE");
export const setRecurringMonth = (accessToken: string, id: string, m: string, amount: number | null, skipped: boolean) =>
  financeSend<object>(accessToken, `/recurring/${encodeURIComponent(id)}/month`, "PUT", { month: m, amount, skipped });
export const getMatches = (accessToken: string, at: string) => finance<Match[]>(accessToken, `/receipts/matches?at=${encodeURIComponent(at)}`);
export const confirmReceipt = (accessToken: string, r: { receiptId: string; store: string; purchasedAt: string; total?: number; lines: ReceiptLine[] }) =>
  financeSend<Expense>(accessToken, "/receipts", "POST", r);

export const getCountries = (t: string) => travel<Country[]>(t, "/countries");
export const getTravel = (t: string) => travel<TravelPage>(t, "/goals");
export const createGoal = (t: string, g: NewGoal) => travelSend<{ id: string }>(t, "/goals", "POST", g);
export const deleteGoal = (t: string, id: string) => travel<object>(t, `/goals/${encodeURIComponent(id)}`, "DELETE");
export const orderGoals = (t: string, ids: string[]) => travel<object>(t, "/goals/order", "PUT", { ids });
export const contribute = (t: string, id: string, amount: number) => travelSend<object>(t, `/goals/${encodeURIComponent(id)}/contributions`, "POST", { amount });
export const setTickets = (t: string, id: string, amount: number | null) => travelSend<object>(t, `/goals/${encodeURIComponent(id)}/tickets`, "PUT", { amount });
export const invite = (t: string, id: string, email: string) => travelSend<object>(t, `/goals/${encodeURIComponent(id)}/invitations`, "POST", { email });
export const answerInvitation = (t: string, id: string, accept: boolean) =>
  travel<object>(t, `/invitations/${encodeURIComponent(id)}/${accept ? "accept" : "decline"}`, "POST");

export const getProfile = (t: string) => notifications<ProfilePage>(t, "/profile");
export const saveProfile = (t: string, p: NotificationProfile) => notificationsSend<object>(t, "/profile", "PUT", p);
export const subscribePush = (t: string, s: unknown) => notificationsSend<object>(t, "/subscriptions", "POST", s);
export const unsubscribePush = (t: string, endpoint: string) => notifications<object>(t, "/subscriptions", "DELETE", { endpoint });
export const testPush = (t: string) => notifications<{ devices: number }>(t, "/test", "POST");
export const getCards = (t: string) => notifications<NudgeCard[]>(t, "/cards");
export const dismissCard = (t: string, id: string) => notifications<object>(t, `/cards/${encodeURIComponent(id)}/dismiss`, "POST");

/** "€1,234.50" — money always in the person's view as EUR with two decimals. */
export function money(amount: number | null, currency = "EUR"): string {
  if (amount === null) return "—";
  return new Intl.NumberFormat("en-IE", { style: "currency", currency, minimumFractionDigits: currency === "JPY" ? 0 : 2 }).format(amount);
}

export const categoryName = (c: Category) => (c === "FIXED" ? "Fixed costs" : c.charAt(0) + c.slice(1).toLowerCase().replace("_", " "));

/** "2026-12" → "December 2026". */
export const monthName = (month: string) =>
  new Date(`${month}-01T12:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

/** "every 7 days · last 8 days ago": why a product is suggested, in words. */
export function explain(item: Pick<Item, "rhythmDays" | "daysSince">): string {
  const parts = [];
  if (item.rhythmDays !== null) parts.push(`you buy it about every ${days(item.rhythmDays)}`);
  if (item.daysSince !== null) parts.push(item.daysSince === 0 ? "bought today" : `last ${days(item.daysSince)} ago`);
  return parts.join(" · ");
}

export const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

/** One ingredient per line, the amount after the first comma: "Eggs, 3" → {name: "Eggs", amount: "3"}. */
export function parseIngredients(text: string): Ingredient[] {
  return text
    .split("\n")
    .map((line) => {
      const comma = line.indexOf(",");
      const name = (comma < 0 ? line : line.slice(0, comma)).trim();
      const amount = comma < 0 ? "" : line.slice(comma + 1).trim();
      return { name, amount: amount || null };
    })
    .filter((i) => i.name);
}

export const ingredientsText = (ingredients: Pick<Needed, "name" | "amount">[]) =>
  ingredients.map((i) => (i.amount ? `${i.name}, ${i.amount}` : i.name)).join("\n");

/** Days until the end of access, rounded up; null for the owner (no end). */
export function daysLeft(accessUntil: string | null, now = Date.now()): number | null {
  return accessUntil ? Math.ceil((Date.parse(accessUntil) - now) / 86_400_000) : null;
}
