import type { Metadata } from "next";
import { ProductPage, SignInFirst, Unreachable } from "@/components/product-page";
import { SubmitButton } from "@/components/ui/submit-button";
import { getSession } from "@/lib/auth";
import { getHousehold, getMe, getProfile, TOPICS } from "@/lib/platform";
import { ActionForm } from "../finance/action-form";
import { field, outline, primary } from "../finance/parts";
import { answerHousehold, inviteHousehold, leave, save } from "./actions";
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
  const [page, me, household] = await Promise.all([getProfile(session.accessToken), getMe(session.accessToken), getHousehold(session.accessToken)]);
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

      {household && (
        <section aria-label="Household" className="flex flex-col gap-3">
          <h2 className="font-heading text-xl font-semibold">Household</h2>
          <p className="text-sm text-muted-foreground">
            People in your household share one shopping list, the fridge and recipes. Finance stays yours alone.
          </p>
          {household.invitations.map((i) => (
            <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-food/40 bg-food/10 px-3 py-2 text-sm">
              <span>
                <b>{i.from.join(", ") || "Someone"}</b> invited you to their household. Your list, fridge and recipes come along.
              </span>
              <span className="flex gap-2">
                {["accept", "decline"].map((a) => (
                  <form key={a} action={answerHousehold}>
                    <input type="hidden" name="id" value={i.id} />
                    <input type="hidden" name="answer" value={a} />
                    <SubmitButton className={a === "accept" ? primary : outline}>{a === "accept" ? "Join" : "No, thanks"}</SubmitButton>
                  </form>
                ))}
              </span>
            </div>
          ))}
          <ul aria-label="Members" className="flex flex-col gap-1 text-sm">
            {household.members.map((m) => (
              <li key={m.identityId}>
                {m.name ?? "Someone"}
                {m.you && <span className="text-muted-foreground"> (you)</span>}
              </li>
            ))}
            {household.invited.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-2 text-muted-foreground">
                {i.email} · invited
                <form action={answerHousehold}>
                  <input type="hidden" name="id" value={i.id} />
                  <input type="hidden" name="answer" value="cancel" />
                  <SubmitButton className={outline}>Cancel</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
          <ActionForm action={inviteHousehold} label="Invite to household" className="flex flex-wrap gap-2">
            <label className="sr-only" htmlFor="household-email">Email of the person to share with</label>
            <input id="household-email" name="email" type="email" required placeholder="share with (email)" className={`${field} min-w-0 flex-1 sm:max-w-xs`} />
            <SubmitButton className={outline}>Invite</SubmitButton>
          </ActionForm>
          {/* Kept after leaving, so its "You left" note stays on screen. */}
          <ActionForm action={leave} label="Leave household">
            {household.members.length > 1 && <SubmitButton className={`${outline} w-fit`}>Leave household</SubmitButton>}
          </ActionForm>
        </section>
      )}
    </div>
  );
}
