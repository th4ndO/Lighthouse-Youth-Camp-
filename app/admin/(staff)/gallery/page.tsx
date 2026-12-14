import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { saveAlbum } from "./actions";
import { AlbumForm } from "./album-form";

export const metadata = { title: "Gallery" };

export default async function GalleryAdmin({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await requireRole(["admin", "editor"]);
  const sp = await searchParams;
  const sb = await createClient();
  const [{ data: albums }, { data: events }] = await Promise.all([
    sb.from("albums").select("id, title, slug, published, created_at, photos(count)").order("created_at", { ascending: false }),
    sb.from("events").select("id, name").order("starts_at", { ascending: false }),
  ]);
  return (
    <div className="max-w-3xl">
      {sp.deleted && <p role="status" className="mb-4 rounded-xl bg-sage px-4 py-3 font-semibold">✓ Album deleted.</p>}
      <h1 className="text-5xl">Gallery</h1>
      <ul className="mt-6 space-y-2">
        {(albums ?? []).map((a) => (
          <li key={a.id}>
            <Link href={`/admin/gallery/${a.id}`} className="card flex items-center justify-between gap-3 hover:ring-4 hover:ring-mustard">
              <span className="font-semibold">{a.title}</span>
              <span className="text-sm">{(a.photos as unknown as { count: number }[])[0]?.count ?? 0} photos · {a.published ? "Published" : "Hidden"}</span>
            </Link>
          </li>
        ))}
      </ul>
      {!albums?.length && <p className="card mt-4">No albums yet.</p>}
      <div className="card mt-8">
        <h2 className="font-sans text-xl font-bold normal-case">New album</h2>
        <div className="mt-3"><AlbumForm action={saveAlbum.bind(null, null)} events={events ?? []} /></div>
      </div>
    </div>
  );
}
