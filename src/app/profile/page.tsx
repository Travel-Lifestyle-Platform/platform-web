import type { Metadata } from "next";
import { ProductPage, SignInFirst, Unreachable } from "@/components/product-page";
import { SubmitButton } from "@/components/ui/submit-button";
import { getSession } from "@/lib/auth";
import { getMe, getProfile, TOPICS } from "@/lib/platform";
import { ActionForm } from "../finance/action-form";
import { field, primary } from "../finance/parts";
import { save } from "./actions";
import { PushToggle } from "./push-toggle";

export const metadata: Metadata = { title: "Profile · Lifestyle Platform" };

const label = "flex flex-col gap-1 text-sm";
const TOPIC_NAMES: Record<string, string> = { FOOD: "Food", SHOPPING: "Shopping", FINANCE: "Finance", TRAVEL: "Travel" };

export default function ProfilePage() {
  return (
    <ProductPage>
      <Profile />
    </ProductPage>
  );
}

async function Profile() {
  const session = await getSession();
  if (!session) return <SignInFirst what="your profile" />;
  const [page, me] = await Promise.all([getProfile(session.accessToken), getMe(session.accessToken)]);
  if (!page) return <Unreachable what="Your profile" />;
  const p = page.profile;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-heading text-3xl font-semibold">{me?.displayName ?? "Profile"}</h1>
        <p className="mt-2 text-muted-foreground">How and when the platform tells you things.</p>
      </div>

      <section aria-label="This device" className="flex flex-col gap-3">
        <h2 className="font-heading text-xl font-semibold">Notifications on this device</h2>
        <p className="text-sm text-muted-foreground">
          {page.devices === 0 ? "No device gets notifications yet." : `${page.devices} device${page.devices === 1 ? "" : "s"} get notifications.`} Everything also
          appears as a card in the Hub.
        </p>
        <PushToggle vapidPublicKey={page.vapidPublicKey} />
      </section>

      <section aria-label="When" className="flex flex-col gap-3">
        <h2 className="font-heading text-xl font-semibold">When and what</h2>
        <ActionForm action={save} label="Notification settings" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className={label}>
              Quiet from
              <input name="quietFrom" type="time" required defaultValue={p.quietFrom} className={field} />
            </label>
            <label className={label}>
              Quiet until
              <input name="quietTo" type="time" required defaultValue={p.quietTo} className={field} />
            </label>
            <label className={label}>
              Morning message at
              <input name="morning" type="time" required defaultValue={p.morning} className={field} />
            </label>
          </div>
          <p className="text-xs text-muted-foreground">
            Nothing arrives in quiet hours; what came in at night comes together with the morning message.
          </p>
          <fieldset className="flex flex-wrap gap-4">
            <legend className="mb-1 text-sm">Topics</legend>
            {TOPICS.map((t) => (
              <label key={t} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name={`topic-${t}`} defaultChecked={p.topics.includes(t)} /> {TOPIC_NAMES[t]}
              </label>
            ))}
          </fieldset>
          <label className={`${label} max-w-xs`}>
            Home city (for the weather)
            <input name="homeCity" maxLength={100} defaultValue={p.homeCity ?? ""} placeholder="e.g. Sofia" className={field} />
          </label>
          <input type="hidden" name="zone" value={p.zone} />
          <SubmitButton className={`${primary} w-fit`}>Save</SubmitButton>
        </ActionForm>
      </section>
    </div>
  );
}
