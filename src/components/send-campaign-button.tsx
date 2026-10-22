"use client";

import { useActionState } from "react";
import type { ActionState } from "@/server/shared/action-state";
import { FormFeedback } from "./form-feedback";
import { buttonClass } from "./ui";

type Action = (state: ActionState) => Promise<ActionState>;

export function SendCampaignButton({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className="flex items-center gap-4">
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Sending…" : "Send to all subscribers"}
      </button>
      <FormFeedback state={state} />
    </form>
  );
}
