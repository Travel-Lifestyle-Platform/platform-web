"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { dismissCard } from "@/lib/platform";

export async function dismiss(form: FormData) {
  const session = await getSession();
  const id = form.get("id");
  if (!session || typeof id !== "string") return;
  await dismissCard(session.accessToken, id);
  revalidatePath("/");
}
