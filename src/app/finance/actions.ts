"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import {
  addExpense,
  addRecurring,
  changeExpense,
  confirmExpense,
  confirmReceipt,
  deleteExpense,
  deleteRecurring,
  getMatches,
  type Match,
  type ReceiptLine,
  setBudget,
  setIncome,
  setRecurringMonth,
} from "@/lib/platform";

// finance-service checks who owns what and validates every value; these pass the signed-in user's token on and
// hand its refusal text back to the form.
export type FormState = { error: string | null; done: number; note?: string };

const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
};
const number = (form: FormData, key: string) => {
  const t = text(form, key).replace(",", ".");
  return t === "" ? null : Number(t);
};

function changed() {
  revalidatePath("/finance");
  revalidatePath("/finance/plan");
  revalidatePath("/");
}

/** Quick-add: one line like "crackers 1.40" (Finance page and Hub). */
export async function quickAdd(prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  const line = text(form, "text");
  if (!session) return { error: "Sign in first.", done: prev.done };
  if (!line) return { error: "Write what it was and how much, e.g. crackers 1.40.", done: prev.done };
  const category = text(form, "category");
  const sent = await addExpense(session.accessToken, { text: line, ...(category ? { category } : {}) });
  if (!sent.ok) return { error: sent.error, done: prev.done };
  changed();
  return { error: null, done: prev.done + 1 };
}

export async function edit(prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  const id = text(form, "id");
  if (!session || !id) return prev;
  const change: Record<string, unknown> = {};
  for (const key of ["note", "category", "currency"]) if (text(form, key)) change[key] = text(form, key);
  const amount = number(form, "amount");
  if (amount !== null) change.amount = amount;
  const lines = [...form.keys()].filter((k) => k.startsWith("line-") && text(form, k) !== "")
    .map((k) => ({ position: Number(k.slice(5)), amount: number(form, k) }));
  if (lines.length) change.lines = lines;
  const sent = await changeExpense(session.accessToken, id, change);
  if (!sent.ok) return { error: sent.error, done: prev.done };
  changed();
  return { error: null, done: prev.done + 1 };
}

/** "Paid?" → yes, or an estimate confirmed with the real amount. */
export async function confirm(prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  const id = text(form, "id");
  if (!session || !id) return prev;
  const sent = await confirmExpense(session.accessToken, id, number(form, "amount") ?? undefined);
  if (!sent.ok) return { error: sent.error, done: prev.done };
  changed();
  return { error: null, done: prev.done + 1 };
}

/** Delete; for a recurring cost's expense this means "not this month". */
export async function remove(form: FormData) {
  const session = await getSession();
  const id = text(form, "id");
  if (!session || !id) return;
  await deleteExpense(session.accessToken, id);
  changed();
}

export async function budget(prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  const amount = number(form, "budget");
  if (!session) return prev;
  if (amount === null || Number.isNaN(amount)) return { error: "Enter the monthly budget in EUR.", done: prev.done };
  const sent = await setBudget(session.accessToken, amount);
  if (!sent.ok) return { error: sent.error, done: prev.done };
  changed();
  return { error: null, done: prev.done + 1 };
}

export async function income(prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) return prev;
  const sent = await setIncome(session.accessToken, text(form, "month") || "base", number(form, "amount"));
  if (!sent.ok) return { error: sent.error, done: prev.done };
  changed();
  return { error: null, done: prev.done + 1 };
}

export async function recurring(prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) return prev;
  const amount = number(form, "amount");
  const day = number(form, "day");
  if (amount === null || day === null) return { error: "A fixed cost needs a name, an amount and a day of the month.", done: prev.done };
  const sent = await addRecurring(session.accessToken, {
    name: text(form, "name"), amount, dayOfMonth: day, currency: text(form, "currency") || "EUR",
  });
  if (!sent.ok) return { error: sent.error, done: prev.done };
  changed();
  return { error: null, done: prev.done + 1 };
}

export async function removeRecurring(form: FormData) {
  const session = await getSession();
  const id = text(form, "id");
  if (!session || !id) return;
  await deleteRecurring(session.accessToken, id);
  changed();
}

/** One month different for a fixed cost: another amount, or skipped. */
export async function recurringMonth(prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  const id = text(form, "id");
  if (!session || !id) return prev;
  const sent = await setRecurringMonth(session.accessToken, id, text(form, "month"), number(form, "amount"), text(form, "skipped") === "on");
  if (!sent.ok) return { error: sent.error, done: prev.done };
  changed();
  return { error: null, done: prev.done + 1 };
}

/** Suggestions for receipt lines: what was ticked in Shopping around the receipt's time. */
export async function matchesAround(at: string): Promise<Match[]> {
  const session = await getSession();
  if (!session) return [];
  return (await getMatches(session.accessToken, at)) ?? [];
}

/** Only the confirmed values are sent; the photo stayed on the phone (ADR-009, ADR-020). */
export async function saveReceipt(receipt: { receiptId: string; store: string; purchasedAt: string; total?: number; lines: ReceiptLine[] }) {
  const session = await getSession();
  if (!session) return { error: "Sign in first." };
  const sent = await confirmReceipt(session.accessToken, receipt);
  if (!sent.ok) return { error: sent.error };
  changed();
  revalidatePath("/shopping");
  redirect("/finance");
}
