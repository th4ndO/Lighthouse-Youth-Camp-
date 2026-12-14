import { ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/content/page-header";
import { Button } from "@/components/ui/button";
import { SpotifyEmbed } from "@/components/media/spotify-embed";
import { site } from "@/lib/site";

export const metadata = { title: "Podcast", description: `Listen to "${site.podcast.name}" on Spotify.` };

export default function PodcastPage() {
  const url = `https://open.spotify.com/show/${site.podcast.spotifyShowId}`;
  return (
    <>
      <PageHeader title="Podcast" intro={`Messages and conversations from camp. Listen to “${site.podcast.name}” on Spotify.`} />
      <div className="mx-auto max-w-3xl px-5 pb-16">
        <SpotifyEmbed showId={site.podcast.spotifyShowId} title={site.podcast.name} />
        <div className="mt-6 text-center">
          <Button asChild variant="outline">
            <a href={url} target="_blank" rel="noopener noreferrer">
              Open in Spotify <ExternalLink aria-hidden />
            </a>
          </Button>
        </div>
      </div>
    </>
  );
}
