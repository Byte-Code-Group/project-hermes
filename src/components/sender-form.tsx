"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { ActionState } from "@/server/shared/action-state";
import { FormFeedback } from "./form-feedback";
import { buttonClass, inputClass, labelClass } from "./ui";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

export function SenderForm({ action, verifiedDomains }: { action: Action; verifiedDomains: string[] }) {
  const [state, formAction, pending] = useActionState(action, null);
  const disabled = verifiedDomains.length === 0;

  return (
    <form action={formAction} className="flex flex-col gap-3">
      {disabled ? (
        <p className="text-sm text-zinc-600">
          You need to <Link href="/domains" className="underline">verify a domain</Link> before adding
          senders.
        </p>
      ) : (
        <p className="text-sm text-zinc-600">Verified domains: {verifiedDomains.join(", ")}</p>
      )}
      <div className="grid gap-3 sm:grid-cols-[2fr_2fr_auto] sm:items-end">
        <label className={labelClass}>
          Email
          <input name="email" type="email" required placeholder="news@yourcompany.com" className={inputClass} />
        </label>
        <label className={labelClass}>
          Display name
          <input name="name" required placeholder="Your Company" className={inputClass} />
        </label>
        <button type="submit" disabled={disabled || pending} className={buttonClass}>
          Add sender
        </button>
      </div>
      <FormFeedback state={state} />
    </form>
  );
}
