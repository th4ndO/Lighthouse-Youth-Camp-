import { writeFileSync } from "node:fs";
import QRCode from "qrcode";

/**
 * A short Y4M video of a QR code, for Chromium's fake camera
 * (--use-file-for-fake-video-capture). Black modules on white, centred.
 */
export function writeQrVideo(text: string, path: string) {
  const W = 640, H = 480, frames = 10;
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const quiet = 4;
  const scale = Math.floor(Math.min(W, H) * 0.8 / (n + quiet * 2));
  const size = (n + quiet * 2) * scale;
  const ox = Math.floor((W - size) / 2), oy = Math.floor((H - size) / 2);
  const Y = Buffer.alloc(W * H, 235);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (qr.modules.get(r, c))
        for (let y = 0; y < scale; y++)
          Y.fill(16, (oy + (r + quiet) * scale + y) * W + ox + (c + quiet) * scale, (oy + (r + quiet) * scale + y) * W + ox + (c + quiet + 1) * scale);
  const UV = Buffer.alloc((W / 2) * (H / 2), 128);
  const frame = Buffer.concat([Buffer.from("FRAME\n"), Y, UV, UV]);
  writeFileSync(path, Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${H} F10:1 Ip A1:1 C420jpeg\n`), ...Array(frames).fill(frame)]));
}
