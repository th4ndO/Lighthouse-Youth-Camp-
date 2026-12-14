import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { PostForm } from "../post-form";
import { savePost } from "../actions";

export const metadata = { title: "New post" };

export default async function NewPost() {
  await requireRole(["admin", "editor"]);
  return (
    <div className="max-w-3xl">
      <Link href="/admin/news" className="font-semibold underline">← News</Link>
      <h1 className="mt-2 mb-6 text-5xl">New post</h1>
      <PostForm action={savePost.bind(null, null)} />
    </div>
  );
}
