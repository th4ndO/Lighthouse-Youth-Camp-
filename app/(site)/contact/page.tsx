import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PageHeader, Placeholder } from "@/components/content/page-header";
import { isPlaceholder, site } from "@/lib/site";

export const metadata = { title: "Contact", description: `Get in touch with ${site.name}.` };

function Item({ Icon, label, value, href }: { Icon: typeof Phone; label: string; value: string; href?: string }) {
  const ph = isPlaceholder(value);
  return (
    <li className="card flex items-start gap-4">
      <Icon aria-hidden className="mt-0.5 size-6 shrink-0 text-coral-deep" />
      <div>
        <p className="font-semibold">{label}</p>
        {ph ? <Placeholder>{value}</Placeholder> : href ? <a href={href} className="text-lg underline">{value}</a> : <p className="text-lg">{value}</p>}
      </div>
    </li>
  );
}

export default function ContactPage() {
  const c = site.contact;
  return (
    <>
      <PageHeader title="Contact" intro="Questions about camp? We'd love to hear from you." />
      <div className="mx-auto max-w-2xl px-5 pb-16">
        <ul className="grid gap-3">
          <Item Icon={Phone} label="Call or WhatsApp" value={c.phone} href={`tel:${c.phone.replace(/\s/g, "")}`} />
          <Item Icon={Mail} label="Email" value={c.email} href={`mailto:${c.email}`} />
          <Item Icon={MessageCircle} label="WhatsApp channel" value={c.whatsappChannel} href={c.whatsappChannel} />
          <Item Icon={MapPin} label={site.church} value={c.address} href={isPlaceholder(c.address) ? undefined : `https://maps.google.com/?q=${encodeURIComponent(c.address)}`} />
        </ul>
        {/* The contact form arrives with email sending (Phase 3), with spam protection. */}
      </div>
    </>
  );
}
