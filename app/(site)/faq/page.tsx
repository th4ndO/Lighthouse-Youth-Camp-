import Link from "next/link";
import { PageHeader, Placeholder } from "@/components/content/page-header";
import { getEventGroups } from "@/lib/data/public";

export const metadata = { title: "FAQs", description: "Answers to common questions about camp." };

// Answers describe how this site works. Anything only the church can answer is a placeholder.
const GENERAL: { q: string; a: React.ReactNode }[] = [
  { q: "Who can come?", a: <>Young people aged <Placeholder>[CONFIRM AGE RANGE]</Placeholder>. Each event shows its own age range.</> },
  { q: "Do I have to go to Lighthouse Christian Centre?", a: <Placeholder>[ANSWER: are visitors from other churches welcome?]</Placeholder> },
  { q: "How do I register?", a: <>Open the event and tap <strong>Register</strong>. It takes a few minutes on your phone. You&apos;ll get a booking reference and a QR code by email.</> },
  { q: "How do I pay?", a: <>By EFT, using your booking reference as the payment reference. Then upload your proof of payment on your booking page. Some events also let you pay at the gate.</> },
  { q: "I'm under 18. What does my parent need to do?", a: <>When you register, add your parent or guardian&apos;s details. They&apos;ll get an email asking them to confirm their consent. See <Link href="/parents" className="font-semibold underline">For parents</Link>.</> },
  { q: "Who sees my medical info?", a: <>Only the admin leaders running camp, so they can keep you safe. It&apos;s deleted 30 days after the event. See our <Link href="/privacy" className="font-semibold underline">privacy policy</Link>.</> },
  { q: "What if the event is full?", a: <>Join the waitlist. If a spot opens up, we&apos;ll email you and hold it for 24 hours.</> },
  { q: "Where do I find the programme at camp?", a: <>Tap <strong>Programme</strong> at the bottom of the screen. Open it once before camp and it will work without signal.</> },
];

export default async function FaqPage() {
  const { next } = await getEventGroups();
  return (
    <>
      <PageHeader title="FAQs" intro={<>Can&apos;t find your answer? <Link href="/contact" className="font-semibold underline">Contact us</Link>.</>} />
      <div className="mx-auto max-w-3xl space-y-12 px-5 pb-16">
        <section aria-labelledby="general">
          <h2 id="general" className="text-3xl">General</h2>
          <div className="mt-4 space-y-2">
            {GENERAL.map((f) => (
              <details key={f.q} className="card group">
                <summary className="cursor-pointer list-none font-semibold">
                  <span className="flex items-center justify-between gap-3">
                    {f.q}
                    <span aria-hidden className="text-2xl leading-none transition-transform group-open:rotate-45">+</span>
                  </span>
                </summary>
                <div className="mt-3">{f.a}</div>
              </details>
            ))}
          </div>
        </section>
        {next && next.faqs.length > 0 && (
          <section aria-labelledby="event">
            <h2 id="event" className="text-3xl">{next.name}</h2>
            <div className="mt-4 space-y-2">
              {next.faqs.map((f) => (
                <details key={f.q} className="card group">
                  <summary className="cursor-pointer list-none font-semibold">
                    <span className="flex items-center justify-between gap-3">
                      {f.q}
                      <span aria-hidden className="text-2xl leading-none transition-transform group-open:rotate-45">+</span>
                    </span>
                  </summary>
                  <p className="mt-3">{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
