import { PageHeader } from "@/components/content/page-header";
import { Checklist } from "@/components/content/checklist";
import { getEventGroups } from "@/lib/data/public";

export const metadata = { title: "What to bring", description: "Packing checklist for camp. Tick it off as you pack." };

export default async function WhatToBringPage() {
  const { upcoming } = await getEventGroups();
  const withList = upcoming.filter((e) => e.what_to_bring.length > 0);
  return (
    <>
      <PageHeader title="What to bring" intro="Tick things off as you pack. Your ticks are saved on this phone." />
      <div className="mx-auto max-w-2xl space-y-12 px-5 pb-16">
        {withList.length ? (
          withList.map((e) => (
            <section key={e.id} aria-labelledby={`l-${e.id}`}>
              <h2 id={`l-${e.id}`} className="mb-4 text-3xl">{e.name}</h2>
              <Checklist id={e.slug} items={e.what_to_bring} />
            </section>
          ))
        ) : (
          <p className="text-center text-lg">The packing list for the next camp will be here soon.</p>
        )}
        <p className="text-sm">Please leave valuables at home. Label your things with your name.</p>
      </div>
    </>
  );
}
