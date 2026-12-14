import { requireRole, ROLE_LABELS, type Role } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RoleSelect } from "./role-select";

export const metadata = { title: "Users & roles" };

export default async function UsersPage() {
  const me = await requireRole(["admin"]);
  const supabase = await createClient();
  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("user_id, name, email, role")
    .order("name", { ascending: true });

  return (
    <div className="max-w-3xl">
      <h1 className="text-5xl">Users & roles</h1>
      <p className="mt-2">
        To add a leader: create their login in Supabase (Authentication → Users → Add user), then give them a role here.
        Editors never see personal or health data. Check-in volunteers see names and tickets only.
      </p>
      {error && <p role="alert" className="mt-4 font-semibold">Couldn&apos;t load users.</p>}
      <ul className="mt-6 divide-y divide-teal/10 rounded-card bg-white/70 shadow-card">
        {(profiles ?? []).map((p) => (
          <li key={p.user_id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0">
              <p className="truncate font-semibold">{p.name ?? "(no name)"}</p>
              <p className="truncate text-sm">{p.email}</p>
            </div>
            {p.user_id === me.id ? (
              <span className="text-sm font-semibold">{ROLE_LABELS[p.role as Role]} (you)</span>
            ) : (
              <RoleSelect userId={p.user_id} role={(p.role as Role | null) ?? "none"} />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
