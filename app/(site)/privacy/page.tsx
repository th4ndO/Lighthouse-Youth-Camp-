import { PageHeader, Placeholder } from "@/components/content/page-header";
import { site } from "@/lib/site";

export const metadata = { title: "Privacy policy", description: "How we collect, use and protect personal information (POPIA)." };

/**
 * DRAFT. The structure follows POPIA, and the facts describe how this site
 * actually handles data. The church's information officer or a lawyer must
 * approve the wording before launch.
 */
export default function PrivacyPage() {
  return (
    <>
      <PageHeader title="Privacy policy" />
      <div className="prose-lyc mx-auto px-5 pb-16">
        <p className="rounded-xl bg-mustard/40 px-4 py-3 font-semibold">
          DRAFT: <Placeholder>[CHURCH TO APPROVE WORDING]</Placeholder> before this site goes live.
        </p>

        <h2>Who we are</h2>
        <p>
          {site.church} (&ldquo;the church&rdquo;) is the responsible party for personal information collected on this
          site. Information officer: <Placeholder>[NAME, EMAIL]</Placeholder>.
        </p>

        <h2>What we collect, and why</h2>
        <ul>
          <li><strong>Registration details</strong> (name, date of birth, contact details, church, T-shirt size): to run the event, contact you, and plan rooms, food and shirts.</li>
          <li><strong>Emergency contact</strong>: to reach someone if something goes wrong.</li>
          <li><strong>Health information</strong> (optional): allergies, diet, medical conditions and medication, so leaders can keep you safe.</li>
          <li><strong>Parent or guardian consent</strong> for under-18s: who consented, to what, and when.</li>
          <li><strong>Proof of payment</strong>: to confirm your booking.</li>
          <li><strong>Questions for speakers, prayer requests, testimonies and feedback</strong>: only what you choose to type. A name is optional (feedback has none). We don&apos;t ask for contact details.</li>
          <li><strong>Poll votes</strong>: anonymous. A cookie on your phone stops double votes; we store only a scrambled version of it.</li>
        </ul>
        <p>We only collect what we need. We don&apos;t sell or share your information for marketing.</p>

        <h2>Who can see it</h2>
        <ul>
          <li>Health information: only admin leaders. Every time it&apos;s opened, that is logged.</li>
          <li>Check-in volunteers see only your name and ticket.</li>
          <li>Volunteers who post news and photos can&apos;t see personal details.</li>
          <li>Prayer requests: only admin leaders (the prayer team). One goes on the public prayer wall only if you ticked that box and a leader approves it.</li>
          <li>Questions and testimonies show publicly only after a leader approves them.</li>
          <li>We never publish who is registered. We don&apos;t publish photos of under-18s without a parent&apos;s OK, and we&apos;ll take down any photo of you if you ask.</li>
        </ul>

        <h2>How long we keep it</h2>
        <ul>
          <li>Health information is deleted automatically 30 days after the event ends.</li>
          <li>Prayer requests are deleted automatically 90 days after they&apos;re sent.</li>
          <li>Registrations are anonymised after <Placeholder>[2 YEARS]</Placeholder>.</li>
        </ul>

        <h2>Where it&apos;s stored</h2>
        <p>
          On secure cloud services: Supabase (database and files) and Vercel (website hosting).{" "}
          <Placeholder>[CONFIRM DATA REGION AND CROSS-BORDER TRANSFER WORDING]</Placeholder>
        </p>

        <h2>Analytics</h2>
        <p>We use Vercel Analytics to count page visits. It doesn&apos;t use cookies or track you across sites.</p>

        <h2>Your rights</h2>
        <p>
          You can ask to see, correct or delete your information at any time. Email{" "}
          <Placeholder>[INFORMATION OFFICER EMAIL]</Placeholder>. You may also complain to the Information Regulator
          (South Africa).
        </p>
      </div>
    </>
  );
}
