"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { addItem, itemAction } from "@/lib/platform";

// food-service checks who owns each item; these only pass the signed-in user's token on.
const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
};

export async function add(form: FormData) {
  const session = await getSession();
  const name = text(form, "name");
  if (!session || !name) return;
  await addItem(session.accessToken, name, text(form, "note") || null);
  revalidatePath("/shopping");
}

async function act(action: "bought" | "remove" | "snooze", form: FormData) {
  const session = await getSession();
  const id = text(form, "id");
  if (!session || !id) return;
  await itemAction(session.accessToken, id, action);
  revalidatePath("/shopping");
}

export async function bought(form: FormData) {
  await act("bought", form);
}

export async function remove(form: FormData) {
  await act("remove", form);
}

export async function snooze(form: FormData) {
  await act("snooze", form);
}
