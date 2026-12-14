import { Box, EmailButton, EmailLayout, H1, P, Rule } from "./layout";
import { formatDateRange, formatRand } from "@/lib/format";
import { site } from "@/lib/site";

type Ev = { name: string; starts_at: string; ends_at: string; venue_name: string | null; price_cents: number; deposit_cents: number | null; departure_info?: string | null };
type Reg = { first_name: string; reference: string; status: string };

function Bank({ reference, amount }: { reference: string; amount: number }) {
  const b = site.bank;
  return (
    <Box>
      <strong>Pay by EFT</strong>
      <br />
      Bank: {b.bankName}
      <br />
      Account name: {b.accountName}
      <br />
      Account number: {b.accountNumber}
      <br />
      Branch code: {b.branchCode}
      <br />
      Amount: {formatRand(amount)}
      <br />
      <strong>Reference: {reference}</strong> (please use exactly this)
    </Box>
  );
}

export type EmailContent = { subject: string; body: React.ReactElement };

export function registrationReceived(ev: Ev, r: Reg, bookingUrl: string, needsConsent: boolean): EmailContent {
  const waitlist = r.status === "waitlist";
  const due = ev.deposit_cents ?? ev.price_cents;
  return {
    subject: waitlist ? `You're on the waitlist for ${ev.name}` : `You're registered for ${ev.name} (${r.reference})`,
    body: (
      <EmailLayout preview={`Booking reference ${r.reference}`}>
        <H1>{waitlist ? "You're on the waitlist" : "You're registered!"}</H1>
        <Rule />
        <P>Hi {r.first_name},</P>
        {waitlist ? (
          <P>{ev.name} is full right now, so you&apos;re on the waitlist. If a spot opens up we&apos;ll email you, and you&apos;ll have 24 hours to take it.</P>
        ) : (
          <P>Thanks for registering for <strong>{ev.name}</strong>, {formatDateRange(ev.starts_at, ev.ends_at)}. We can&apos;t wait to see you!</P>
        )}
        <Box>
          Booking reference: <strong>{r.reference}</strong>
        </Box>
        {!waitlist && ev.price_cents > 0 && <Bank reference={r.reference} amount={due} />}
        {!waitlist && needsConsent && <P>Because you&apos;re under 18, we&apos;ve emailed your parent or guardian to confirm consent. Your place is confirmed once they do and payment is in.</P>}
        <P>Use your booking page to see your QR ticket, upload proof of payment, update your details or cancel. Keep this email: the link is private to you.</P>
        <EmailButton href={bookingUrl}>View my booking</EmailButton>
      </EmailLayout>
    ),
  };
}

export function guardianConsentRequest(ev: Ev, camper: { first_name: string; last_name: string }, guardianName: string, consentUrl: string): EmailContent {
  return {
    subject: `Please confirm consent: ${camper.first_name} for ${ev.name}`,
    body: (
      <EmailLayout preview={`${camper.first_name} registered for ${ev.name}`}>
        <H1>Consent needed</H1>
        <Rule />
        <P>Hi {guardianName},</P>
        <P>
          <strong>{camper.first_name} {camper.last_name}</strong> has registered for <strong>{ev.name}</strong> ({formatDateRange(ev.starts_at, ev.ends_at)}) and gave your
          details as their parent or guardian.
        </P>
        <P>Because they&apos;re under 18, we need you to confirm your consent. It takes a minute.</P>
        <EmailButton href={consentUrl}>Review and confirm</EmailButton>
        <P>If you don&apos;t know about this registration, you can ignore this email or contact us.</P>
      </EmailLayout>
    ),
  };
}

export function guardianConfirmed(ev: Ev, camper: { first_name: string }, guardianName: string): EmailContent {
  return {
    subject: `Consent confirmed for ${camper.first_name}`,
    body: (
      <EmailLayout preview="Thank you for confirming">
        <H1>Thank you</H1>
        <Rule />
        <P>Hi {guardianName}, thanks for confirming consent for {camper.first_name} to attend {ev.name}. You can change the photo consent at any time with the same link.</P>
      </EmailLayout>
    ),
  };
}

