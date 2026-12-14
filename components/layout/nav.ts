/** Top bar on computers. Everything else is in the menu. */
export const NAV_LINKS = [
  { href: "/about", label: "About" },
  { href: "/events", label: "Events" },
  { href: "/programme", label: "Programme" },
  { href: "/news", label: "News" },
  { href: "/contact", label: "Contact" },
] as const;

/** The slide-in menu (phones and computers), in groups. */
export const MENU_GROUPS = [
  {
    title: "Camp",
    links: [
      { href: "/", label: "Home" },
      { href: "/events", label: "Events" },
      { href: "/programme", label: "Programme" },
      { href: "/what-to-expect", label: "What to expect" },
      { href: "/what-to-bring", label: "What to bring" },
    ],
  },
  {
    title: "About us",
    links: [
      { href: "/about", label: "About" },
      { href: "/speakers", label: "Speakers" },
      { href: "/gallery", label: "Gallery" },
      { href: "/testimonies", label: "Testimonies" },
      { href: "/news", label: "News" },
      { href: "/podcast", label: "Podcast" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/parents", label: "For parents" },
      { href: "/faq", label: "FAQs" },
      { href: "/code-of-conduct", label: "Code of conduct" },
      { href: "/prayer", label: "Prayer requests" },
      { href: "/contact", label: "Contact us" },
    ],
  },
] as const;

export const MORE_LINKS = [
  { href: "/about", label: "About us" },
  { href: "/what-to-expect", label: "What to expect" },
  { href: "/speakers", label: "Speakers" },
  { href: "/podcast", label: "Podcast" },
  { href: "/gallery", label: "Gallery" },
  { href: "/testimonies", label: "Testimonies" },
  { href: "/prayer", label: "Prayer requests" },
  { href: "/parents", label: "For parents" },
  { href: "/what-to-bring", label: "What to bring" },
  { href: "/code-of-conduct", label: "Code of conduct" },
  { href: "/faq", label: "FAQs" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy policy" },
] as const;
