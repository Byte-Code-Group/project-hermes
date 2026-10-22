"use client";

import { useActionState } from "react";
import type { ActionState } from "@/server/shared/action-state";
import { FormFeedback } from "./form-feedback";
import { buttonClass, inputClass, labelClass } from "./ui";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

const MERGE_TAGS = ["{{firstName}}", "{{lastName}}", "{{email}}", "{{unsubscribeUrl}}"];

export interface SenderOption {
  id: string;
  label: string;
}

export function CampaignForm({ action, senders }: { action: Action; senders: SenderOption[] }) {
  const [state, formAction, pending] = useActionState(action, null);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <label className={labelClass}>
        From
        <select name="senderId" className={inputClass}>
          {senders.map((sender) => (
            <option key={sender.id} value={sender.id}>
              {sender.label}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClass}>
        Name
        <input name="name" className={inputClass} />
      </label>
      <label className={labelClass}>
        Subject
        <input name="subject" className={inputClass} />
      </label>
      <label className={labelClass}>
        HTML body
        <textarea name="html" rows={10} className={`${inputClass} font-mono`} />
      </label>
      <label className={labelClass}>
        Plain text body
        <textarea name="text" rows={5} className={`${inputClass} font-mono`} />
      </label>
      <p className="text-xs text-zinc-500">
        Merge tags: {MERGE_TAGS.map((tag) => <code key={tag} className="mr-2">{tag}</code>)}
      </p>
      <FormFeedback state={state} />
      <div>
        <button type="submit" disabled={pending} className={buttonClass}>
          Save draft
        </button>
      </div>
    </form>
  );
}
