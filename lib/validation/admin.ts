import { z } from "zod";
import { fromSastInput, randToCents } from "@/lib/admin/datetime";

// Admin forms post plain FormData (strings). These schemas turn them into DB rows.

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes only, e.g. summer-camp-2027");
const req = (max: number) => z.string().trim().min(1, "Required").max(max, `Keep it under ${max} characters`);
const opt = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .optional()
    .transform((v) => (v ? v : null));
const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");
const url = z
  .string()
  .trim()
  .optional()
  .transform((v) => v || null)
  .refine((v) => v === null || /^(https:\/\/|\/)/.test(v), "Use a full https:// link (or a path starting with /)");

/** Images must be our own uploads (or files in /public): next/image only loads from known hosts. */
function isOwnImage(v: string) {
  if (v.startsWith("/") && !v.startsWith("//")) return true;
  try {
    const u = new URL(v);
    const own = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).host : null;
    return (u.host === own || u.hostname.endsWith(".supabase.co")) && u.pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}
const image = z
  .string()
  .trim()
  .optional()
  .transform((v) => v || null)
  .refine((v) => v === null || isOwnImage(v), "Upload the image here instead of linking to another site");

const when = (required: boolean) =>
  z
    .string()
    .optional()
    .transform((v, ctx) => {
      const out = fromSastInput(v);
      if (out === undefined) {
        ctx.addIssue({ code: "custom", message: "Pick a date and time" });
        return z.NEVER;
      }
      if (out === null && required) {
        ctx.addIssue({ code: "custom", message: "Required" });
        return z.NEVER;
      }
      return out;
    });

const rand = z
  .string()
  .optional()
  .transform((v, ctx) => {
    const c = randToCents(v);
    if (c === undefined) {
      ctx.addIssue({ code: "custom", message: "Enter an amount in rand, e.g. 850" });
      return z.NEVER;
    }
    return c;
  });

const int = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (!v?.trim()) return null;
    if (!/^\d+$/.test(v.trim())) {
      ctx.addIssue({ code: "custom", message: "Whole number" });
      return z.NEVER;
    }
    return Number(v.trim());
  });

/** One item per line. */
const lines = z
  .string()
  .optional()
  .transform((v) => (v ?? "").split("\n").map((l) => l.trim()).filter(Boolean));

/** "Q: ...\nA: ..." blocks separated by blank lines. */
export function parseFaqs(v: string) {
  return v
    .split(/\n\s*\n/)
    .map((block) => {
      const q = block.match(/^\s*Q:\s*([\s\S]*?)(?=\n\s*A:|$)/i)?.[1]?.trim() ?? "";
      const a = block.match(/\n\s*A:\s*([\s\S]*)$/i)?.[1]?.trim() ?? "";
      return { q, a };
    })
    .filter((f) => f.q || f.a);
}
export function faqsToText(faqs: { q: string; a: string }[]) {
  return faqs.map((f) => `Q: ${f.q}\nA: ${f.a}`).join("\n\n");
}
const faqs = z
  .string()
  .optional()
  .transform((v, ctx) => {
    const out = parseFaqs(v ?? "");
    if (out.some((f) => !f.q || !f.a)) {
      ctx.addIssue({ code: "custom", message: "Each FAQ needs a line starting Q: and a line starting A:" });
      return z.NEVER;
    }
    return out;
  });

export const EVENT_TYPES = [
  { value: "camp", label: "Camp" },
  { value: "conference", label: "Conference" },
  { value: "weekend_retreat", label: "Weekend retreat" },
  { value: "day_event", label: "Day event" },
] as const;

