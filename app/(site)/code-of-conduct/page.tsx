import { PageHeader, Placeholder } from "@/components/content/page-header";

export const metadata = { title: "Code of conduct", description: "How we look after each other at camp." };

export default function CodeOfConductPage() {
  return (
    <>
      <PageHeader title="Code of conduct" intro="Camp is a safe place for everyone. These are the ground rules we all agree to." />
      <div className="prose-lyc mx-auto px-5 pb-16">
        <p><Placeholder>[CODE OF CONDUCT: the church&apos;s wording goes here]</Placeholder></p>
        <p>
          When you register, you (and your parent or guardian, if you&apos;re under 18) agree to this code of conduct.
        </p>
      </div>
    </>
  );
}
