import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionButton } from "@/components/admin/form";
import { PostForm, type PostRow } from "../post-form";
import { deletePost, savePost } from "../actions";

export const metadata = { title: "Edit post" };

export default async function EditPost({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  await requireRole(["admin", "editor"]);
  const { id } = await params;
  const { created } = await searchParams;
  const sb = await createClient();
  const { data } = await sb.from("posts").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const p = data as PostRow;
  const live = p.published_at && Date.parse(p.published_at) <= Date.now();
  return (
    <div className="max-w-3xl">
      <Link href="/admin/news" className="font-semibold underline">← News</Link>
      {created && <p role="status" className="mt-4 rounded-xl bg-sage px-4 py-3 font-semibold">✓ Post created.</p>}
      <div className="mt-2 mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-5xl">{p.title}</h1>
        <span className="flex flex-wrap gap-2">
          {live && <Link href={`/news/${p.slug}`} className="inline-flex min-h-11 items-center rounded-full border-2 border-teal px-4 font-semibold">View on site</Link>}
          <ActionButton action={deletePost.bind(null, p.id)} label="Delete" variant="ghost" confirm="Delete this post for good?" />
        </span>
      </div>
      <PostForm post={p} action={savePost.bind(null, p.id)} />
    </div>
  );
}
