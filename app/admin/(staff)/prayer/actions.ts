"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { dbError } from "@/lib/admin/server";
import type { AdminState } from "@/lib/admin/state";

export async function setPrayerStatus(id: string, status: "new" | "prayed" | "public" | "hidden"): Promise<AdminState> {
  await requireRole(["admin"]);
  const sb = await createClient();
  if (status === "public") {
    // Only requests the sender agreed to share can go on the wall.
    const { data } = await sb.from("prayer_requests").select("share_publicly").eq("id", id).single();
    if (!data?.share_publicly) return { error: "The sender didn't agree to share this one." };
  }
  const { error } = await sb.from("prayer_requests").update({ status }).eq("id", id);
  if (error) return dbError(error);
  revalidatePath("/admin/prayer");
  revalidatePath("/prayer");
  return { ok: "Done." };
}

export async function deletePrayer(id: string): Promise<AdminState> {
  await requireRole(["admin"]);
  const { error } = await (await createClient()).from("prayer_requests").delete().eq("id", id);
  if (error) return dbError(error);
  revalidatePath("/admin/prayer");
  revalidatePath("/prayer");
  return { ok: "Deleted." };
}
