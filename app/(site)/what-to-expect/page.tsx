import Link from "next/link";
import { BookOpen, Gamepad2, Music, UtensilsCrossed, Users, Wrench } from "lucide-react";
import { PageHeader, Placeholder } from "@/components/content/page-header";
import { Button } from "@/components/ui/button";

export const metadata = { title: "What to expect", description: "What a weekend at camp looks like." };

// Session types match the programme. Descriptions stay general until the church adds its own.
const PARTS = [
  { Icon: Music, title: "Worship", body: "Singing together, loud or quiet, however you like." },
  { Icon: BookOpen, title: "The Word", body: "Messages from the Bible that speak to real life." },
  { Icon: Wrench, title: "Workshops", body: "Smaller groups where you can ask questions and go deeper." },
  { Icon: Gamepad2, title: "Games", body: "Team games and challenges. Expect to get a bit muddy." },
  { Icon: UtensilsCrossed, title: "Meals", body: "Eating together. Let us know about allergies and diets when you register." },
  { Icon: Users, title: "Free time", body: "Time to hang out, rest and make new friends." },
];

export default function WhatToExpectPage() {
  return (
    <>
      <PageHeader title="What to expect" intro="First time at camp? Here's what a weekend looks like." />
      <div className="mx-auto max-w-4xl px-5 pb-16">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PARTS.map(({ Icon, title, body }) => (
            <li key={title} className="card">
              <h2 className="flex items-center gap-3 text-2xl">
                <Icon aria-hidden className="size-7 shrink-0 text-coral-deep" strokeWidth={1.8} />
                {title}
              </h2>
              <p className="mt-1">{body}</p>
            </li>
          ))}
        </ul>
        <div className="prose-lyc mx-auto mt-12">
          <h2>A typical day</h2>
          <p><Placeholder>[A TYPICAL DAY AT CAMP: wake-up time, sessions, lights out]</Placeholder></p>
          <h2>Where you&apos;ll sleep</h2>
          <p><Placeholder>[SLEEPING ARRANGEMENTS: dorms, tents, separated by gender, leaders nearby]</Placeholder></p>
        </div>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild size="lg"><Link href="/what-to-bring">What to bring</Link></Button>
          <Button asChild size="lg" variant="outline"><Link href="/faq">FAQs</Link></Button>
        </div>
      </div>
    </>
  );
}
