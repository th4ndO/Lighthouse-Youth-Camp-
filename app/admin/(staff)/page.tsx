import { requireRole, ROLE_LABELS } from "@/lib/auth";

export const metadata = { title: "Dashboard" };

export default async function AdminHome({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const staff = await requireRole(["admin", "editor", "checkin"]);
  const { error } = await searchParams;
  return (
    <div className="max-w-3xl">
      {error === "forbidden" && (
        <p role="alert" className="mb-6 rounded-xl bg-mustard/40 px-4 py-3 font-semibold">
          That section isn&apos;t available for your role.
        </p>
      )}
      <h1 className="text-5xl">Hi {staff.name?.split(" ")[0] ?? "there"}</h1>
      <p className="mt-2 text-lg">You&apos;re signed in as <strong>{ROLE_LABELS[staff.role]}</strong>.</p>
      <div className="card mt-8">
        <h2 className="text-2xl">Coming next</h2>
        <p className="mt-2">
          Registration numbers, paid/unpaid totals, missing consents, T-shirt sizes and dietary counts will show here once
          registration is built (Phase 3).
        </p>
      </div>
    </div>
  );
}
