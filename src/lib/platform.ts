import { redirect } from "next/navigation";

// Server-side calls to the platform through api-gateway (cluster-internal); the access token never reaches the browser.
export type Me = { identityId: string; displayName: string | null; status: string; accessUntil: string | null; owner: boolean };
export type Person = Me;

export type Reason = "DUE" | "SOON";
export type Item = { id: string; name: string; note: string | null; onList: boolean; rhythmDays: number | null; daysSince: number | null; reason: Reason | null };
export type ShoppingPage = { list: Item[]; suggested: Item[]; known: Item[] };
export type Level = "PLENTY" | "LITTLE" | "OUT";
export type Shelf = { name: string; level: Level; daysSince: number; rhythmDays: number | null };
export type Needed = { name: string; amount: string | null; have: boolean; onList: boolean };
export type Dish = { id: string; name: string; ingredients: Needed[] };
export type KitchenPage = { fridge: Shelf[]; recipes: Dish[] };
export type Ingredient = { name: string; amount: string | null };

/**
 * `blockedSignsOut`: a 403 means the person was blocked or deleted (TC-L11) — their access token still looks valid,
 * so they are signed out at once. Owner-only identity endpoints answer 403 to others and do not set it.
 */
async function call<T>(accessToken: string, path: string, method = "GET", body?: unknown, blockedSignsOut = false): Promise<T | null> {
  const gateway = process.env.GATEWAY_URL;
  if (!gateway) return null;
  let status = 0;
  try {
    const response = await fetch(`${gateway}${path}`, {
      method,
      headers: { Authorization: `Bearer ${accessToken}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    status = response.status;
    if (response.ok) return response.status === 204 ? ({} as T) : ((await response.json()) as T);
    console.error(`${method} ${path} failed`, response.status);
  } catch (e) {
    console.error(`${method} ${path} failed`, e instanceof Error ? e.message : e);
  }
  // Outside the try: redirect() works by throwing.
  if (status === 403 && blockedSignsOut) redirect("/api/auth/logout?blocked=1");
  return null;
}

const identity = <T>(token: string, path: string, method = "GET") => call<T>(token, `/api/identity${path}`, method);
// food-service answers 403 only for blocked or deleted people.
const food = <T>(token: string, path: string, method = "GET", body?: unknown) => call<T>(token, `/api/food${path}`, method, body, true);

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
