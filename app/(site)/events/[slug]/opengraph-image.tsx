import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getEvent } from "@/lib/data/public";
import { formatDateRange, formatYear } from "@/lib/format";
import { googleFont } from "@/lib/og/fonts";

// WhatsApp / social link preview: logo + event name + dates (brief §3.12).
export const alt = "Lighthouse Youth Camp event";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const event = await getEvent((await params).slug);
  const [anton, archivo, logo] = await Promise.all([
    googleFont("Anton", 400),
    googleFont("Archivo", 600),
    readFile(path.join(process.cwd(), "public/brand/emblem-full-colour.png")),
  ]);
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;
  const year = event ? formatYear(event.starts_at) : "";
  const tagWord = (event?.year_tag?.split(" ")[0] ?? "Camp").toUpperCase();
  const teal = Number(year) % 2 === 0;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#F6F1E7", color: "#264653", fontFamily: "Archivo" }}>
        <div style={{ width: 470, display: "flex", alignItems: "center", justifyContent: "center", background: "#F6F1E7" }}>
          <img src={logoSrc} width={340} height={340} alt="" />
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", paddingRight: 70 }}>
          {year && (
            <div style={{ display: "flex" }}>
              <div style={{ fontFamily: "Anton", fontSize: 34, letterSpacing: 6, padding: "10px 26px", borderRadius: 999, background: teal ? "#264653" : "#C8553D", color: teal ? "#E9C46A" : "#F6F1E7" }}>
                {`${tagWord} ${year}`}
              </div>
            </div>
          )}
          <div style={{ fontFamily: "Anton", fontSize: 76, lineHeight: 1.05, marginTop: 28, textTransform: "uppercase", color: "#264653" }}>
            {event?.name ?? "Lighthouse Youth Camp"}
          </div>
          <div style={{ width: 90, height: 8, borderRadius: 8, background: "#E9C46A", marginTop: 26 }} />
          {event && <div style={{ fontSize: 36, marginTop: 24 }}>{formatDateRange(event.starts_at, event.ends_at)}</div>}
          <div style={{ fontSize: 26, marginTop: 14, color: "#264653" }}>Faith • Fun • Fellowship</div>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Anton", data: anton, weight: 400 }, { name: "Archivo", data: archivo, weight: 600 }] },
  );
}
