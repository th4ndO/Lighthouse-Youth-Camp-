import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAlbum } from "@/lib/data/gallery";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = await getAlbum((await params).slug);
  return { title: a ? a.title : "Gallery" };
}

export default async function AlbumPage({ params }: { params: Promise<{ slug: string }> }) {
  const album = await getAlbum((await params).slug);
  if (!album) notFound();
  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <Link href="/gallery" className="font-semibold underline">← Gallery</Link>
      <h1 className="mt-3 text-5xl">{album.title}</h1>
      <p className="mt-2 text-sm">
        Spotted a photo of yourself you&apos;d like taken down? <Link href="/contact" className="font-semibold underline">Let us know</Link> and we&apos;ll remove it.
      </p>
      <ul className="mt-6 columns-2 gap-3 sm:columns-3">
        {album.photos.map((p, i) => (
          <li key={p.id} className="mb-3 break-inside-avoid">
            <a href={p.url} target="_blank" rel="noopener" className="block overflow-hidden rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={p.caption ?? `Photo ${i + 1} of ${album.photos.length}`} loading="lazy"
                width={p.width ?? undefined} height={p.height ?? undefined} className="h-auto w-full" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
