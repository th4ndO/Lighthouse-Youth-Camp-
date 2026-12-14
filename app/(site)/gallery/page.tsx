import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/content/page-header";
import { getAlbums } from "@/lib/data/gallery";

export const revalidate = 60;
export const metadata: Metadata = { title: "Gallery", description: "Photos from our camps and events." };

export default async function GalleryPage() {
  const albums = await getAlbums();
  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <PageHeader className="px-0" title="Gallery" intro="Photos from our camps and events." />
      {albums.length === 0 ? (
        <p className="card mx-auto max-w-xl text-center">No photos yet. Check back after camp!</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map((a) => (
            <li key={a.id}>
              <Link href={`/gallery/${a.slug}`} className="block overflow-hidden rounded-card bg-white shadow-card hover:ring-4 hover:ring-mustard">
                {a.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.cover} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
                ) : (
                  <div className="aspect-[4/3] bg-teal/10" />
                )}
                <span className="block px-4 py-3">
                  <span className="block text-lg font-semibold">{a.title}</span>
                  <span className="text-sm">{a.count} photo{a.count === 1 ? "" : "s"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
