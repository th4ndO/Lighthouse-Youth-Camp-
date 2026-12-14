import { PageHeader } from "@/components/content/page-header";
import { PostCard } from "@/components/news/post-card";
import { getPosts } from "@/lib/data/public";
import { isPlaceholder, site } from "@/lib/site";

export const metadata = { title: "News", description: "Announcements, camp updates, testimonies and recaps." };

export default async function NewsPage() {
  const posts = await getPosts();
  const wa = site.contact.whatsappChannel;
  return (
    <>
      <PageHeader
        title="News"
        intro={
          <>
            Announcements, camp updates, testimonies and recaps.
            {!isPlaceholder(wa) && (
              <>
                {" "}Get updates on WhatsApp too: <a href={wa} className="font-semibold underline" target="_blank" rel="noopener noreferrer">join our channel</a>.
              </>
            )}
          </>
        }
      />
      <div className="mx-auto max-w-5xl px-5 pb-16">
        {posts.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {posts.map((p) => (
              <PostCard key={p.id} post={p} headingLevel="h2" />
            ))}
          </div>
        ) : (
          <p className="text-center text-lg">No news yet. Check back soon!</p>
        )}
      </div>
    </>
  );
}
