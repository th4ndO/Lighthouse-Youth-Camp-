/**
 * Site-wide settings. Anything in [SQUARE BRACKETS] is a placeholder
 * waiting for real content: see TODO-CONTENT.md. Never replace these with
 * made-up details.
 */
export const site = {
  name: "Lighthouse Youth Camp",
  shortName: "LYC Camp",
  church: "Lighthouse Christian Centre",
  city: "Pretoria",
  tagline: "Faith • Fun • Fellowship",
  description:
    "The youth camp of Lighthouse Christian Centre, Pretoria. Camps, conferences, the live programme and news, all in one place.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  contact: {
    phone: "[PHONE]",
    email: "[EMAIL]",
    address: "[CHURCH ADDRESS]",
    whatsappChannel: "[WHATSAPP CHANNEL LINK]",
  },
  /** EFT details shown on bookings and emails. The booking reference is the payment reference. */
  bank: {
    bankName: "[BANK]",
    accountName: "[ACCOUNT NAME]",
    accountNumber: "[ACCOUNT NUMBER]",
    branchCode: "[BRANCH CODE]",
    accountType: "[ACCOUNT TYPE]",
  },
  podcast: {
    name: "L C C Youth Camp",
    spotifyShowId: "0HJV8ysHP2KNKrxhtVDqF8",
  },
} as const;

export function isPlaceholder(value: string) {
  return /^\[.*\]$/.test(value);
}
