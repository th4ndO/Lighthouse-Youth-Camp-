import { AdminForm, Area, Check, ImageField, Input, Select } from "@/components/admin/form";
import type { AdminState } from "@/lib/admin/state";
import { toSastInput } from "@/lib/admin/datetime";
import { POST_CATEGORIES } from "@/lib/validation/admin";

export type PostRow = {
  id: string; slug: string; title: string; body_md: string; excerpt: string | null; cover_image: string | null;
  category: string; pinned: boolean; published_at: string | null;
};

export function PostForm({ post, action }: { post?: PostRow; action: (s: AdminState, fd: FormData) => Promise<AdminState> }) {
  const p = post;
  const mode = !p?.published_at ? "draft" : Date.parse(p.published_at) > Date.now() ? "schedule" : "now";
  return (
    <AdminForm action={action} submitLabel={p ? "Save changes" : "Create post"} encType="multipart/form-data" className="card">
      <Input name="title" label="Title" defaultValue={p?.title} required maxLength={140} />
      <Input name="slug" label="Web address" hint="Lowercase with dashes. It becomes /news/<web-address>." defaultValue={p?.slug} required />
      <Select name="category" label="Category" defaultValue={p?.category ?? "announcement"} options={POST_CATEGORIES} />
      <Area name="excerpt" label="Short summary" optional rows={2} hint="Shown on the news list. 1-2 sentences." defaultValue={p?.excerpt} maxLength={300} />
      <Area
        name="body_md"
        label="Post"
        rows={14}
        hint="Markdown: a blank line starts a new paragraph, ## for a heading, **bold**, *italic*, - for a list, [text](https://link)."
        defaultValue={p?.body_md}
      />
      <ImageField name="cover_image" label="Cover image" defaultValue={p?.cover_image} />
      <Check name="pinned" label="Pin to the top of the news page" defaultChecked={p?.pinned} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Select
          name="publish_mode"
          label="Publishing"
          defaultValue={mode}
          options={[
            { value: "draft", label: "Draft (not public)" },
            { value: "now", label: "Published" },
            { value: "schedule", label: "Scheduled" },
          ]}
        />
        <Input name="published_at" type="datetime-local" label="Publish at (SAST)" optional hint="Only for Scheduled" defaultValue={mode === "schedule" ? toSastInput(p?.published_at) : ""} />
      </div>
      <p className="text-sm">Testimonies and photos: only publish with the person&apos;s permission (and a parent&apos;s for under-18s).</p>
    </AdminForm>
  );
}
