import { NextResponse, type NextRequest } from "next/server";
import { getStaffUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { toCsv } from "@/lib/csv";
import { GENDER_LABEL, PAY_LABEL, STATUS_LABEL } from "@/lib/admin/labels";
import { centsToRand } from "@/lib/admin/datetime";
import { ageOn } from "@/lib/events/status";

export const dynamic = "force-dynamic";

function file(name: string, csv: string) {
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** GET: registration list (no health info). */
export async function GET(req: NextRequest) {
  const staff = await getStaffUser();
  if (staff?.role !== "admin") return new NextResponse("Not allowed", { status: 403 });
  const eventId = req.nextUrl.searchParams.get("event") ?? "";
  const sb = await createClient();
  const { data: ev } = await sb.from("events").select("name, starts_at").eq("id", eventId).maybeSingle();
  if (!ev) return new NextResponse("Event not found", { status: 404 });
  const { data } = await sb
    .from("registrations")
    .select("reference, status, first_name, last_name, dob, gender, phone, email, home_church, cell_group, tshirt_size, emergency_name, emergency_relation, emergency_phone, payment_status, amount_paid_cents, is_minor, checked_in_at, created_at, consent:guardian_consents(guardian_name, guardian_phone, guardian_email, confirmed_at, consent_media)")
    .eq("event_id", eventId)
    .order("last_name");
  const rows = (data ?? []).map((r) => {
    const c = (Array.isArray(r.consent) ? r.consent[0] : r.consent) as { guardian_name: string; guardian_phone: string; guardian_email: string; confirmed_at: string | null; consent_media: boolean } | null;
    return [
      r.reference, STATUS_LABEL[r.status], r.first_name, r.last_name, ageOn(r.dob, ev.starts_at), r.gender ? GENDER_LABEL[r.gender] : "",
      r.phone, r.email, r.home_church, r.cell_group, r.tshirt_size, r.emergency_name, r.emergency_relation, r.emergency_phone,
      PAY_LABEL[r.payment_status], centsToRand(r.amount_paid_cents), r.is_minor,
      c?.guardian_name ?? "", c?.guardian_phone ?? "", c?.guardian_email ?? "", c ? !!c.confirmed_at : "", c ? c.consent_media : "",
      r.checked_in_at ? "Yes" : "No", r.created_at.slice(0, 10),
    ];
  });
  const header = ["Reference", "Status", "First name", "Surname", "Age", "Gender", "Phone", "Email", "Home church", "Cell group", "T-shirt",
    "Emergency contact", "Relationship", "Emergency phone", "Payment", "Paid (R)", "Under 18",
    "Parent", "Parent phone", "Parent email", "Consent confirmed", "Photos allowed", "Arrived", "Registered"];
  return file(`${slug(ev.name)}-registrations.csv`, toCsv(header, rows));
}

/** POST: health and dietary list. Needs a reason, which is logged. */
export async function POST(req: NextRequest) {
  const staff = await getStaffUser();
  if (staff?.role !== "admin") return new NextResponse("Not allowed", { status: 403 });
  const fd = await req.formData();
  const eventId = String(fd.get("event") ?? "");
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 200);
  if (reason.length < 3) return new NextResponse("A reason is required.", { status: 400 });
  const sb = await createClient();
  const { data: ev } = await sb.from("events").select("name").eq("id", eventId).maybeSingle();
  if (!ev) return new NextResponse("Event not found", { status: 404 });
  const { data, error } = await sb.rpc("admin_get_health", { p_event_id: eventId, p_reason: `CSV download: ${reason}` });
  if (error) return new NextResponse("Couldn't load health info.", { status: 500 });
  const rows = (data as Record<string, string | null>[]).map((h) => [h.reference, h.first_name, h.last_name, h.allergies, h.dietary, h.medical, h.medication, h.notes]);
  return file(`${slug(ev.name)}-health-CONFIDENTIAL.csv`, toCsv(["Reference", "First name", "Surname", "Allergies", "Dietary", "Medical", "Medication", "Notes"], rows));
}