export function paymentConfirmed(ev: Ev, r: Reg, bookingUrl: string, confirmed: boolean): EmailContent {
  return {
    subject: `Payment received: ${r.reference}`,
    body: (
      <EmailLayout preview="We received your payment">
        <H1>Payment received</H1>
        <Rule />
        <P>Hi {r.first_name}, we&apos;ve received your payment for {ev.name}. Thank you!</P>
        {confirmed ? (
          <P>Your place is <strong>confirmed</strong>. Show the QR code on your booking page at the gate.</P>
        ) : (
          <P>We&apos;re still waiting for your parent or guardian to confirm consent before your place is confirmed.</P>
        )}
        <EmailButton href={bookingUrl}>Show my ticket</EmailButton>
      </EmailLayout>
    ),
  };
}

export function waitlistOffer(ev: Ev, r: Reg, bookingUrl: string, expires: string): EmailContent {
  return {
    subject: `A spot opened up for ${ev.name}!`,
    body: (
      <EmailLayout preview="You have 24 hours to take your spot">
        <H1>A spot is yours</H1>
        <Rule />
        <P>Hi {r.first_name}, good news: a spot opened up for {ev.name}. It&apos;s held for you until <strong>{expires}</strong>.</P>
        <EmailButton href={bookingUrl}>Take my spot</EmailButton>
      </EmailLayout>
    ),
  };
}

export function reminder(ev: Ev, r: Reg, bookingUrl: string, days: number, items: string[]): EmailContent {
  return {
    subject: days <= 1 ? `See you tomorrow at ${ev.name}!` : `${ev.name} is in ${days} days`,
    body: (
      <EmailLayout preview="Your packing list and details">
        <H1>{days <= 1 ? "See you tomorrow!" : `${days} days to go`}</H1>
        <Rule />
        <P>Hi {r.first_name}, {ev.name} is almost here: {formatDateRange(ev.starts_at, ev.ends_at)}{ev.venue_name ? ` at ${ev.venue_name}` : ""}.</P>
        {ev.departure_info && <P><strong>Getting there:</strong> {ev.departure_info}</P>}
        {items.length > 0 && (
          <Box>
            <strong>What to bring</strong>
            <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
              {items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          </Box>
        )}
        <EmailButton href={bookingUrl}>My booking and ticket</EmailButton>
      </EmailLayout>
    ),
  };
}

export function announcement(ev: { name: string }, subject: string, message: string, link: string): EmailContent {
  return {
    subject,
    body: (
      <EmailLayout preview={message.slice(0, 90)}>
        <H1>{subject}</H1>
        <Rule />
        {message.split(/\n{2,}/).map((para, i) => (
          <P key={i}>{para}</P>
        ))}
        <EmailButton href={link}>Open {ev.name}</EmailButton>
      </EmailLayout>
    ),
  };
}

export function thankYou(ev: { name: string }, r: Reg, feedbackUrl: string): EmailContent {
  return {
    subject: `Thank you for coming to ${ev.name}!`,
    body: (
      <EmailLayout preview="Tell us how it went">
        <H1>Thank you!</H1>
        <Rule />
        <P>Hi {r.first_name}, thank you for being part of {ev.name}. We&apos;d love to hear how it went: it takes two minutes.</P>
        <EmailButton href={feedbackUrl}>Give feedback</EmailButton>
        <P>Got a story of what God did at camp? Share your testimony on the site, and look out for photos in the gallery.</P>
      </EmailLayout>
    ),
  };
}

export function bookingLink(ev: { name: string }, r: Reg, bookingUrl: string): EmailContent {
  return {
    subject: `Your booking link for ${ev.name} (${r.reference})`,
    body: (
      <EmailLayout preview="Here's the link you asked for">
        <H1>Your booking</H1>
        <Rule />
        <P>Hi {r.first_name}, here&apos;s the link to your booking for {ev.name}. It&apos;s private to you, so don&apos;t share it.</P>
        <EmailButton href={bookingUrl}>View my booking</EmailButton>
        <P>Didn&apos;t ask for this? You can ignore this email.</P>
      </EmailLayout>
    ),
  };
}
