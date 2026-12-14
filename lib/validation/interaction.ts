import { z } from "zod";

// Public submissions. Kept short on purpose; everything is moderated before anyone sees it.

const optName = z
  .string()
  .trim()
  .max(40, "Keep it under 40 characters")
  .optional()
  .transform((v) => (v ? v : null));
const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on" || v === "true");

export const questionSchema = z.object({
  body: z.string().trim().min(3, "Type your question").max(280, "Keep it under 280 characters"),
  name: optName,
});

export const voteSchema = z.object({
  poll_id: z.string().uuid(),
  option: z.coerce.number().int().min(0).max(5),
});

export const prayerSchema = z.object({
  body: z.string().trim().min(3, "Tell us what to pray for").max(1000, "Keep it under 1000 characters"),
  name: optName,
  share_publicly: checkbox,
});

export const testimonySchema = z.object({
  name: z.string().trim().min(1, "Add a first name (or 'Anonymous')").max(40, "Keep it under 40 characters"),
  body: z.string().trim().min(20, "Tell us a bit more (at least 20 characters)").max(3000, "Keep it under 3000 characters"),
  agree: z.literal("on", { error: "Tick the box so we may share it" }),
});

export const feedbackSchema = z.object({
  rating: z.coerce.number({ error: "Pick a rating" }).int().min(1, "Pick a rating").max(5),
  highlight: z.string().trim().max(1000, "Keep it under 1000 characters").optional().transform((v) => v || null),
  improve: z.string().trim().max(1000, "Keep it under 1000 characters").optional().transform((v) => v || null),
  come_back: z.enum(["yes", "maybe", "no"]).optional(),
});

/** Poll options: one per line, 2 to 6. */
export const pollSchema = z.object({
  question: z.string().trim().min(3, "Type the question").max(200, "Keep it under 200 characters"),
  options: z
    .string()
    .transform((v) => v.split("\n").map((l) => l.trim()).filter(Boolean))
    .pipe(z.array(z.string().max(80, "Keep each option under 80 characters")).min(2, "Add at least 2 options, one per line").max(6, "At most 6 options")),
});

export const broadcastSchema = z.object({
  event_id: z.string().uuid("Pick an event"),
  audience: z.enum(["confirmed", "active", "waitlist"]),
  subject: z.string().trim().min(3, "Add a subject").max(120, "Keep it under 120 characters"),
  message: z.string().trim().min(10, "Write the message").max(5000, "Keep it under 5000 characters"),
  link: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || null)
    .refine((v) => v === null || /^(https:\/\/|\/)/.test(v), "Use a full https:// link (or a path starting with /)"),
  confirm: z.literal("on", { error: "Tick the box to confirm" }),
});

export const albumSchema = z.object({
  title: z.string().trim().min(1, "Required").max(120, "Keep it under 120 characters"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes only"),
  event_id: z.string().optional().transform((v) => (v ? v : null)).pipe(z.string().uuid().nullable()),
  published: checkbox,
});
