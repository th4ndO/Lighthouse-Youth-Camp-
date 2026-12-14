/**
 * Phone photos are often 3-12 MB, but uploads go through a server action, which
 * Vercel caps at about 4.5 MB. Big JPG/PNG/WebP photos are resized in the browser
 * (longest side 2400 px, JPEG) before they're sent. PDFs and small files pass through.
 */
const SHRINK_OVER = 1.5 * 1024 * 1024;
const MAX_SIDE = 2400;

export async function shrinkImage(file: File): Promise<File> {
  if (file.size <= SHRINK_OVER || !/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff"; // transparent PNG areas become white, not black
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file; // old browser: send as is, the server checks the size
  }
}

/** Shrink every image file in a FormData, in place. */
export async function shrinkImagesIn(fd: FormData) {
  for (const [key, v] of [...fd.entries()]) {
    if (v instanceof File && v.size > 0) fd.set(key, await shrinkImage(v));
  }
  return fd;
}

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
