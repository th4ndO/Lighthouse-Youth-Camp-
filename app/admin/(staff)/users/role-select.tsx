"use client";
import { useActionState, useRef } from "react";
import { setRole, type FormState } from "../../actions";

export function RoleSelect({ userId, role }: { userId: string; role: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(setRole, {});
  const formRef = useRef<HTMLFormElement>(null);
  return (
    <form ref={formRef} action={action} className="flex items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <label className="sr-only" htmlFor={`role-${userId}`}>Role</label>
      <select
        id={`role-${userId}`}
        name="role"
        defaultValue={role}
        disabled={pending}
        onChange={() => formRef.current?.requestSubmit()}
        className="h-11 rounded-xl border-2 border-teal/25 bg-white px-3 font-semibold"
      >
        <option value="none">No access</option>
        <option value="checkin">Check-in volunteer</option>
        <option value="editor">Editor</option>
        <option value="admin">Admin</option>
      </select>
      <span aria-live="polite" className="w-14 text-sm">
        {pending ? "Saving…" : state.error ?? state.ok ?? ""}
      </span>
    </form>
  );
}
