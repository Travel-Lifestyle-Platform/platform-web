"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { saveProfile, subscribePush, TOPICS, testPush, unsubscribePush } from "@/lib/platform";
import type { FormState } from "../finance/actions";

const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
};

export async function save(prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) return prev;
  const sent = await saveProfile(session.accessToken, {
    quietFrom: text(form, "quietFrom"), quietTo: text(form, "quietTo"), morning: text(form, "morning"),
    topics: TOPICS.filter((t) => form.get(`topic-${t}`) === "on"), homeCity: text(form, "homeCity") || null,
    zone: text(form, "zone") || "Europe/Sofia",
  });
  if (!sent.ok) return { error: sent.error, done: prev.done };
  revalidatePath("/profile");
  return { error: null, done: prev.done + 1, note: "Saved." };
}

/** The browser's PushSubscription (toJSON()): endpoint + keys; notification-service accepts only real push services. */
export async function subscribe(subscription: unknown): Promise<string | null> {
  const session = await getSession();
  if (!session) return "Sign in first.";
  const sent = await subscribePush(session.accessToken, subscription);
  revalidatePath("/profile");
  return sent.ok ? null : sent.error;
}

export async function unsubscribe(endpoint: string) {
  const session = await getSession();
  if (!session) return;
  await unsubscribePush(session.accessToken, endpoint);
  revalidatePath("/profile");
}

export async function test(): Promise<number> {
  const session = await getSession();
  if (!session) return 0;
  return (await testPush(session.accessToken))?.devices ?? 0;
}
