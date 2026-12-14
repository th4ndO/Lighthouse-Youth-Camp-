import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { LeaderForm } from "../leader-form";
import { saveLeader } from "../actions";

export const metadata = { title: "New leader" };

export default async function NewLeader() {
  await requireRole(["admin", "editor"]);
  return (
    <div className="max-w-2xl">
      <Link href="/admin/leaders" className="font-semibold underline">← Leaders</Link>
      <h1 className="mt-2 mb-6 text-5xl">New leader</h1>
      <LeaderForm action={saveLeader.bind(null, null)} />
    </div>
  );
}
