import { z } from "zod";

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .refine((v) => /^\+?\d{9,15}$/.test(v), "Enter a valid phone number, e.g. 082 123 4567");
const name = z.string().trim().min(1, "Required").max(80, "Too long");
const text = (max: number) => z.string().trim().max(max, `Keep it under ${max} characters`).optional().default("");

export const TSHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"] as const;
export const GENDERS = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
] as const;

export const camperSchema = z.object({
  first_name: name,
  last_name: name,
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter your date of birth")
    .refine((d) => {
      const t = Date.parse(d);
      return t < Date.now() && t > Date.parse("1940-01-01");
    }, "Check your date of birth"),
  gender: z.enum(["female", "male", "prefer_not_to_say"], { message: "Choose one" }),
  phone,
  email: z.string().trim().toLowerCase().email("Enter a valid email: your booking link is sent here"),
  church_choice: z.enum(["lcc", "visitor"]),
  home_church: text(100),
  cell_group: text(80),
  tshirt_size: z.enum(TSHIRT_SIZES, { message: "Choose a size" }),
});

export const emergencySchema = z.object({
  emergency_name: name,
  emergency_relation: z.string().trim().min(1, "Required").max(40),
  emergency_phone: phone,
});

export const healthSchema = z.object({
  allergies: text(500),
  dietary: text(200),
  medical: text(500),
  medication: text(500),
  notes: text(500),
});

export const guardianSchema = z.object({
  name,
  phone,
  email: z.string().trim().toLowerCase().email("Enter a valid email: we send the consent link here"),
  consent_attend: z.literal(true, { message: "Needed to attend" }),
  consent_medical: z.literal(true, { message: "Needed to attend" }),
  consent_conduct: z.literal(true, { message: "Needed to attend" }),
  consent_media: z.boolean({ message: "Choose yes or no" }),
});

export const agreeSchema = z.object({
  agree_conduct: z.literal(true, { message: "Please agree to continue" }),
  agree_privacy: z.literal(true, { message: "Please agree to continue" }),
});

export const registrationSchema = z.object({
  event_slug: z.string().min(1),
  camper: camperSchema,
  emergency: emergencySchema,
  health: healthSchema,
  guardian: guardianSchema.nullable(),
  agree: agreeSchema,
  turnstile_token: z.string().optional(),
});

export type RegistrationInput = z.input<typeof registrationSchema>;
export type Registration = z.output<typeof registrationSchema>;

/** First error message per field path, for showing next to inputs. */
export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
