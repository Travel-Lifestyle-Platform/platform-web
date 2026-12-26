"use client";

import { type ReactNode, useActionState } from "react";
import type { FormState } from "./actions";

/**
 * A form whose server action can refuse with a reason ("Currency CHF has no exchange rate."): the reason is shown
 * under the form, and after a success the fields start empty again.
 */
export function ActionForm({
  action,
  label,
  className,
  children,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const [state, run] = useActionState(action, { error: null, done: 0 });
  return (
    <form key={state.done} action={run} aria-label={label} className={className}>
      {children}
      {state.note && <p role="status" className="basis-full text-sm text-muted-foreground">{state.note}</p>}
      {state.error && (
        <p role="alert" className="basis-full text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
