import Image from "next/image";
import type { Speaker } from "@/lib/data/types";
import { cn } from "@/lib/utils";

/** Speaker photo, or a sage initial circle until a real photo is supplied (no stock photos). */
export function SpeakerAvatar({ speaker, size = 96, className }: { speaker: Speaker; size?: number; className?: string }) {
  if (speaker.photo) {
    return <Image src={speaker.photo} alt="" width={size} height={size} className={cn("rounded-full object-cover", className)} style={{ width: size, height: size }} />;
  }
  return (
    <span aria-hidden className={cn("flex shrink-0 items-center justify-center rounded-full bg-sage font-heading text-teal", className)} style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {speaker.name.replace("SAMPLE: ", "").charAt(0)}
    </span>
  );
}
