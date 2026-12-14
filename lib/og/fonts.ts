import "server-only";

/** Fetch a Google Font as TTF for next/og (Satori can't use woff2). Cached per build. */
const cache = new Map<string, Promise<ArrayBuffer>>();

export function googleFont(family: string, weight = 400): Promise<ArrayBuffer> {
  const key = `${family}:${weight}`;
  if (!cache.has(key)) {
    cache.set(
      key,
      (async () => {
        // With no browser user agent, Google serves a single full TTF (Satori can't read WOFF2).
        const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`)).text();
        const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
        if (!url) throw new Error(`Font ${family} not found`);
        return (await fetch(url)).arrayBuffer();
      })(),
    );
  }
  return cache.get(key)!;
}
