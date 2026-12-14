import Link from "next/link";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/logo";
import { getStaffUser, ROLE_LABELS, type Role } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { redirect } from "next/navigation";
import { signOut } from "../actions";

export const dynamic = "force-dynamic";

/** Admin sections and which roles can see them (brief §2). Built out in Phases 2-4. */
const SECTIONS: { href: string; label: string; roles: Role[]; phase?: number }[] = [
  { href: "/admin", label: "Dashboard", roles: ["admin", "editor", "checkin"] },
  { href: "/admin/events", label: "Events", roles: ["admin"] },
  { href: "/admin/programme", label: "Programme", roles: ["admin", "editor"] },
  { href: "/admin/registrations", label: "Registrations", roles: ["admin"] },
  { href: "/admin/check-in", label: "Check-in", roles: ["admin", "checkin"] },
  { href: "/admin/live", label: "Live Q&A & polls", roles: ["admin", "editor"] },
  { href: "/admin/news", label: "News & announcements", roles: ["admin", "editor"] },
  { href: "/admin/speakers", label: "Speakers", roles: ["admin", "editor"] },
  { href: "/admin/leaders", label: "Leaders", roles: ["admin", "editor"] },
  { href: "/admin/gallery", label: "Gallery", roles: ["admin", "editor"] },
  { href: "/admin/testimonies", label: "Testimonies", roles: ["admin", "editor"] },
  { href: "/admin/prayer", label: "Prayer requests", roles: ["admin"] },
  { href: "/admin/feedback", label: "Feedback", roles: ["admin"] },
  { href: "/admin/emails", label: "Emails", roles: ["admin"] },
  { href: "/admin/users", label: "Users & roles", roles: ["admin"] },
];

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured) {
    return (
      <main id="main" className="mx-auto max-w-md px-6 py-16">
        <h1 className="text-4xl">Admin not connected</h1>
        <p className="mt-3">Supabase environment variables aren&apos;t set yet. See README → &ldquo;Connect Supabase&rdquo;.</p>
      </main>
    );
  }
  const staff = await getStaffUser();
  if (!staff) redirect("/admin/login?error=no-access");
  const visible = SECTIONS.filter((s) => s.roles.includes(staff.role));

  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[260px_1fr]">
      <aside className="border-b border-teal/10 bg-teal text-cream lg:border-b-0">
        <div className="flex items-center gap-3 px-5 py-4">
          <Logo variant="icon-white" width={40} alt="" />
          <span className="font-heading text-xl uppercase tracking-wider">LYC Admin</span>
        </div>
        <nav aria-label="Admin" className="overflow-x-auto px-3 pb-3 lg:pb-6">
          <ul className="flex gap-1 lg:flex-col">
            {visible.map((s) => (
              <li key={s.href} className="shrink-0">
                {s.phase ? (
                  <span className="flex min-h-11 items-center rounded-xl px-3 text-cream/60" title={`Coming in phase ${s.phase}`}>
                    {s.label}
                  </span>
                ) : (
                  <Link href={s.href} className="flex min-h-11 items-center rounded-xl px-3 font-semibold hover:bg-cream/10">
                    {s.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden px-5 pb-6 text-sm lg:block">
          <p className="truncate text-cream/90">{staff.name ?? staff.email}</p>
          <p className="text-mustard">{ROLE_LABELS[staff.role]}</p>
          <form action={signOut} className="mt-3">
            <button className="inline-flex min-h-11 items-center gap-2 font-semibold text-cream hover:underline">
              <LogOut aria-hidden className="size-4" /> Sign out
            </button>
          </form>
        </div>
      </aside>
      <main id="main" className="px-5 py-8 lg:px-10">
        {children}
        <form action={signOut} className="mt-12 lg:hidden">
          <button className="inline-flex min-h-11 items-center gap-2 font-semibold hover:underline">
            <LogOut aria-hidden className="size-4" /> Sign out ({ROLE_LABELS[staff.role]})
          </button>
        </form>
      </main>
    </div>
  );
}
