"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { createRecipe, deleteRecipe, parseIngredients, recipeAction, replaceRecipe } from "@/lib/platform";

// food-service checks who owns each recipe and validates lengths; these only pass the signed-in user's token on.
const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
};

export async function save(form: FormData) {
  const session = await getSession();
  const name = text(form, "name");
  const ingredients = parseIngredients(text(form, "ingredients"));
  if (!session || !name || ingredients.length === 0) return;
  const id = text(form, "id");
  await (id ? replaceRecipe(session.accessToken, id, name, ingredients) : createRecipe(session.accessToken, name, ingredients));
  revalidatePath("/food");
}

export async function remove(form: FormData) {
  const session = await getSession();
  const id = text(form, "id");
  if (!session || !id) return;
  await deleteRecipe(session.accessToken, id);
  revalidatePath("/food");
}

async function act(action: "shop" | "cooked", form: FormData) {
  const session = await getSession();
  const id = text(form, "id");
  if (!session || !id) return;
  await recipeAction(session.accessToken, id, action);
  revalidatePath("/food");
  revalidatePath("/shopping");
}

export async function shop(form: FormData) {
  await act("shop", form);
}

export async function cooked(form: FormData) {
  await act("cooked", form);
}
