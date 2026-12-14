import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type Role = "admin" | "editor" | "checkin";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  editor: "Editor",
  checkin: "Check-in volunteer",
};

export type StaffUser = { id: string; email: string; name: string | null; role: Role };

/** Returns the signed-in staff member, or null if not signed in / no staff role. */
export async function getStaffUser(): Promise<StaffUser | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, name")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!profile?.role) return null;
  return { id: user.id, email: user.email ?? "", name: profile.name, role: profile.role as Role };
}

/** Use at the top of admin pages. Redirects if the user lacks one of the allowed roles. */
export async function requireRole(allowed: Role[]): Promise<StaffUser> {
  const staff = await getStaffUser();
  if (!staff) redirect("/admin/login?error=no-access");
  if (!allowed.includes(staff.role)) redirect("/admin?error=forbidden");
  return staff;
}
