import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(8, "Password is at least 8 characters"),
  next: z.string().optional(),
});

export const roleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(["admin", "editor", "checkin", "none"]),
});