export const eventSchema = z
  .object({
    name: req(120),
    slug,
    type: z.enum(["camp", "conference", "day_event", "weekend_retreat"], { message: "Choose a type" }),
    theme: opt(120),
    year_tag: opt(30),
    starts_at: when(true),
    ends_at: when(true),
    venue_name: opt(120),
    venue_address: opt(300),
    map_url: url,
    age_min: int,
    age_max: int,
    capacity: int,
    price_cents: rand.transform((c) => c ?? 0),
    deposit_cents: rand,
    allow_pay_at_gate: checkbox,
    included: opt(500),
    departure_info: opt(500),
    reg_opens_at: when(false),
    reg_closes_at: when(false),
    status_override: z
      .enum(["", "closed", "cancelled"])
      .optional()
      .transform((v) => (v ? v : null)),
    ref_prefix: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{2,8}$/, "2 to 8 capital letters or numbers, e.g. LYC"),
    cover_image: image,
    what_to_bring: lines,
    faqs,
    published: checkbox,
  })
  .superRefine((e, ctx) => {
    if (e.ends_at && e.starts_at && e.ends_at < e.starts_at)
      ctx.addIssue({ code: "custom", path: ["ends_at"], message: "Ends before it starts" });
    if (e.age_min != null && e.age_max != null && e.age_max < e.age_min)
      ctx.addIssue({ code: "custom", path: ["age_max"], message: "Smaller than the minimum age" });
    if (e.deposit_cents != null && e.deposit_cents > e.price_cents)
      ctx.addIssue({ code: "custom", path: ["deposit_cents"], message: "Deposit is more than the full price" });
    if (e.reg_opens_at && e.reg_closes_at && e.reg_closes_at < e.reg_opens_at)
      ctx.addIssue({ code: "custom", path: ["reg_closes_at"], message: "Closes before it opens" });
    if (e.reg_closes_at && e.ends_at && e.reg_closes_at > e.ends_at)
      ctx.addIssue({ code: "custom", path: ["reg_closes_at"], message: "Registration should close before the event ends" });
  });
export type EventInput = z.infer<typeof eventSchema>;

export const speakerSchema = z.object({
  name: req(80),
  slug,
  title: opt(80),
  church: opt(120),
  bio: opt(3000),
  photo: image,
});

export const leaderSchema = z.object({
  name: req(80),
  role: req(80),
  bio: opt(2000),
  photo: image,
  is_lead: checkbox,
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const POST_CATEGORIES = [
  { value: "announcement", label: "Announcement" },
  { value: "camp_update", label: "Camp update" },
  { value: "testimony", label: "Testimony" },
  { value: "recap", label: "Recap" },
] as const;

export const postSchema = z.object({
  title: req(140),
  slug,
  category: z.enum(["announcement", "camp_update", "testimony", "recap"], { message: "Choose a category" }),
  excerpt: opt(300),
  body_md: z.string().trim().min(1, "Write something").max(20000, "Too long"),
  cover_image: image,
  pinned: checkbox,
  published_at: when(false),
});

export const announcementSchema = z
  .object({
    message: req(200),
    link: url,
    level: z.enum(["info", "urgent"]),
    active_from: when(false),
    active_to: when(false),
  })
  .superRefine((a, ctx) => {
    if (a.active_from && a.active_to && a.active_to <= a.active_from)
      ctx.addIssue({ code: "custom", path: ["active_to"], message: "Ends before it starts" });
  });

/** "Summer Camp 2027!" -> "summer-camp-2027" */
export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time");

export const sessionSchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a day"),
    start: hhmm,
    end: hhmm,
    title: req(120),
    type: z.enum(["worship", "word", "workshop", "games", "meal", "free_time", "prayer", "other"], { message: "Choose a type" }),
    speaker_id: z
      .string()
      .optional()
      .transform((v) => v || null)
      .refine((v) => v === null || /^[0-9a-f-]{36}$/.test(v), "Choose a speaker"),
    venue: opt(80),
    description: opt(500),
    scripture: opt(120),
    notes_md: opt(10000),
    media_url: url,
    is_updated: checkbox,
  })
  .superRefine((s, ctx) => {
    if (s.end <= s.start) ctx.addIssue({ code: "custom", path: ["end"], message: "Ends before it starts (sessions can't run past midnight)" });
  })
  .transform(({ date, start, end, ...rest }) => ({
    ...rest,
    starts_at: new Date(`${date}T${start}:00+02:00`).toISOString(),
    ends_at: new Date(`${date}T${end}:00+02:00`).toISOString(),
  }));
