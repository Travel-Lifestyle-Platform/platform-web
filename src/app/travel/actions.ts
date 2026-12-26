"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { answerInvitation, contribute, createGoal, deleteGoal, invite, orderGoals, setTickets } from "@/lib/platform";
import type { FormState } from "../finance/actions";

// travel-service checks membership and validates every value; these pass the signed-in user's token on.
const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
};
const number = (form: FormData, key: string) => {
  const t = text(form, key).replace(",", ".");
  return t === "" ? null : Number(t);
};
const done = (prev: FormState): FormState => {
  revalidatePath("/travel");
  revalidatePath("/");
  return { error: null, done: prev.done + 1 };
};

export async function addGoal(prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) return prev;
  const sent = await createGoal(session.accessToken, {
    city: text(form, "city"), country: text(form, "country"), origin: text(form, "origin") || undefined, month: text(form, "month"),
    startDate: text(form, "startDate") || null, nights: number(form, "nights") ?? 0, travellers: number(form, "travellers") ?? 1,
    mode: text(form, "mode") || "PLANE",
  });
  return sent.ok ? done(prev) : { error: sent.error, done: prev.done };
}

export async function putAside(prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  const amount = number(form, "amount");
  if (!session) return prev;
  if (amount === null || Number.isNaN(amount)) return { error: "How much did you put aside?", done: prev.done };
  const sent = await contribute(session.accessToken, text(form, "id"), amount);
  return sent.ok ? done(prev) : { error: sent.error, done: prev.done };
}

export async function tickets(prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) return prev;
  const sent = await setTickets(session.accessToken, text(form, "id"), number(form, "amount"));
  return sent.ok ? done(prev) : { error: sent.error, done: prev.done };
}

export async function share(prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) return prev;
  const sent = await invite(session.accessToken, text(form, "id"), text(form, "email"));
  if (!sent.ok) return { error: sent.error, done: prev.done };
  return { error: null, done: prev.done + 1, note: "Invitation sent. They will see it in Travel when they sign in with that email." };
}

/** Up or down one place in the person's own order. */
export async function move(form: FormData) {
  const session = await getSession();
  const ids = text(form, "order").split(",").filter(Boolean);
  if (!session || ids.length === 0) return;
  await orderGoals(session.accessToken, ids);
  revalidatePath("/travel");
  revalidatePath("/");
}

export async function remove(form: FormData) {
  const session = await getSession();
  if (!session) return;
  await deleteGoal(session.accessToken, text(form, "id"));
  revalidatePath("/travel");
  revalidatePath("/");
}

export async function answer(form: FormData) {
  const session = await getSession();
  if (!session) return;
  await answerInvitation(session.accessToken, text(form, "id"), text(form, "answer") === "accept");
  revalidatePath("/travel");
}
