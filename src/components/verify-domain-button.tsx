"use client";

import { useActionState } from "react";
import type { ActionState } from "@/server/shared/action-state";
import { FormFeedback } from "./form-feedback";
import { buttonClass } from "./ui";

export function VerifyDomainButton({ action }: { action: (state: ActionState) => Promise<ActionState> }) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className="flex flex-wrap items-center gap-4">
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Checking…" : "Check DNS"}
      </button>
      <FormFeedback state={state} />
    </form>
  );
}
