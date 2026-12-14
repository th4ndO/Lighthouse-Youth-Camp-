import { AdminForm, Area, Check, ImageField, Input, Select } from "@/components/admin/form";
import type { AdminState } from "@/lib/admin/state";
import { centsToRand, toSastInput } from "@/lib/admin/datetime";
import type { CampEvent } from "@/lib/data/types";
import { EVENT_TYPES, faqsToText } from "@/lib/validation/admin";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card space-y-4">
      <h2 className="text-2xl">{title}</h2>
      {children}
    </section>
  );
}

export function EventForm({ event, action }: { event?: Partial<CampEvent & { ref_prefix: string }>; action: (s: AdminState, fd: FormData) => Promise<AdminState> }) {
  const e = event ?? {};
  return (
    <AdminForm action={action} submitLabel={e.id ? "Save changes" : "Create event"} encType="multipart/form-data">
      <Section title="Basics">
        <Input name="name" label="Event name" defaultValue={e.name} required maxLength={120} />
        <Input name="slug" label="Web address" hint="Lowercase with dashes. It becomes /events/<web-address>. Changing it breaks old links." defaultValue={e.slug} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select name="type" label="Type" defaultValue={e.type ?? "camp"} options={EVENT_TYPES} />
          <Input name="year_tag" label="Year tag" optional hint='Shown in the pill, e.g. "CAMP 2027"' defaultValue={e.year_tag} />
        </div>
        <Input name="theme" label="Theme" optional defaultValue={e.theme} />
        <ImageField name="cover_image" label="Cover image" defaultValue={e.cover_image} />
      </Section>

      <Section title="When and where">
        <p className="text-sm">All times are South African time (SAST).</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input name="starts_at" type="datetime-local" label="Starts" defaultValue={toSastInput(e.starts_at)} required />
          <Input name="ends_at" type="datetime-local" label="Ends" defaultValue={toSastInput(e.ends_at)} required />
        </div>
        <Input name="venue_name" label="Venue" optional defaultValue={e.venue_name} />
        <Area name="venue_address" label="Venue address" optional rows={2} defaultValue={e.venue_address} />
        <Input name="map_url" label="Map link" optional hint="A Google Maps share link" defaultValue={e.map_url} />
        <Area name="departure_info" label="Getting there / departure" optional rows={2} hint='e.g. "Buses leave the church at 15:00 on Friday"' defaultValue={e.departure_info} />
      </Section>

      <Section title="Who and how many">
        <div className="grid grid-cols-3 gap-4">
          <Input name="age_min" label="Min age" optional inputMode="numeric" defaultValue={e.age_min} />
          <Input name="age_max" label="Max age" optional inputMode="numeric" defaultValue={e.age_max} />
          <Input name="capacity" label="Spots" optional inputMode="numeric" hint="Blank = no limit" defaultValue={e.capacity} />
        </div>
      </Section>

      <Section title="Price and payment">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input name="price_cents" label="Full price (R)" inputMode="decimal" hint="0 for a free event" defaultValue={centsToRand(e.price_cents ?? 0)} />
          <Input name="deposit_cents" label="Deposit (R)" optional inputMode="decimal" hint="Pays to secure the spot" defaultValue={centsToRand(e.deposit_cents)} />
        </div>
        <Check name="allow_pay_at_gate" label="Allow paying at the gate" defaultChecked={e.allow_pay_at_gate} />
        <Area name="included" label="What's included" optional rows={2} hint='e.g. "Accommodation, all meals, T-shirt"' defaultValue={e.included} />
        <Input name="ref_prefix" label="Booking reference prefix" hint="2-8 capitals, e.g. LYC gives LYC27-0001" defaultValue={e.ref_prefix ?? "LYC"} />
      </Section>

      <Section title="Registration">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input name="reg_opens_at" type="datetime-local" label="Opens" optional hint="Blank = open now" defaultValue={toSastInput(e.reg_opens_at)} />
          <Input name="reg_closes_at" type="datetime-local" label="Closes" optional hint="Blank = when the event starts" defaultValue={toSastInput(e.reg_closes_at)} />
        </div>
        <Select
          name="status_override"
          label="Status override"
          hint="Normally leave on Automatic: the site works out open / closing soon / full from the dates and spots."
          defaultValue={e.status_override ?? ""}
          options={[
            { value: "", label: "Automatic" },
            { value: "closed", label: "Closed (stop registrations now)" },
            { value: "cancelled", label: "Cancelled" },
          ]}
        />
      </Section>

      <Section title="Info for campers">
        <Area name="what_to_bring" label="What to bring" optional rows={6} hint="One item per line" defaultValue={(e.what_to_bring ?? []).join("\n")} />
        <Area
          name="faqs"
          label="FAQs"
          optional
          rows={8}
          hint="Start each question with Q: and its answer with A:. Leave a blank line between FAQs."
          defaultValue={faqsToText(e.faqs ?? [])}
        />
      </Section>

      <Check name="published" label="Published" hint="Visible on the public site. Untick to keep it as a draft." defaultChecked={e.published} />
    </AdminForm>
  );
}
