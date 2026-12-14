"use client";
import { useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Click-to-load Spotify player. The embed pulls in ~1 MB of Spotify scripts,
 * so it only loads when someone asks for it: kinder to slow data and keeps
 * the page fast.
 */
export function SpotifyEmbed({ showId, title }: { showId: string; title: string }) {
  const [load, setLoad] = useState(false);
  if (!load) {
    return (
      <div className="card flex flex-col items-center gap-4 py-10 text-center">
        <p className="text-lg">The player uses some data, so it loads when you tap.</p>
        <Button onClick={() => setLoad(true)} size="lg">
          <Play aria-hidden /> Load the player
        </Button>
      </div>
    );
  }
  return (
    <iframe
      title={`${title} on Spotify`}
      src={`https://open.spotify.com/embed/show/${showId}?utm_source=generator`}
      width="100%"
      height="352"
      loading="lazy"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      className="rounded-card border-0"
    />
  );
}
