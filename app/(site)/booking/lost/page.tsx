import type { Metadata } from "next";
import Link from "next/link";
import { LostForm } from "./lost-form";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Find my booking", robots: { index: false } };

export default function LostPage() {
  return (
    <div className="mx-auto max-w-xl px-5 py-10">
      <h1 className="text-5xl">Find my booking</h1>
      <p className="mt-3 text-lg">Lost the email with your booking link? Enter your details and we&apos;ll send a new one.</p>
      <div className="mt-6"><LostForm /></div>
      <p className="mt-6">Don&apos;t know your reference? <Link href="/contact" className="font-semibold underline">Contact us</Link>{site.contact.email.startsWith("[") ? "" : ` at ${site.contact.email}`}.</p>
    </div>
  );
}
