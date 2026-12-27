import { Suspense } from "react";
import { FlowDiagram } from "@/components/landing/flow-diagram";
import { Hub } from "@/components/landing/hub";
import { Nudges } from "@/components/landing/nudges";
import { Section } from "@/components/landing/section";
import { SiteNav } from "@/components/landing/site-nav";
import { Status } from "@/components/landing/status";
import { SystemDesign } from "@/components/landing/system-design";
import { ARCHITECTURE, C } from "@/lib/landing/data";
import { Account } from "./account";
import { FinanceHub, HubLabel } from "./finance/hub-tile";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex flex-1 flex-col bg-[radial-gradient(900px_500px_at_50%_-5%,color-mix(in_oklab,var(--brand)_30%,transparent),transparent_65%)]">
      <SiteNav
        account={
          <Suspense fallback={null}>
            <Account />
          </Suspense>
        }
      />

      <main className="flex flex-col">
        <Suspense fallback={null}>
          <Blocked searchParams={searchParams} />
        </Suspense>
        <section className="mx-auto flex max-w-[900px] flex-col items-center gap-4.5 px-4 pt-16 pb-9 text-center sm:px-6">
          <span className="flex items-center gap-2 rounded-full border border-brand-3/30 bg-brand-3/10 px-3 py-1.5 font-mono text-xs text-brand-3">
            <span className="blink size-1.5 rounded-full bg-brand-3" aria-hidden />
            built in public · first release in progress
          </span>
          <h1 className="font-heading text-[clamp(42px,6.5vw,76px)] leading-none font-bold tracking-tighter">
            Everyday life,{" "}
            <span className="bg-linear-to-r from-brand via-brand-2 to-brand-3 bg-clip-text text-transparent">in one place.</span>
          </h1>
          <p className="max-w-[640px] text-lg text-muted-foreground">
            Food, shopping, money and trips for the people you share life with — self-hosted on a few small VMs, built and run like a production system. Invite only.
          </p>
        </section>

        <Hub
          money={
            <Suspense fallback={null}>
              <FinanceHub />
            </Suspense>
          }
          label={
            <Suspense fallback={null}>
              <HubLabel />
            </Suspense>
          }
        />

        <Section id="architecture" eyebrow="02 / architecture" color={C.violet} title="Where everything runs"
          intro="Three VMs, each with one job: keep visitors safe, run the product, and protect the data. Inside the product VM an orchestrator keeps every service running — it restarts what fails, adds copies under load and ships updates without downtime. Every service carries its own nudges, so there is no separate AI box.">
          <FlowDiagram
            tiers={ARCHITECTURE}
            legend={{
              always: "solid = this release · dashed = later · amber = idea · stacked = two copies",
              wide: "✦ = nudges built in · ▢ container · ⬡ run by the orchestrator",
            }}
          />
        </Section>

        <SystemDesign />
        <Nudges />
        <Status />
      </main>

      <footer className="mt-16 border-t">
        <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-3 px-4 py-7 text-[13px] text-muted-foreground sm:px-6">
          <span>Lifestyle Platform — a personal project</span>
          <a href="https://github.com/Travel-Lifestyle-Platform/platform-web" className="hover:text-foreground">Source code</a>
        </div>
      </footer>
    </div>
  );
}

/** After a blocked or deleted person was signed out (TC-L11); says why, without telling anyone else anything. */
async function Blocked({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  if (!("blocked" in (await searchParams))) return null;
  return (
    <p role="alert" className="mx-auto mt-6 max-w-[640px] rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-center text-sm text-amber-700 dark:text-amber-300">
      You have been signed out: your access has ended. Ask the owner if you think this is a mistake.
    </p>
  );
}
