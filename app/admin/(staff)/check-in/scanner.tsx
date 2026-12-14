"use client";
import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff } from "lucide-react";
import { Button } from "@/components/ui/button";

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
declare global {
  interface Window { BarcodeDetector?: new (o: { formats: string[] }) => Detector }
}

/**
 * Camera QR scanner. Uses the browser's BarcodeDetector where it exists (Chrome
 * on Android) and otherwise loads jsQR only when the camera is started.
 */
export function Scanner({ onCode, paused }: { onCode: (text: string) => void; paused: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const [error, setError] = useState("");
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const onCodeRef = useRef(onCode);
  onCodeRef.current = onCode;

  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | null = null;
    let stopped = false;
    let last = "";
    let lastAt = 0;

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      } catch {
        setError("Couldn't open the camera. Allow camera access for this site, or search by name below.");
        setOn(false);
        return;
      }
      const v = video.current!;
      v.srcObject = stream;
      await v.play().catch(() => {});

      let detect: (v: HTMLVideoElement) => Promise<string | null>;
      if (window.BarcodeDetector) {
        const d = new window.BarcodeDetector({ formats: ["qr_code"] });
        detect = async (el) => (await d.detect(el))[0]?.rawValue ?? null;
      } else {
        const jsQR = (await import("jsqr")).default;
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
        detect = async (el) => {
          const w = el.videoWidth, h = el.videoHeight;
          if (!w || !h) return null;
          const scale = Math.min(1, 640 / Math.max(w, h)); // smaller frames: faster on cheap phones
          canvas.width = Math.round(w * scale);
          canvas.height = Math.round(h * scale);
          ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
          const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
          return jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" })?.data ?? null;
        };
      }

      const tick = async () => {
        if (stopped) return;
        if (!pausedRef.current && v.readyState >= 2) {
          try {
            const text = await detect(v);
            // Ignore the same code for 3 s so one ticket isn't read ten times.
            if (text && (text !== last || Date.now() - lastAt > 3000)) {
              last = text;
              lastAt = Date.now();
              navigator.vibrate?.(80);
              onCodeRef.current(text);
            }
          } catch {}
        }
        setTimeout(tick, 200);
      };
      tick();
    })();

    return () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [on]);

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl bg-teal" style={{ aspectRatio: on ? "1 / 1" : undefined }}>
        <video ref={video} playsInline muted className={on ? "h-full w-full object-cover" : "hidden"} />
        {on && <div aria-hidden className="pointer-events-none absolute inset-[18%] rounded-2xl border-4 border-mustard/90" />}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {on ? (
          <Button variant="outline" onClick={() => setOn(false)}><CameraOff aria-hidden /> Stop camera</Button>
        ) : (
          <Button onClick={() => { setError(""); setOn(true); }}><Camera aria-hidden /> Scan tickets</Button>
        )}
      </div>
      {error && <p role="alert" className="mt-2 font-semibold">⚠ {error}</p>}
    </div>
  );
}
