import type { ReactNode } from "react";

export function Section({ id, eyebrow, color, title, intro, children }: {
  id: string;
  eyebrow: string;
  color: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="mx-auto flex w-full max-w-[1240px] scroll-mt-20 flex-col gap-5 px-4 pt-18 pb-6 sm:px-6">
      <div className="flex flex-col gap-2">
        <span className="font-mono text-xs" style={{ color }}>{eyebrow}</span>
        <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
        {intro && <p className="max-w-[760px] text-muted-foreground">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-3xl border bg-card p-5 sm:p-6 ${className}`}>{children}</div>;
}
