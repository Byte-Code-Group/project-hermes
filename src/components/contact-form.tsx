"use client";

import { useActionState } from "react";
import type { ActionState } from "@/server/shared/action-state";
import { FormFeedback } from "./form-feedback";
import { buttonClass, inputClass, labelClass } from "./ui";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

export function ContactForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
      <label className={labelClass}>
        Email
        <input name="email" type="email" required className={inputClass} />
      </label>
      <label className={labelClass}>
        First name
        <input name="firstName" className={inputClass} />
      </label>
      <label className={labelClass}>
        Last name
        <input name="lastName" className={inputClass} />
      </label>
      <button type="submit" disabled={pending} className={buttonClass}>
        Add contact
      </button>
      <div className="sm:col-span-4">
        <FormFeedback state={state} />
      </div>
    </form>
  );
}
