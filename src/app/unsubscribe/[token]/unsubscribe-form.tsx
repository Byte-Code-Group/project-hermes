"use client";

import { useActionState } from "react";
import { FormFeedback } from "@/components/form-feedback";
import { buttonClass } from "@/components/ui";
import type { ActionState } from "@/server/shared/action-state";

export function UnsubscribeForm({ action }: { action: (state: ActionState) => Promise<ActionState> }) {
  const [state, formAction, pending] = useActionState(action, null);

  if (state?.ok) return <FormFeedback state={state} />;
  return (
    <form action={formAction} className="flex flex-col items-center gap-4">
      <button type="submit" disabled={pending} className={buttonClass}>
        Unsubscribe
      </button>
      <FormFeedback state={state} />
    </form>
  );
}
