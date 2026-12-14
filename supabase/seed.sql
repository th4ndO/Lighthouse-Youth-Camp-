-- SAMPLE DATA ONLY. Everything here is clearly marked "SAMPLE" and must not be
-- mistaken for real camp details. Run in a dev/preview project, not production.
-- Without Supabase the site uses lib/data/sample.ts instead (same names, dates relative to today).

insert into public.speakers (slug, name, title, church, bio) values
  ('sample-speaker-one', 'SAMPLE: Speaker One', '[TITLE]', '[CHURCH]', 'Sample bio. Replace with a real speaker.'),
  ('sample-speaker-two', 'SAMPLE: Speaker Two', '[TITLE]', '[CHURCH]', 'Sample bio. Replace with a real speaker.')
on conflict (slug) do nothing;

insert into public.events (slug, name, type, theme, year_tag, starts_at, ends_at, venue_name,
  age_min, age_max, capacity, price_cents, deposit_cents, reg_opens_at, reg_closes_at, ref_prefix,
  what_to_bring, faqs, published)
values (
  'sample-winter-camp-2027', 'SAMPLE: Winter Camp 2027', 'camp', '[SAMPLE THEME]', 'CAMP 2027',
  '2027-07-02 16:00+02', '2027-07-04 14:00+02', '[VENUE]',
  12, 25, 120, 0, null, '2027-03-01 08:00+02', '2027-06-20 23:59+02', 'LYC',
  '["Sleeping bag", "Bible and notebook", "Warm clothes"]'::jsonb,
  '[{"q": "SAMPLE: Can friends from other churches come?", "a": "SAMPLE answer."}]'::jsonb,
  true
) on conflict (slug) do nothing;

insert into public.posts (slug, title, body_md, category, pinned, published_at) values
  ('sample-welcome', 'SAMPLE: Welcome to the new camp site', 'This is a sample post.', 'announcement', true, now())
on conflict (slug) do nothing;
