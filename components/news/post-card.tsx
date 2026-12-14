import Link from "next/link";
import Image from "next/image";
import { Pin } from "lucide-react";
import { POST_CATEGORY_LABELS, type Post } from "@/lib/data/types";
import { formatShortDate } from "@/lib/utils";

export function PostCard({ post, headingLevel = "h3" }: { post: Post; headingLevel?: "h2" | "h3" }) {
  const H = headingLevel;
  return (
    <article className="card relative flex flex-col gap-2 overflow-hidden transition-shadow hover:shadow-glow">
      {post.cover_image && (
        <Image src={post.cover_image} alt="" width={640} height={360} sizes="(min-width: 768px) 33vw, 100vw" className="-mx-5 -mt-5 mb-2 aspect-video w-[calc(100%+2.5rem)] max-w-none object-cover" />
      )}
      <p className="flex items-center gap-2 text-sm font-semibold">
        {post.pinned && (
          <span className="inline-flex items-center gap-1 rounded-full bg-mustard px-2 py-0.5">
            <Pin aria-hidden className="size-3.5" /> Pinned
          </span>
        )}
        <span>{POST_CATEGORY_LABELS[post.category]}</span>
        <span aria-hidden>·</span>
        <time dateTime={post.published_at}>{formatShortDate(post.published_at)}</time>
      </p>
      <H className="text-2xl">
        <Link href={`/news/${post.slug}`} className="after:absolute after:inset-0">
          {post.title}
        </Link>
      </H>
      {post.excerpt && <p>{post.excerpt}</p>}
    </article>
  );
}
