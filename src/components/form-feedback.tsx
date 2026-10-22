import type { ActionState } from "@/server/shared/action-state";

export function FormFeedback({ state }: { state: ActionState }) {
  if (!state) return null;
  if (state.ok) {
    return state.message ? (
      <p role="status" className="text-sm text-emerald-700">
        {state.message}
      </p>
    ) : null;
  }
  return (
    <p role="alert" className="text-sm text-red-700">
      {state.error}
    </p>
  );
}
