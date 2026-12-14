"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { confirmConsent, type ConsentState } from "./actions";

export function ConsentForm({ token, eventName, childName, media, confirmed }: { token: string; eventName: string; childName: string; media: boolean; confirmed: boolean }) {
  const [state, action, pending] = useActionState<ConsentState, FormData>(confirmConsent.bind(null, token), {});
  const box = "flex min-h-12 items-start gap-3 rounded-xl border-2 border-teal/15 bg-white px-4 py-3";
  return (
    <form action={action} className="mt-6 space-y-3">
      <label className={box}><input type="checkbox" name="consent_attend" defaultChecked={confirmed} className="mt-1 size-5 accent-[#264653]" /><span>I give permission for {childName} to attend {eventName}.</span></label>
      <label className={box}><input type="checkbox" name="consent_medical" defaultChecked={confirmed} className="mt-1 size-5 accent-[#264653]" /><span>If leaders can&apos;t reach me in an emergency, they may get medical treatment for {childName}.</span></label>
      <label className={box}><input type="checkbox" name="consent_conduct" defaultChecked={confirmed} className="mt-1 size-5 accent-[#264653]" /><span>{childName} will keep the <a href="/code-of-conduct" target="_blank" className="font-semibold underline">code of conduct</a>, and I understand what happens if they don&apos;t.</span></label>
      <fieldset className="rounded-xl border-2 border-teal/15 bg-white px-4 py-3">
        <legend className="px-1 font-semibold">Photos and video</legend>
        <p>May {childName} appear in photos or videos the church publishes (website, social media)?</p>
        <div className="mt-2 flex gap-6">
          <label className="flex min-h-11 items-center gap-2"><input type="radio" name="consent_media" value="yes" defaultChecked={confirmed && media} className="size-5 accent-[#264653]" /> Yes</label>
          <label className="flex min-h-11 items-center gap-2"><input type="radio" name="consent_media" value="no" defaultChecked={confirmed && !media} className="size-5 accent-[#264653]" /> No</label>
        </div>
      </fieldset>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? "Saving…" : confirmed ? "Save changes" : "Confirm consent"}</Button>
      {state.error && <p role="alert" className="font-semibold">⚠ {state.error}</p>}
      {state.ok && <p role="status" className="rounded-xl bg-sage-light px-4 py-3 font-semibold">✓ {state.ok}</p>}
    </form>
  );
}
