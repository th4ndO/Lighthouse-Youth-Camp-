import Link from "next/link";
import { Megaphone } from "lucide-react";
import { getActiveAnnouncement } from "@/lib/data/public";
import { cn } from "@/lib/utils";

/** Site-wide notice. Urgent = mustard with teal text (6:1), info = teal with cream (8.9:1). */
export async function AnnouncementBar() {
  const a = await getActiveAnnouncement();
  if (!a) return null;
  const body = (
    <>
      <Megaphone aria-hidden className="size-4 shrink-0" />
      <span>{a.message}</span>
    </>
  );
  return (
    <div
      role={a.level === "urgent" ? "alert" : "status"}
      className={cn("text-sm font-semibold", a.level === "urgent" ? "bg-mustard text-teal" : "bg-teal text-cream")}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-4 py-2.5 text-center">
        {a.link ? (
          <Link href={a.link} className="flex items-center gap-2 underline">
            {body}
          </Link>
        ) : (
          body
        )}
      </div>
    </div>
  );
}
