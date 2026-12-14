import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActionButton } from "@/components/admin/form";
import { deleteAlbum, deletePhoto, saveAlbum } from "../actions";
import { AlbumForm } from "../album-form";
import { Uploader } from "./uploader";

export const metadata = { title: "Album" };

export default async function AlbumAdmin({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(["admin", "editor"]);
  const { id } = await params;
  const sb = await createClient();
  const [{ data: album }, { data: photos }, { data: events }] = await Promise.all([
    sb.from("albums").select("id, title, slug, event_id, published").eq("id", id).maybeSingle(),
    sb.from("photos").select("id, url").eq("album_id", id).order("sort_order"),
    sb.from("events").select("id, name").order("starts_at", { ascending: false }),
  ]);
  if (!album) notFound();
  const { data: optouts } = album.event_id ? await sb.rpc("media_optouts", { p_event_id: album.event_id }) : { data: null };
  const list = (optouts ?? []) as { first_name: string; last_name: string; reason: string }[];
  return (
    <div className="max-w-3xl">
      <Link href="/admin/gallery" className="font-semibold underline">← Gallery</Link>
      <h1 className="mt-3 text-5xl">{album.title}</h1>
      {album.published && <p className="mt-2"><Link href={`/gallery/${album.slug}`} className="font-semibold underline">View on the website</Link></p>}

      <section className="card mt-6" aria-labelledby="dont">
        <h2 id="dont" className="font-sans text-xl font-bold normal-case">Don&apos;t photograph ({list.length})</h2>
        {!album.event_id ? (
          <p className="mt-2">Link this album to an event (below) to see who must not appear in photos.</p>
        ) : list.length === 0 ? (
          <p className="mt-2">Everyone under 18 at this event has a parent&apos;s OK for photos.</p>
        ) : (
          <>
            <p className="mt-2 text-sm">Under-18s whose parent said no, or hasn&apos;t confirmed yet. Don&apos;t upload photos where they can be recognised. Keep this list to yourself.</p>
            <ul className="mt-2 columns-1 sm:columns-2">
              {list.map((p, i) => <li key={i}><strong>{p.first_name} {p.last_name}</strong> <span className="text-sm">({p.reason})</span></li>)}
            </ul>
          </>
        )}
      </section>

      <div className="mt-6"><Uploader albumId={album.id} /></div>

      <section className="mt-8" aria-labelledby="ph">
        <h2 id="ph" className="text-3xl">Photos ({photos?.length ?? 0})</h2>
        <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {(photos ?? []).map((p) => (
            <li key={p.id} className="overflow-hidden rounded-xl bg-white shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt="" loading="lazy" className="aspect-square w-full object-cover" />
              <div className="p-2"><ActionButton action={deletePhoto.bind(null, album.id, p.id)} label="Delete" variant="ghost" confirm="Delete this photo?" /></div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card mt-8">
        <h2 className="font-sans text-xl font-bold normal-case">Album settings</h2>
        <div className="mt-3"><AlbumForm action={saveAlbum.bind(null, album.id)} album={album} events={events ?? []} /></div>
        <div className="mt-6"><ActionButton action={deleteAlbum.bind(null, album.id)} label="Delete album and all photos" variant="ghost" confirm="Delete this album and all its photos?" /></div>
      </section>
    </div>
  );
}
