"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { blockPerson, deletePerson, extendPerson, unblockPerson } from "@/lib/platform";

// identity-service checks that the caller is the owner; these only pass the signed-in user's token on.
async function act(call: (token: string, id: string) => Promise<unknown>, form: FormData) {
  const session = await getSession();
  const id = form.get("id");
  if (!session || typeof id !== "string") return;
  await call(session.accessToken, id);
  revalidatePath("/people");
}

export async function extend(form: FormData) {
  await act(extendPerson, form);
}

export async function block(form: FormData) {
  await act(blockPerson, form);
}

export async function unblock(form: FormData) {
  await act(unblockPerson, form);
}

export async function remove(form: FormData) {
  await act(deletePerson, form);
}
