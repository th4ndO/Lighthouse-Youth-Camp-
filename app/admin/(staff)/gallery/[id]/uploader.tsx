"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { shrinkImage } from "@/lib/client/shrink-image";
import { addPhoto, finishUpload } from "../actions";

async function size(file: File) {
  try {
    const b = await createImageBitmap(file);
    const r = { width: b.width, height: b.height };
    b.close();
    return r;
  } catch {
    return null;
  }
}

export function Uploader({ albumId }: { albumId: string }) {
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [consent, setConsent] = useState(false);
  const [progress, setProgress] = useState<string>();
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  async function upload() {
    setBusy(true);
    setErrors([]);
    const errs: string[] = [];
    for (let i = 0; i < files.length; i++) {
      setProgress(`Uploading ${i + 1} of ${files.length}…`);
      const f = await shrinkImage(files[i]);
      const fd = new FormData();
      fd.set("file", f);
      fd.set("consent", consent ? "on" : "");
      const dim = await size(f);
      if (dim) {
        fd.set("width", String(dim.width));
        fd.set("height", String(dim.height));
      }
      const r = await addPhoto(albumId, fd).catch(() => ({ error: `${files[i].name}: upload failed.` }));
      if (r.error) errs.push(r.error);
    }
    await finishUpload(albumId);
    setErrors(errs);
    setProgress(`Done: ${files.length - errs.length} uploaded${errs.length ? `, ${errs.length} failed` : ""}.`);
    setFiles([]);
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="card space-y-4">
      <h2 className="font-sans text-xl font-bold normal-case">Add photos</h2>
      <label className="block">
        <span className="block font-semibold">Choose photos</span>
        <span className="block text-sm">JPG, PNG or WebP. Big photos are resized automatically. You can pick many at once.</span>
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy}
          onChange={(e) => setFiles([...(e.target.files ?? [])])}
          className="mt-2 block w-full text-sm file:mr-3 file:min-h-11 file:rounded-full file:border-0 file:bg-teal file:px-4 file:font-semibold file:text-cream" />
      </label>
      <label className="flex min-h-11 items-start gap-3">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[#264653]" />
        <span>
          <span className="font-semibold">I&apos;ve checked these photos against the &quot;Don&apos;t photograph&quot; list</span>
          <span className="block text-sm">No one on the list is recognisable, and no photo shows anyone in a way they&apos;d be embarrassed by.</span>
        </span>
      </label>
      <Button type="button" disabled={busy || !files.length || !consent} onClick={upload}>
        {busy ? "Uploading…" : `Upload ${files.length || ""} photo${files.length === 1 ? "" : "s"}`}
      </Button>
      {progress && <p role="status" className="font-semibold">{progress}</p>}
      {errors.length > 0 && <ul role="alert" className="list-disc pl-5">{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>}
    </div>
  );
}
