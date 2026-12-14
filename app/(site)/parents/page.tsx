import Link from "next/link";
import { HeartPulse, Phone, ShieldCheck, Users, Wallet } from "lucide-react";
import { PageHeader, Placeholder } from "@/components/content/page-header";
import { Button } from "@/components/ui/button";
import { site } from "@/lib/site";

export const metadata = { title: "For parents", description: "Safety, supervision, medical care, costs and contact details for parents and guardians." };

export default function ParentsPage() {
  return (
    <>
      <PageHeader title="For parents" intro="Thank you for trusting us with your child. Here's how we look after them." />
      <div className="mx-auto max-w-3xl space-y-6 px-5 pb-16">
        <section className="card">
          <h2 className="flex items-center gap-3 text-3xl"><ShieldCheck aria-hidden className="size-7 text-coral-deep" /> Your consent</h2>
          <p className="mt-3">
            If your child is under 18 on the first day of the event, we email you to confirm consent before their place is
            final. You&apos;ll confirm that they can attend, that leaders may get emergency medical treatment for them,
            whether they may appear in photos or videos, and that they&apos;ll keep the{" "}
            <Link href="/code-of-conduct" className="font-semibold underline">code of conduct</Link>.
          </p>
          <p className="mt-3">If you say no to photos, we won&apos;t publish any photos of your child.</p>
        </section>

        <section className="card">
          <h2 className="flex items-center gap-3 text-3xl"><Users aria-hidden className="size-7 text-coral-deep" /> Supervision</h2>
          <p className="mt-3"><Placeholder>[SUPERVISION: number of leaders, how sleeping areas are supervised, leader screening]</Placeholder></p>
        </section>

        <section className="card">
          <h2 className="flex items-center gap-3 text-3xl"><HeartPulse aria-hidden className="size-7 text-coral-deep" /> Medical care</h2>
          <p className="mt-3">
            Tell us about allergies, diets, conditions and medication when you register. Only the admin leaders running
            camp can see this, every time they open it is logged, and it&apos;s deleted 30 days after the event.
          </p>
          <p className="mt-3"><Placeholder>[FIRST AID: who is on site, nearest hospital, how medication is handled]</Placeholder></p>
        </section>

        <section className="card">
          <h2 className="flex items-center gap-3 text-3xl"><Wallet aria-hidden className="size-7 text-coral-deep" /> Costs</h2>
          <p className="mt-3">
            Each event page shows the cost, any deposit and what&apos;s included. Pay by EFT using the booking reference.{" "}
            <Placeholder>[BURSARIES: is help available if cost is a problem?]</Placeholder>
          </p>
          <Button asChild variant="outline" className="mt-4"><Link href="/events">See events and costs</Link></Button>
        </section>

        <section className="card">
          <h2 className="flex items-center gap-3 text-3xl"><Phone aria-hidden className="size-7 text-coral-deep" /> Reaching us</h2>
          <p className="mt-3">
            Before camp: {site.contact.phone} or {site.contact.email}. During camp:{" "}
            <Placeholder>[EMERGENCY NUMBER DURING CAMP]</Placeholder>
          </p>
        </section>
      </div>
    </>
  );
}
