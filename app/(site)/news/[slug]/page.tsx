import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Markdown } from "@/components/content/markdown";
import { getPost, getPosts } from "@/lib/data/public";
import { POST_CATEGORY_LABELS } from "@/lib/data/types";
import { formatShortDate } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getPosts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPost((await params).slug);
  if (!p) return {};
  return {
    title: p.title,
    description: p.excerpt ?? undefined,
    openGraph: { type: "article", title: p.title, description: p.excerpt ?? undefined, ...(p.cover_image ? { images: [p.cover_image] } : {}) },
  };
}

export default async function PostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  return (
    <article className="mx-auto max-w-3xl px-5 py-10">
      <Link href="/news" className="inline-flex min-h-11 items-center gap-1 font-semibold underline">
        <ArrowLeft aria-hidden className="size-4" /> All news
      </Link>
      <p className="mt-6 text-sm font-semibold">
        {POST_CATEGORY_LABELS[post.category]} · <time dateTime={post.published_at}>{formatShortDate(post.published_at)}</time>
      </p>
      <h1 className="mt-2 text-5xl">{post.title}</h1>
      <span className="mustard-rule mt-5" aria-hidden />
      {post.cover_image && (
        <Image src={post.cover_image} alt="" width={1200} height={675} sizes="(min-width: 768px) 768px, 100vw" className="mt-6 aspect-video w-full rounded-card object-cover" priority />
      )}
      <div className="mt-6">
        <Markdown>{post.body_md}</Markdown>
      </div>
    </article>
  );
}
