-- E2E fixtures (local test database only). Clearly marked TEST.
insert into public.events (slug, name, type, theme, year_tag, starts_at, ends_at, venue_name, age_min, age_max,
  capacity, price_cents, deposit_cents, reg_opens_at, reg_closes_at, ref_prefix, what_to_bring, published, included, departure_info)
values
 ('test-open-camp', 'TEST: Open Camp', 'camp', 'TEST THEME', 'CAMP', now() + interval '40 days', now() + interval '42 days', 'TEST VENUE',
  12, 25, 3, 50000, 20000, now() - interval '1 day', now() + interval '30 days', 'TOC', '["Sleeping bag","Bible"]', true, 'Meals and T-shirt', 'TEST departure'),
 ('test-live-camp', 'TEST: Live Camp', 'camp', 'LIVE THEME', 'CAMP', now() - interval '1 day', now() + interval '1 day', 'TEST VENUE',
  12, 25, 100, 0, null, now() - interval '30 days', null, 'TLC', '[]', true, null, null)
on conflict (slug) do nothing;
