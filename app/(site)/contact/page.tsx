import Link from "next/link";
import { ArrowRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PageHeader, Placeholder } from "@/components/content/page-header";
import { isPlaceholder, site } from "@/lib/site";

export const metadata = { title: "Contact", description: `Get in touch with ${site.name}.` };

function Item({ Icon, label, value, href }: { Icon: typeof Phone; label: string; value: string; href?: string }) {
  const ph = isPlaceholder(value);
  return (
    <li className="flex items-start gap-4 border-b border-teal/10 py-5 last:border-0">
      <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-coral-deep/10">
        <Icon aria-hidden className="size-6 text-coral-deep" />
      </span>
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.15em]">{label}</p>
        <div className="mt-1">
          {ph ? <Placeholder>{value}</Placeholder> : href ? <a href={href} className="text-xl underline">{value}</a> : <p className="text-xl">{value}</p>}
        </div>
      </div>
    </li>
  );
}

const HELP = [
  { href: "/faq", label: "FAQs", text: "Quick answers to common questions." },
  { href: "/parents", label: "For parents", text: "Consent, supervision, medical care and costs." },
  { href: "/what-to-bring", label: "What to bring", text: "The packing list for camp." },
  { href: "/events", label: "Events", text: "Dates, venues and registration." },
];

export default function ContactPage() {
  const c = site.contact;
  return (
    <>
      <PageHeader title="Contact" intro="Questions about camp? We'd love to hear from you." />
      <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-20 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
        <section aria-labelledby="get-in-touch" data-reveal>
          <h2 id="get-in-touch" className="text-4xl">Get in touch</h2>
          <p className="mt-2 text-lg">Call, WhatsApp or email us, or visit the church.</p>
          <ul className="mt-4 rounded-card bg-white px-6 shadow-card">
            <Item Icon={Phone} label="Call or WhatsApp" value={c.phone} href={`tel:${c.phone.replace(/\s/g, "")}`} />
            <Item Icon={Mail} label="Email" value={c.email} href={`mailto:${c.email}`} />
            <Item Icon={MessageCircle} label="WhatsApp channel" value={c.whatsappChannel} href={c.whatsappChannel} />
            <Item Icon={MapPin} label={site.church} value={c.address} href={isPlaceholder(c.address) ? undefined : `https://maps.google.com/?q=${encodeURIComponent(c.address)}`} />
          </ul>
        </section>

        <aside aria-labelledby="quick-answers" data-reveal style={{ "--reveal-delay": "0.12s" } as React.CSSProperties}>
          <div className="rounded-card bg-teal p-8 text-cream">
            <h2 id="quick-answers" className="text-3xl text-cream">Looking for a quick answer?</h2>
            <p className="mt-2 text-cream/90">You might find it here first.</p>
            <ul className="mt-6 divide-y divide-cream/15">
              {HELP.map((h) => (
                <li key={h.href}>
                  <Link href={h.href} className="group flex items-center gap-3 py-4">
                    <span className="flex-1">
                      <span className="block text-lg font-semibold underline-offset-4 group-hover:underline">{h.label}</span>
                      <span className="block text-sm text-cream/85">{h.text}</span>
                    </span>
                    <ArrowRight aria-hidden className="size-5 text-mustard transition-transform group-hover:translate-x-1" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
