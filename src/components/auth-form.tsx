"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { ActionState } from "@/server/shared/action-state";
import { FormFeedback } from "./form-feedback";
import { buttonClass, inputClass, labelClass } from "./ui";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

export function AuthForm({ mode, action }: { mode: "login" | "signup"; action: Action }) {
  const [state, formAction, pending] = useActionState(action, null);
  const isSignup = mode === "signup";

  return (
    <form action={formAction} className="flex w-full flex-col gap-4">
      {isSignup && (
        <label className={labelClass}>
          Name
          <input name="name" required autoComplete="name" className={inputClass} />
        </label>
      )}
      <label className={labelClass}>
        Email
        <input name="email" type="email" required autoComplete="email" className={inputClass} />
      </label>
      <label className={labelClass}>
        Password
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={isSignup ? "new-password" : "current-password"}
          className={inputClass}
        />
      </label>
      <FormFeedback state={state} />
      <button type="submit" disabled={pending} className={buttonClass}>
        {isSignup ? "Create account" : "Log in"}
      </button>
      <p className="text-center text-sm text-zinc-600">
        {isSignup ? (
          <>
            Already have an account? <Link href="/login" className="underline">Log in</Link>
          </>
        ) : (
          <>
            New here? <Link href="/signup" className="underline">Create an account</Link>
          </>
        )}
      </p>
    </form>
  );
}
