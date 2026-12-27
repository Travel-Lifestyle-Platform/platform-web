"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import {
  answerHouseholdInvite, cancelHouseholdInvite, inviteToHousehold, leaveHousehold, saveProfile, subscribePush, TOPICS, testPush, unsubscribePush,
} from "@/lib/platform";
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

export async function inviteHousehold(prev: FormState, form: FormData): Promise<FormState> {
  const session = await getSession();
  if (!session) return prev;
  const sent = await inviteToHousehold(session.accessToken, text(form, "email"));
  if (!sent.ok) return { error: sent.error, done: prev.done };
  revalidatePath("/profile");
  return { error: null, done: prev.done + 1, note: "Invitation sent. They will see it in their Profile when they sign in with that email." };
}

/** Accept, decline (invitations to me) or cancel (one my household sent). */
export async function answerHousehold(form: FormData) {
  const session = await getSession();
  if (!session) return;
  const id = text(form, "id");
  const answer = text(form, "answer");
  if (answer === "cancel") await cancelHouseholdInvite(session.accessToken, id);
  else await answerHouseholdInvite(session.accessToken, id, answer === "accept");
  revalidatePath("/profile");
  revalidatePath("/shopping");
  revalidatePath("/food");
}

export async function leave(prev: FormState): Promise<FormState> {
  const session = await getSession();
  if (!session) return prev;
  const sent = await leaveHousehold(session.accessToken);
  if (!sent.ok) return { error: sent.error, done: prev.done };
  revalidatePath("/profile");
  revalidatePath("/shopping");
  revalidatePath("/food");
  return { error: null, done: prev.done + 1, note: "You left. The shared list stays with the others; yours starts empty." };
}
