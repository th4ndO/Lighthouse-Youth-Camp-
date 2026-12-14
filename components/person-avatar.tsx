import Image from "next/image";
import { cn } from "@/lib/utils";

/** A person's photo, or a sage initial circle until a real photo is supplied (no stock photos). */
export function PersonAvatar({ name, photo, size = 96, className }: { name: string; photo: string | null; size?: number; className?: string }) {
  if (photo) {
    return <Image src={photo} alt="" width={size} height={size} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />;
  }
  return (
    <span aria-hidden className={cn("flex shrink-0 items-center justify-center rounded-full bg-sage font-heading text-teal", className)} style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {name.replace("SAMPLE: ", "").charAt(0)}
    </span>
  );
}
