"use client";
import { useActionState } from "react";
import { signIn, type FormState } from "../actions";
import { Button } from "@/components/ui/button";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signIn, {});
  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <div>
        <label htmlFor="email" className="block font-semibold">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required
          className="mt-1.5 h-12 w-full rounded-xl border-2 border-teal/25 bg-white px-4 text-lg focus:border-teal" />
      </div>
      <div>
        <label htmlFor="password" className="block font-semibold">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required
          className="mt-1.5 h-12 w-full rounded-xl border-2 border-teal/25 bg-white px-4 text-lg focus:border-teal" />
      </div>
      {state.error && (
        <p role="alert" className="rounded-xl bg-coral/15 px-4 py-3 font-semibold text-teal">{state.error}</p>
      )}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
