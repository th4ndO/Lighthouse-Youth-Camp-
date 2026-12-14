import Link from "next/link";
import { Logo } from "@/components/logo";
import { site } from "@/lib/site";
import { MORE_LINKS } from "./nav";

export function SiteFooter() {
  return (
    <footer className="border-t border-cream/15 bg-teal text-cream">
      <div data-reveal className="mx-auto grid max-w-6xl gap-10 px-6 py-12 md:grid-cols-[auto_1fr_1fr]">
        <div className="p-[25px]" /* clear space: 1/6 of 150px */>
          <Logo variant="emblem-white" width={150} />
        </div>
        <div>
          <p className="font-heading text-2xl uppercase tracking-wide text-mustard">{site.tagline.replace(/•/g, "·")}</p>
          <p className="mt-3 max-w-sm text-cream/90">
            The youth camp of {site.church}, {site.city}.
          </p>
          <ul className="mt-4 space-y-1 text-cream/90">
            <li>{site.contact.phone}</li>
            <li>{site.contact.email}</li>
            <li>{site.contact.address}</li>
          </ul>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1">
            {MORE_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-block py-2 text-cream underline-offset-4 hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-cream/15">
        {/* In the installed app, extra bottom padding so the tab bar never covers the footer */}
        <p className="app-pad mx-auto flex max-w-6xl flex-wrap justify-between gap-x-6 gap-y-1 px-6 pb-5 pt-5 text-sm text-cream/80">
          <span>© {new Date().getFullYear()} {site.church}</span>
          <span>Made by Profound Productions</span>
        </p>
      </div>
    </footer>
  );
}
