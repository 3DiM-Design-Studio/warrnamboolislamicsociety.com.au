-- Warrnambool Islamic Society: database setup for Supabase.
-- Paste this whole file into Supabase > SQL Editor > New query, then press Run.
-- It is safe to run more than once.

-- ============ 1. Admin list and helper ============
create table if not exists public.admins (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ============ 2. Tables ============
create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  phones text[] not null default '{}',
  email text not null default '',
  facebook text not null default '',
  whatsapp text not null default '',
  banner_on boolean not null default false,
  banner_text text not null default '' check (char_length(banner_text) <= 200),
  updated_at timestamptz not null default now()
);

alter table public.site_settings add column if not exists whatsapp text not null default '';

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  excerpt text not null default '' check (char_length(excerpt) <= 400),
  body text not null default '' check (char_length(body) <= 60000),
  photo_url text,
  post_date date not null default current_date,
  status text not null default 'draft' check (status in ('draft', 'published')),
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  author text not null default ''
);
-- (for a database created by an earlier version of this file) who wrote the post: the admin's login email
alter table public.posts add column if not exists author text not null default '';

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  event_date date not null,
  event_time time not null,
  place text not null default 'To be announced' check (char_length(place) <= 200),
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);
-- (for a database created by an earlier version of this file) the fuller event details
alter table public.events add column if not exists event_type text not null default 'other';
alter table public.events add column if not exists short_description text not null default '';
alter table public.events add column if not exists description text not null default '';
alter table public.events add column if not exists photo_url text;
alter table public.events add column if not exists end_date date;
alter table public.events add column if not exists end_time time;
alter table public.events add column if not exists map_url text not null default '';
alter table public.events add column if not exists speaker text not null default '';
alter table public.events add column if not exists audience text not null default '';
alter table public.events add column if not exists notes text not null default '';
alter table public.events add column if not exists updated_at timestamptz not null default now();
-- When subscribers were emailed about this event (so it is only announced once)
alter table public.events add column if not exists announced_at timestamptz;
-- The day (Melbourne) the last reminder email went out, so a reminder is sent at most once a day
alter table public.events add column if not exists last_reminder_on date;
-- True when the name, date, time or place changed (or it was cancelled) after subscribers were emailed: shows "Send update" in the admin
alter table public.events add column if not exists update_pending boolean not null default false;
alter table public.events drop constraint if exists events_status_check;
alter table public.events add constraint events_status_check check (status in ('draft', 'published', 'cancelled'));
alter table public.events drop constraint if exists events_type_check;
alter table public.events add constraint events_type_check check (event_type in
  ('bayan', 'lecture', 'quran_class', 'gathering', 'iftar', 'eid_prayer', 'youth', 'fundraising', 'other'));
alter table public.events drop constraint if exists events_end_check;
alter table public.events add constraint events_end_check check (
  (end_date is null) = (end_time is null) and (end_date is null or end_date >= event_date));

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  first_name text not null default '' check (char_length(first_name) <= 60),
  last_name text not null default '' check (char_length(last_name) <= 60),
  phone text not null default '' check (char_length(phone) <= 40),
  email text not null check (char_length(email) between 3 and 200),
  address text not null default '' check (char_length(address) <= 200),
  suburb text not null default '' check (char_length(suburb) <= 80),
  postcode text not null default '' check (char_length(postcode) <= 4),
  amount_cents int check (amount_cents is null or amount_cents >= 0),
  payment_intent text unique,
  spouse text not null default '' check (char_length(spouse) <= 120),
  children text not null default '' check (char_length(children) <= 600),
  submitted_date date not null default current_date,
  status text not null default 'new' check (status in ('new', 'member'))
);
-- (for a database created by an earlier version of this file: adds the new columns and
--  keeps the old name, so existing rows still show up)
alter table public.members add column if not exists first_name text not null default '';
alter table public.members add column if not exists last_name text not null default '';
alter table public.members add column if not exists address text not null default '';
alter table public.members add column if not exists suburb text not null default '';
alter table public.members add column if not exists postcode text not null default '';
alter table public.members add column if not exists spouse text not null default '';
alter table public.members add column if not exists children text not null default '';
alter table public.members add column if not exists submitted_date date not null default current_date;
alter table public.members add column if not exists amount_cents int;
alter table public.members add column if not exists payment_intent text unique;
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'members' and column_name = 'name') then
    alter table public.members alter column name drop not null;
    update public.members set first_name = name where first_name = '' and name is not null;
  end if;
end $$;

-- Messages sent from the website's Contact page. Shown in the admin panel under Messages.
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200),
  message text not null check (char_length(message) between 1 and 5000),
  status text not null default 'new' check (status in ('new', 'replied')),
  submitted_date date not null default current_date
);
-- A time stamp on each new row lets the alerts count what arrived since an admin last looked.
alter table public.members add column if not exists created_at timestamptz not null default now();
alter table public.contacts add column if not exists created_at timestamptz not null default now();
-- (for a contacts table that already existed before this file: adds any missing columns)
alter table public.contacts add column if not exists name text not null default '';
alter table public.contacts add column if not exists email text not null default '';
alter table public.contacts add column if not exists message text not null default '';
alter table public.contacts add column if not exists status text not null default 'new';
alter table public.contacts add column if not exists submitted_date date not null default current_date;
-- Newest first stays quick as the list grows.
drop index if exists public.contacts_created_idx;
create index if not exists contacts_submitted_idx on public.contacts (submitted_date desc);

-- Donations made on the website's Donate page (saved after Stripe confirms the payment).
create table if not exists public.donations (
  id uuid primary key default gen_random_uuid(),
  donor_name text not null default '' check (char_length(donor_name) <= 100),
  email text not null check (char_length(email) between 3 and 200),
  phone text not null default '' check (char_length(phone) <= 40),
  amount_cents int not null check (amount_cents >= 0),
  frequency text not null default 'once' check (frequency in ('once', 'monthly')),
  anonymous boolean not null default false,
  wants_receipt boolean not null default true,
  dedication text not null default '' check (char_length(dedication) <= 200),
  payment_intent text unique,
  subscription_id text,
  invoice_id text unique,
  submitted_date date not null default current_date
);
-- (for a donations table created before monthly payments were tracked)
alter table public.donations add column if not exists created_at timestamptz not null default now();
alter table public.donations add column if not exists invoice_id text unique;
-- (set when a monthly gift is stopped, by the committee or by the donor in Stripe's portal)
alter table public.donations add column if not exists monthly_stopped boolean not null default false;
-- Money given back to the donor (refunds), a bank dispute (chargeback), and a monthly card that failed to pay.
alter table public.donations add column if not exists refunded_cents int not null default 0;
alter table public.donations add column if not exists disputed boolean not null default false;
alter table public.donations add column if not exists monthly_problem boolean not null default false;
create index if not exists donations_submitted_idx on public.donations (submitted_date desc);

-- People who gave their email in the website footer for community updates.
create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) between 3 and 200 and email = lower(email)),
  status text not null default 'subscribed' check (status in ('subscribed', 'unsubscribed', 'pending')),
  subscribed_date date not null default current_date
);
create unique index if not exists subscribers_email_key on public.subscribers (email);
-- A private code in each email's Unsubscribe link, so only that person can unsubscribe themselves.
alter table public.subscribers add column if not exists unsub_token uuid not null default gen_random_uuid();
create unique index if not exists subscribers_unsub_token_key on public.subscribers (unsub_token);
-- "pending" = typed their email in the footer but has not pressed the confirm button in the email yet.
alter table public.subscribers drop constraint if exists subscribers_status_check;
alter table public.subscribers add constraint subscribers_status_check check (status in ('subscribed', 'unsubscribed', 'pending'));
alter table public.subscribers add column if not exists confirm_sent_at timestamptz;

-- Used by the footer form: adds the address, says "already" if it is on the list, and turns
-- someone who had unsubscribed back on. Visitors can run it but still cannot read the list.
create or replace function public.subscribe_email(p_email text)
returns text
language plpgsql security definer
set search_path = public
as $$
declare
  e text := lower(trim(coalesce(p_email, '')));
  current_status text;
begin
  if char_length(e) < 3 or char_length(e) > 200 or e !~ '^\S+@\S+\.\S+$' then
    return 'invalid';
  end if;
  select status into current_status from public.subscribers where email = e;
  if current_status is null then
    insert into public.subscribers (email) values (e);
    return 'new';
  elsif current_status = 'subscribed' then
    return 'already';
  end if;
  update public.subscribers set status = 'subscribed' where email = e;
  return 'resubscribed';
exception when unique_violation then
  return 'already';
end;
$$;
-- Only the website's server may run this now (the Membership form's tick box). Visitors cannot add emails directly.
revoke all on function public.subscribe_email(text) from public, anon, authenticated;
grant execute on function public.subscribe_email(text) to service_role;

-- Footer form: the person is added as "pending" and emailed a confirm button. Returns the private code to put in that
-- email, so only the server (never a visitor) may run it. At most one email every 15 minutes per address.
create or replace function public.request_subscription(p_email text)
returns jsonb
language plpgsql security definer
set search_path = public
as $
declare
  e text := lower(trim(coalesce(p_email, '')));
  r public.subscribers%rowtype;
begin
  if char_length(e) < 3 or char_length(e) > 200 or e !~ '^[^\s@,;<>"'']+@[^\s@,;<>"'']+\.[^\s@,;<>"'']+

-- Used by the Unsubscribe page, with the private code from the email link.
create or replace function public.unsubscribe_by_token(p_token uuid)
returns boolean
language plpgsql security definer
set search_path = public
as $$
begin
  update public.subscribers set status = 'unsubscribed' where unsub_token = p_token;
  return found;
end;
$$;
revoke all on function public.unsubscribe_by_token(uuid) from public;
grant execute on function public.unsubscribe_by_token(uuid) to anon, authenticated;

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  role text not null check (char_length(role) between 1 and 120),
  photo_url text,
  sort_order int not null default 0
);

create table if not exists public.prayer_settings (
  id int primary key default 1 check (id = 1),
  rules jsonb not null,
  show_on_site boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.prayer_settings drop column if exists method;
alter table public.prayer_settings drop column if exists asr;

create table if not exists public.ramadan_periods (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  start_date date not null,
  end_date date not null,
  isha_iqamah time not null,
  taraweeh time not null,
  check (end_date >= start_date)
);

create table if not exists public.jumuah_seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  start_month smallint not null check (start_month between 1 and 12),
  start_day smallint not null check (start_day between 1 and 31),
  end_month smallint not null check (end_month between 1 and 12),
  end_day smallint not null check (end_day between 1 and 31),
  jumuah_time time not null
);

-- People who asked to become an admin and are waiting for an approval.
create table if not exists public.admin_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  name text not null default '',
  created_at timestamptz not null default now()
);

-- The questions shown on the Home and Donate pages (edited under Website info).
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  page text not null check (page in ('home', 'donate')),
  question text not null check (char_length(question) between 1 and 300),
  answer text not null check (char_length(answer) between 1 and 2000),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- When each admin last opened each page. The alerts count what arrived after that.
create table if not exists public.admin_seen (
  email text not null check (email = lower(email)),
  section text not null,
  seen_at timestamptz not null default now(),
  primary key (email, section)
);

-- The Donate page uses Stripe, so there is no donation_settings table.
drop table if exists public.donation_settings;

-- Gallery: photos of the community. Visitors see only the photos marked visible.
create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  caption text not null default '' check (char_length(caption) <= 160),
  album text not null default 'community' check (char_length(album) between 1 and 40),
  photo_url text not null,
  thumb_url text not null,
  width int,
  height int,
  taken_on date,
  featured boolean not null default false,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============ 3. Security rules (Row Level Security) ============
alter table public.admins enable row level security;
alter table public.site_settings enable row level security;
alter table public.posts enable row level security;
alter table public.events enable row level security;
alter table public.members enable row level security;
alter table public.contacts enable row level security;
alter table public.donations enable row level security;
alter table public.subscribers enable row level security;
alter table public.team_members enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.gallery_photos alter column caption set default '';
alter table public.gallery_photos drop constraint if exists gallery_photos_caption_check;
alter table public.gallery_photos add constraint gallery_photos_caption_check check (char_length(caption) <= 160);
alter table public.prayer_settings enable row level security;
alter table public.ramadan_periods enable row level security;
alter table public.jumuah_seasons enable row level security;
alter table public.admin_requests enable row level security;
alter table public.admin_seen enable row level security;
alter table public.faqs enable row level security;

-- Remove old versions of these rules so the file can be run again
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname from pg_policies
    where schemaname = 'public' and policyname like 'wis\_%' escape '\'
  loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- Admin list: only admins can see or change it
create policy wis_admins_all on public.admins for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Admin requests: only admins can see or answer them (the website saves new ones itself)
create policy wis_admin_requests_all on public.admin_requests for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Last-seen times: each admin can only see and change their own
create policy wis_admin_seen_own on public.admin_seen for all to authenticated
  using (public.is_admin() and email = lower(coalesce(auth.jwt() ->> 'email', '')))
  with check (public.is_admin() and email = lower(coalesce(auth.jwt() ->> 'email', '')));

-- Content everyone may read; only admins may change
create policy wis_settings_read on public.site_settings for select to anon, authenticated using (true);
create policy wis_settings_write on public.site_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wis_team_read on public.team_members for select to anon, authenticated using (true);
create policy wis_team_write on public.team_members for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists wis_gallery_read_public on public.gallery_photos;
drop policy if exists wis_gallery_read_admin on public.gallery_photos;
drop policy if exists wis_gallery_write on public.gallery_photos;
create policy wis_gallery_read_public on public.gallery_photos for select to anon using (visible);
create policy wis_gallery_read_admin on public.gallery_photos for select to authenticated using (visible or public.is_admin());
create policy wis_gallery_write on public.gallery_photos for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wis_faqs_read on public.faqs for select to anon, authenticated using (true);
create policy wis_faqs_write on public.faqs for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wis_prayer_read on public.prayer_settings for select to anon, authenticated using (true);
create policy wis_prayer_write on public.prayer_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wis_ramadan_read on public.ramadan_periods for select to anon, authenticated using (true);
create policy wis_ramadan_write on public.ramadan_periods for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wis_jumuah_read on public.jumuah_seasons for select to anon, authenticated using (true);
create policy wis_jumuah_write on public.jumuah_seasons for all to authenticated using (public.is_admin()) with check (public.is_admin());


-- Posts and events: visitors see published ones only; admins see everything
create policy wis_posts_read on public.posts for select to anon, authenticated using (status = 'published' or public.is_admin());
create policy wis_posts_write on public.posts for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wis_events_read on public.events for select to anon, authenticated using (status in ('published', 'cancelled') or public.is_admin());
create policy wis_events_write on public.events for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Members: only the server adds them (after a payment is checked). Visitors cannot read or write this table directly.
create policy wis_members_admin on public.members for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Contact messages: only the server saves them (the contact form's server code); admins manage them
create policy wis_contacts_admin on public.contacts for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Donations: only the server adds them (from Stripe's signed message); only admins may see or change them
create policy wis_donations_admin on public.donations for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Newsletter sign-ups: addresses are added through the subscribe_email() function (no direct writes); only admins may see or change the list
create policy wis_subscribers_admin on public.subscribers for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ============ 4. Photo storage ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists wis_photos_read on storage.objects;
drop policy if exists wis_photos_insert on storage.objects;
drop policy if exists wis_photos_update on storage.objects;
drop policy if exists wis_photos_delete on storage.objects;
create policy wis_photos_read on storage.objects for select using (bucket_id = 'photos');
create policy wis_photos_insert on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.is_admin());
create policy wis_photos_update on storage.objects for update to authenticated using (bucket_id = 'photos' and public.is_admin());
create policy wis_photos_delete on storage.objects for delete to authenticated using (bucket_id = 'photos' and public.is_admin());

-- ============ 5. First admin ============
-- Only when there is no admin at all, so running this file again never brings back an admin that was removed.
insert into public.admins (email) select 'warrnambool.is@gmail.com' where not exists (select 1 from public.admins);

-- ============ 6. Starting content (from the current website) ============
insert into public.site_settings (id, phones, email, facebook, banner_on, banner_text)
values (1, array['+61 3 5907 1724', '+61 493 187 858', '+61 408 307 364', '+61 407 975 314'], 'warrnambool.is@gmail.com', '', false, '')
on conflict (id) do nothing;

-- Iqamah times stay hidden on the website until the committee switches them on.
insert into public.prayer_settings (id, rules, show_on_site)
values (1, '{
  "fajr":    {"mode": "offset", "offset": 20, "time": "06:00"},
  "dhuhr":   {"mode": "offset", "offset": 15, "time": "13:15"},
  "asr":     {"mode": "offset", "offset": 15, "time": "16:30"},
  "maghrib": {"mode": "offset", "offset": 5,  "time": "19:00"},
  "isha":    {"mode": "offset", "offset": 15, "time": "20:30"}
}'::jsonb, false)
on conflict (id) do nothing;

-- One season, all year, 12:30 PM (what the website shows today). The committee can split it into seasons.
insert into public.jumuah_seasons (name, start_month, start_day, end_month, end_day, jumuah_time)
select 'All year', 1, 1, 12, 31, '12:30'
where not exists (select 1 from public.jumuah_seasons);

insert into public.posts (title, slug, excerpt, body, post_date, status, pinned) values
  ($wis$WIS is now a registered charity with the ACNC, Alhamdulillah$wis$, $wis$wis-registered-charity-acnc$wis$, $wis$On behalf of the Warrnambool Islamic Society (WIS) and its committee, I am pleased to share some positive news with our brothers and sisters in the community...$wis$, $wis$<p>On behalf of the Warrnambool Islamic Society (WIS) and its committee, I am pleased to share some positive news with our brothers and sisters in the community. WIS has now been successfully registered with the Australian Charities and Not-for-profits Commission (ACNC). This means that we are officially recognised as a registered charitable not-for-profit organisation.</p><p>We are currently in the process of obtaining planning permission from the local city council. Due to an objection raised by a neighbouring business, the matter has been referred to the Victorian Civil and Administrative Tribunal (VCAT) for determination. As a result, the planning approval process will now proceed through VCAT.</p><p>Once this matter is resolved, we look forward to moving ahead with the next phase of the renovation so that we can establish a fit-for-purpose facility to support the ongoing charitable, educational, and community activities of our society.</p><p>We kindly ask for your ongoing prayers and support, including donations where possible. May Allah reward you for your efforts. JazakAllah Khairan.</p><p>Dr Rashid Mahmood, President, Warrnambool Islamic Society</p>$wis$, '2026-03-31', 'published', true),
  ($wis$ANZAC Day 2025$wis$, $wis$anzac-day-2025$wis$, $wis$The Warrnambool Islamic Society was honoured to attend the ANZAC Day commemorations.$wis$, $wis$<p>The Warrnambool Islamic Society was honoured to attend the ANZAC Day commemorations.</p>$wis$, '2025-04-26', 'published', false),
  ($wis$Special Ramadan sermon with Imam Muhammad Edwars$wis$, $wis$special-ramadan-sermon-2025$wis$, $wis$Date: 1 March 2025. Time: 6:30 PM, at Warrnambool Musalah.$wis$, $wis$<p>Date: 1 March 2025. Time: 6:30 PM, at Warrnambool Musalah.</p><p>The Warrnambool Islamic Society is honoured to welcome Imam Muhammad Edwars from Melbourne for a special Ramadan-themed sermon. The evening will include Quran recitation, a talk on Ramadan in Australia, a Q&amp;A session, and Maghrib prayer, iftar dinner, Isha and Taraweeh prayers.</p><p>Please bring some food to share, preferably divided into two portions: one for brothers and one for sisters.</p>$wis$, '2025-02-25', 'published', false),
  ($wis$Annual General Meeting 2024$wis$, $wis$annual-general-meeting-2024$wis$, $wis$The AGM has been brought forward to Friday 28 June at Isha time, instead of Sunday 30 June, due to non-availability of members. The Eid lunch has been postpo...$wis$, $wis$<p>The AGM has been brought forward to Friday 28 June at Isha time, instead of Sunday 30 June, due to non-availability of members. The Eid lunch has been postponed and a new date will be announced.</p>$wis$, '2024-06-25', 'published', false),
  ($wis$Eid-ul-Azha 2024$wis$, $wis$eid-ul-azha-2024$wis$, $wis$The Board of Imams of Australia has announced Eid-ul-Azha on Sunday 16 June 2024. Eid prayer will be at 8:30 AM sharp at the Musallah, followed by the Khutbah.$wis$, $wis$<p>The Board of Imams of Australia has announced Eid-ul-Azha on Sunday 16 June 2024. Eid prayer will be at 8:30 AM sharp at the Musallah, followed by the Khutbah.</p><p>There is no parking at the Musallah; please park outside on the green or along the road, and maintain the sanctity of the Musallah at all times.</p><p>Notice of AGM and Eid lunch: the AGM will be held at 12 PM on Sunday 30 June 2024, followed by Dhuhr prayer and Eid lunch. Nominations are sought for office bearers (president, general secretary and treasurer).</p>$wis$, '2024-06-11', 'published', false),
  ($wis$Jumu'ah time$wis$, $wis$jumuah-time$wis$, $wis$The Jumu'ah time has been fixed to 12:30 PM (during the spring). We look forward to seeing all of our brothers and sisters in attendance. JazakAllah.$wis$, $wis$<p>The Jumu'ah time has been fixed to 12:30 PM (during the spring). We look forward to seeing all of our brothers and sisters in attendance. JazakAllah.</p>$wis$, '2024-04-30', 'published', false),
  ($wis$Ramadan Iftar Programme, 16-03-2024$wis$, $wis$ramadan-iftar-programme-2024$wis$, $wis$Join us for the community iftar at the Musallah. Please bring food to share.$wis$, $wis$<p>Join us for the community iftar at the Musallah. Please bring food to share.</p>$wis$, '2024-03-16', 'published', false),
  ($wis$Ramadhan programme 1445H / 2024$wis$, $wis$ramadhan-2024$wis$, $wis$The Musallah opens for Isha followed by Taraweeh each night from Monday 11 March 2024, with the first day of fasting on 12 March 2024 as announced by the Aus...$wis$, $wis$<p>The Musallah opens for Isha followed by Taraweeh each night from Monday 11 March 2024, with the first day of fasting on 12 March 2024 as announced by the Australian National Imams Council.</p><p>We plan to have iftar together every Saturday at the Musallah, followed by Maghrib, Isha and Taraweeh, and to open the Musallah for Fajr every Saturday. Please bring food to share.</p>$wis$, '2024-03-11', 'published', false),
  ($wis$Warrnambool, a place with extreme beauty and nature$wis$, $wis$warrnambool-beauty-and-nature$wis$, $wis$A look at the natural beauty of the Warrnambool region that our community calls home.$wis$, $wis$<p>A look at the natural beauty of the Warrnambool region that our community calls home.</p>$wis$, '2023-11-07', 'published', false)
on conflict (slug) do nothing;

insert into public.team_members (name, role, sort_order)
select v.name, v.role, v.sort_order from (values
  ($wis$Mr. Manzoor Khanyari$wis$, $wis$Honorary Chairman$wis$, 10),
  ($wis$Dr. Rashid Mahmood$wis$, $wis$President$wis$, 20),
  ($wis$Mr. Mohammad Shamim$wis$, $wis$Vice Presidents$wis$, 30),
  ($wis$Mr. Iqbal Wahyudi$wis$, $wis$Vice Presidents$wis$, 40),
  ($wis$Mr. Mohammad Fawad$wis$, $wis$General Secretaries$wis$, 50),
  ($wis$Mr. Mohammed Zaid Fuzlul Haq$wis$, $wis$General Secretaries$wis$, 60),
  ($wis$Mr. Jawaid Hakimi$wis$, $wis$Treasurer$wis$, 70),
  ($wis$Dr. Sheeraz Ahmed$wis$, $wis$Information Secretary$wis$, 80),
  ($wis$Mr. Syed Usama Shahid Zaidi$wis$, $wis$IT and Website Support$wis$, 90)
) as v(name, role, sort_order)
where not exists (select 1 from public.team_members);

-- The questions the website already showed, so nothing changes until an admin edits them.
insert into public.faqs (page, question, answer, sort_order)
select v.page, v.question, v.answer, v.sort_order from (values
  ('home', $wis$When is Jumu'ah?$wis$, $wis$Jumu'ah is every Friday. The time can change by season, so check the prayer times page.$wis$, 10),
  ('home', $wis$How can I donate?$wis$, $wis$Use the donate page. Online card donations are being set up; until then contact the committee for bank details.$wis$, 20),
  ('home', $wis$Is WIS a registered charity?$wis$, $wis$Yes. Warrnambool Islamic Society is registered with the Australian Charities and Not-for-profits Commission (ACNC).$wis$, 30),
  ('home', $wis$How do I become a member?$wis$, $wis$Visit the membership page or contact the committee and we will help you register.$wis$, 40),
  ('home', $wis$Who can attend?$wis$, $wis$Everyone. We welcome people of all backgrounds to visit and show their support.$wis$, 50),
  ('donate', $wis$How is my donation processed?$wis$, $wis$Payments are processed securely by Stripe. Your card details are entered in a Stripe-hosted field and never reach our servers.$wis$, 10),
  ('donate', $wis$Are there any fees?$wis$, $wis$Stripe charges the society its standard processing fee on each payment. We add no extra fees on top.$wis$, 20),
  ('donate', $wis$Is this donation tax-deductible?$wis$, $wis$The society is registered with the ACNC. Please contact the committee to confirm whether a tax-deductible receipt is available for your gift.$wis$, 30),
  ('donate', $wis$Will I receive a receipt?$wis$, $wis$Enter your email and Stripe sends a payment receipt when receipts are enabled on the society's account. You can also contact us to confirm your gift.$wis$, 40),
  ('donate', $wis$Can I cancel a monthly donation?$wis$, $wis$Yes. Contact us at any time and we will cancel it for you.$wis$, 50)
) as v(page, question, answer, sort_order)
where not exists (select 1 from public.faqs);

-- Start every current admin with "everything so far has been seen", so old history does not show as new.
insert into public.admin_seen (email, section)
select a.email, s.section
from public.admins a
cross join (values ('messages'), ('members'), ('donations'), ('admins')) as s(section)
on conflict do nothing;
 then
    return jsonb_build_object('result', 'invalid');
  end if;
  select * into r from public.subscribers where email = e;
  if not found then
    insert into public.subscribers (email, status, confirm_sent_at) values (e, 'pending', now()) returning * into r;
    return jsonb_build_object('result', 'send', 'token', r.unsub_token);
  end if;
  if r.status = 'subscribed' then
    return jsonb_build_object('result', 'already');
  end if;
  if r.confirm_sent_at is not null and r.confirm_sent_at > now() - interval '15 minutes' then
    return jsonb_build_object('result', 'wait');
  end if;
  update public.subscribers set status = 'pending', confirm_sent_at = now() where id = r.id;
  return jsonb_build_object('result', 'send', 'token', r.unsub_token);
exception when unique_violation then
  return jsonb_build_object('result', 'wait');
end;
$;
revoke all on function public.request_subscription(text) from public, anon, authenticated;
grant execute on function public.request_subscription(text) to service_role;

-- The confirm button in that email (with its private code). Only turns on someone who asked and is waiting.
create or replace function public.confirm_subscription(p_token uuid)
returns boolean
language plpgsql security definer
set search_path = public
as $
begin
  update public.subscribers set status = 'subscribed', subscribed_date = current_date where unsub_token = p_token and status = 'pending';
  if found then return true; end if;
  return exists (select 1 from public.subscribers where unsub_token = p_token and status = 'subscribed');
end;
$;
revoke all on function public.confirm_subscription(uuid) from public;
grant execute on function public.confirm_subscription(uuid) to anon, authenticated;

-- Used by the Unsubscribe page, with the private code from the email link.
create or replace function public.unsubscribe_by_token(p_token uuid)
returns boolean
language plpgsql security definer
set search_path = public
as $$
begin
  update public.subscribers set status = 'unsubscribed' where unsub_token = p_token;
  return found;
end;
$$;
revoke all on function public.unsubscribe_by_token(uuid) from public;
grant execute on function public.unsubscribe_by_token(uuid) to anon, authenticated;

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  role text not null check (char_length(role) between 1 and 120),
  photo_url text,
  sort_order int not null default 0
);

create table if not exists public.prayer_settings (
  id int primary key default 1 check (id = 1),
  rules jsonb not null,
  show_on_site boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.prayer_settings drop column if exists method;
alter table public.prayer_settings drop column if exists asr;

create table if not exists public.ramadan_periods (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  start_date date not null,
  end_date date not null,
  isha_iqamah time not null,
  taraweeh time not null,
  check (end_date >= start_date)
);

create table if not exists public.jumuah_seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  start_month smallint not null check (start_month between 1 and 12),
  start_day smallint not null check (start_day between 1 and 31),
  end_month smallint not null check (end_month between 1 and 12),
  end_day smallint not null check (end_day between 1 and 31),
  jumuah_time time not null
);

-- People who asked to become an admin and are waiting for an approval.
create table if not exists public.admin_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  name text not null default '',
  created_at timestamptz not null default now()
);

-- The questions shown on the Home and Donate pages (edited under Website info).
create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  page text not null check (page in ('home', 'donate')),
  question text not null check (char_length(question) between 1 and 300),
  answer text not null check (char_length(answer) between 1 and 2000),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- When each admin last opened each page. The alerts count what arrived after that.
create table if not exists public.admin_seen (
  email text not null check (email = lower(email)),
  section text not null,
  seen_at timestamptz not null default now(),
  primary key (email, section)
);

-- The Donate page uses Stripe, so there is no donation_settings table.
drop table if exists public.donation_settings;

-- Gallery: photos of the community. Visitors see only the photos marked visible.
create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  caption text not null default '' check (char_length(caption) <= 160),
  album text not null default 'community' check (char_length(album) between 1 and 40),
  photo_url text not null,
  thumb_url text not null,
  width int,
  height int,
  taken_on date,
  featured boolean not null default false,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============ 3. Security rules (Row Level Security) ============
alter table public.admins enable row level security;
alter table public.site_settings enable row level security;
alter table public.posts enable row level security;
alter table public.events enable row level security;
alter table public.members enable row level security;
alter table public.contacts enable row level security;
alter table public.donations enable row level security;
alter table public.subscribers enable row level security;
alter table public.team_members enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.gallery_photos alter column caption set default '';
alter table public.gallery_photos drop constraint if exists gallery_photos_caption_check;
alter table public.gallery_photos add constraint gallery_photos_caption_check check (char_length(caption) <= 160);
alter table public.prayer_settings enable row level security;
alter table public.ramadan_periods enable row level security;
alter table public.jumuah_seasons enable row level security;
alter table public.admin_requests enable row level security;
alter table public.admin_seen enable row level security;
alter table public.faqs enable row level security;

-- Remove old versions of these rules so the file can be run again
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname from pg_policies
    where schemaname = 'public' and policyname like 'wis\_%' escape '\'
  loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- Admin list: only admins can see or change it
create policy wis_admins_all on public.admins for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Admin requests: only admins can see or answer them (the website saves new ones itself)
create policy wis_admin_requests_all on public.admin_requests for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Last-seen times: each admin can only see and change their own
create policy wis_admin_seen_own on public.admin_seen for all to authenticated
  using (public.is_admin() and email = lower(coalesce(auth.jwt() ->> 'email', '')))
  with check (public.is_admin() and email = lower(coalesce(auth.jwt() ->> 'email', '')));

-- Content everyone may read; only admins may change
create policy wis_settings_read on public.site_settings for select to anon, authenticated using (true);
create policy wis_settings_write on public.site_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wis_team_read on public.team_members for select to anon, authenticated using (true);
create policy wis_team_write on public.team_members for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists wis_gallery_read_public on public.gallery_photos;
drop policy if exists wis_gallery_read_admin on public.gallery_photos;
drop policy if exists wis_gallery_write on public.gallery_photos;
create policy wis_gallery_read_public on public.gallery_photos for select to anon using (visible);
create policy wis_gallery_read_admin on public.gallery_photos for select to authenticated using (visible or public.is_admin());
create policy wis_gallery_write on public.gallery_photos for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wis_faqs_read on public.faqs for select to anon, authenticated using (true);
create policy wis_faqs_write on public.faqs for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wis_prayer_read on public.prayer_settings for select to anon, authenticated using (true);
create policy wis_prayer_write on public.prayer_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wis_ramadan_read on public.ramadan_periods for select to anon, authenticated using (true);
create policy wis_ramadan_write on public.ramadan_periods for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wis_jumuah_read on public.jumuah_seasons for select to anon, authenticated using (true);
create policy wis_jumuah_write on public.jumuah_seasons for all to authenticated using (public.is_admin()) with check (public.is_admin());


-- Posts and events: visitors see published ones only; admins see everything
create policy wis_posts_read on public.posts for select to anon, authenticated using (status = 'published' or public.is_admin());
create policy wis_posts_write on public.posts for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy wis_events_read on public.events for select to anon, authenticated using (status in ('published', 'cancelled') or public.is_admin());
create policy wis_events_write on public.events for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Members: only the server adds them (after a payment is checked). Visitors cannot read or write this table directly.
create policy wis_members_admin on public.members for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Contact messages: only the server saves them (the contact form's server code); admins manage them
create policy wis_contacts_admin on public.contacts for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Donations: only the server adds them (from Stripe's signed message); only admins may see or change them
create policy wis_donations_admin on public.donations for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Newsletter sign-ups: addresses are added through the subscribe_email() function (no direct writes); only admins may see or change the list
create policy wis_subscribers_admin on public.subscribers for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ============ 4. Photo storage ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists wis_photos_read on storage.objects;
drop policy if exists wis_photos_insert on storage.objects;
drop policy if exists wis_photos_update on storage.objects;
drop policy if exists wis_photos_delete on storage.objects;
create policy wis_photos_read on storage.objects for select using (bucket_id = 'photos');
create policy wis_photos_insert on storage.objects for insert to authenticated with check (bucket_id = 'photos' and public.is_admin());
create policy wis_photos_update on storage.objects for update to authenticated using (bucket_id = 'photos' and public.is_admin());
create policy wis_photos_delete on storage.objects for delete to authenticated using (bucket_id = 'photos' and public.is_admin());

-- ============ 5. First admin ============
-- Only when there is no admin at all, so running this file again never brings back an admin that was removed.
insert into public.admins (email) select 'warrnambool.is@gmail.com' where not exists (select 1 from public.admins);

-- ============ 6. Starting content (from the current website) ============
insert into public.site_settings (id, phones, email, facebook, banner_on, banner_text)
values (1, array['+61 3 5907 1724', '+61 493 187 858', '+61 408 307 364', '+61 407 975 314'], 'warrnambool.is@gmail.com', '', false, '')
on conflict (id) do nothing;

-- Iqamah times stay hidden on the website until the committee switches them on.
insert into public.prayer_settings (id, rules, show_on_site)
values (1, '{
  "fajr":    {"mode": "offset", "offset": 20, "time": "06:00"},
  "dhuhr":   {"mode": "offset", "offset": 15, "time": "13:15"},
  "asr":     {"mode": "offset", "offset": 15, "time": "16:30"},
  "maghrib": {"mode": "offset", "offset": 5,  "time": "19:00"},
  "isha":    {"mode": "offset", "offset": 15, "time": "20:30"}
}'::jsonb, false)
on conflict (id) do nothing;

-- One season, all year, 12:30 PM (what the website shows today). The committee can split it into seasons.
insert into public.jumuah_seasons (name, start_month, start_day, end_month, end_day, jumuah_time)
select 'All year', 1, 1, 12, 31, '12:30'
where not exists (select 1 from public.jumuah_seasons);

insert into public.posts (title, slug, excerpt, body, post_date, status, pinned) values
  ($wis$WIS is now a registered charity with the ACNC, Alhamdulillah$wis$, $wis$wis-registered-charity-acnc$wis$, $wis$On behalf of the Warrnambool Islamic Society (WIS) and its committee, I am pleased to share some positive news with our brothers and sisters in the community...$wis$, $wis$<p>On behalf of the Warrnambool Islamic Society (WIS) and its committee, I am pleased to share some positive news with our brothers and sisters in the community. WIS has now been successfully registered with the Australian Charities and Not-for-profits Commission (ACNC). This means that we are officially recognised as a registered charitable not-for-profit organisation.</p><p>We are currently in the process of obtaining planning permission from the local city council. Due to an objection raised by a neighbouring business, the matter has been referred to the Victorian Civil and Administrative Tribunal (VCAT) for determination. As a result, the planning approval process will now proceed through VCAT.</p><p>Once this matter is resolved, we look forward to moving ahead with the next phase of the renovation so that we can establish a fit-for-purpose facility to support the ongoing charitable, educational, and community activities of our society.</p><p>We kindly ask for your ongoing prayers and support, including donations where possible. May Allah reward you for your efforts. JazakAllah Khairan.</p><p>Dr Rashid Mahmood, President, Warrnambool Islamic Society</p>$wis$, '2026-03-31', 'published', true),
  ($wis$ANZAC Day 2025$wis$, $wis$anzac-day-2025$wis$, $wis$The Warrnambool Islamic Society was honoured to attend the ANZAC Day commemorations.$wis$, $wis$<p>The Warrnambool Islamic Society was honoured to attend the ANZAC Day commemorations.</p>$wis$, '2025-04-26', 'published', false),
  ($wis$Special Ramadan sermon with Imam Muhammad Edwars$wis$, $wis$special-ramadan-sermon-2025$wis$, $wis$Date: 1 March 2025. Time: 6:30 PM, at Warrnambool Musalah.$wis$, $wis$<p>Date: 1 March 2025. Time: 6:30 PM, at Warrnambool Musalah.</p><p>The Warrnambool Islamic Society is honoured to welcome Imam Muhammad Edwars from Melbourne for a special Ramadan-themed sermon. The evening will include Quran recitation, a talk on Ramadan in Australia, a Q&amp;A session, and Maghrib prayer, iftar dinner, Isha and Taraweeh prayers.</p><p>Please bring some food to share, preferably divided into two portions: one for brothers and one for sisters.</p>$wis$, '2025-02-25', 'published', false),
  ($wis$Annual General Meeting 2024$wis$, $wis$annual-general-meeting-2024$wis$, $wis$The AGM has been brought forward to Friday 28 June at Isha time, instead of Sunday 30 June, due to non-availability of members. The Eid lunch has been postpo...$wis$, $wis$<p>The AGM has been brought forward to Friday 28 June at Isha time, instead of Sunday 30 June, due to non-availability of members. The Eid lunch has been postponed and a new date will be announced.</p>$wis$, '2024-06-25', 'published', false),
  ($wis$Eid-ul-Azha 2024$wis$, $wis$eid-ul-azha-2024$wis$, $wis$The Board of Imams of Australia has announced Eid-ul-Azha on Sunday 16 June 2024. Eid prayer will be at 8:30 AM sharp at the Musallah, followed by the Khutbah.$wis$, $wis$<p>The Board of Imams of Australia has announced Eid-ul-Azha on Sunday 16 June 2024. Eid prayer will be at 8:30 AM sharp at the Musallah, followed by the Khutbah.</p><p>There is no parking at the Musallah; please park outside on the green or along the road, and maintain the sanctity of the Musallah at all times.</p><p>Notice of AGM and Eid lunch: the AGM will be held at 12 PM on Sunday 30 June 2024, followed by Dhuhr prayer and Eid lunch. Nominations are sought for office bearers (president, general secretary and treasurer).</p>$wis$, '2024-06-11', 'published', false),
  ($wis$Jumu'ah time$wis$, $wis$jumuah-time$wis$, $wis$The Jumu'ah time has been fixed to 12:30 PM (during the spring). We look forward to seeing all of our brothers and sisters in attendance. JazakAllah.$wis$, $wis$<p>The Jumu'ah time has been fixed to 12:30 PM (during the spring). We look forward to seeing all of our brothers and sisters in attendance. JazakAllah.</p>$wis$, '2024-04-30', 'published', false),
  ($wis$Ramadan Iftar Programme, 16-03-2024$wis$, $wis$ramadan-iftar-programme-2024$wis$, $wis$Join us for the community iftar at the Musallah. Please bring food to share.$wis$, $wis$<p>Join us for the community iftar at the Musallah. Please bring food to share.</p>$wis$, '2024-03-16', 'published', false),
  ($wis$Ramadhan programme 1445H / 2024$wis$, $wis$ramadhan-2024$wis$, $wis$The Musallah opens for Isha followed by Taraweeh each night from Monday 11 March 2024, with the first day of fasting on 12 March 2024 as announced by the Aus...$wis$, $wis$<p>The Musallah opens for Isha followed by Taraweeh each night from Monday 11 March 2024, with the first day of fasting on 12 March 2024 as announced by the Australian National Imams Council.</p><p>We plan to have iftar together every Saturday at the Musallah, followed by Maghrib, Isha and Taraweeh, and to open the Musallah for Fajr every Saturday. Please bring food to share.</p>$wis$, '2024-03-11', 'published', false),
  ($wis$Warrnambool, a place with extreme beauty and nature$wis$, $wis$warrnambool-beauty-and-nature$wis$, $wis$A look at the natural beauty of the Warrnambool region that our community calls home.$wis$, $wis$<p>A look at the natural beauty of the Warrnambool region that our community calls home.</p>$wis$, '2023-11-07', 'published', false)
on conflict (slug) do nothing;

insert into public.team_members (name, role, sort_order)
select v.name, v.role, v.sort_order from (values
  ($wis$Mr. Manzoor Khanyari$wis$, $wis$Honorary Chairman$wis$, 10),
  ($wis$Dr. Rashid Mahmood$wis$, $wis$President$wis$, 20),
  ($wis$Mr. Mohammad Shamim$wis$, $wis$Vice Presidents$wis$, 30),
  ($wis$Mr. Iqbal Wahyudi$wis$, $wis$Vice Presidents$wis$, 40),
  ($wis$Mr. Mohammad Fawad$wis$, $wis$General Secretaries$wis$, 50),
  ($wis$Mr. Mohammed Zaid Fuzlul Haq$wis$, $wis$General Secretaries$wis$, 60),
  ($wis$Mr. Jawaid Hakimi$wis$, $wis$Treasurer$wis$, 70),
  ($wis$Dr. Sheeraz Ahmed$wis$, $wis$Information Secretary$wis$, 80),
  ($wis$Mr. Syed Usama Shahid Zaidi$wis$, $wis$IT and Website Support$wis$, 90)
) as v(name, role, sort_order)
where not exists (select 1 from public.team_members);

-- The questions the website already showed, so nothing changes until an admin edits them.
insert into public.faqs (page, question, answer, sort_order)
select v.page, v.question, v.answer, v.sort_order from (values
  ('home', $wis$When is Jumu'ah?$wis$, $wis$Jumu'ah is every Friday. The time can change by season, so check the prayer times page.$wis$, 10),
  ('home', $wis$How can I donate?$wis$, $wis$Use the donate page. Online card donations are being set up; until then contact the committee for bank details.$wis$, 20),
  ('home', $wis$Is WIS a registered charity?$wis$, $wis$Yes. Warrnambool Islamic Society is registered with the Australian Charities and Not-for-profits Commission (ACNC).$wis$, 30),
  ('home', $wis$How do I become a member?$wis$, $wis$Visit the membership page or contact the committee and we will help you register.$wis$, 40),
  ('home', $wis$Who can attend?$wis$, $wis$Everyone. We welcome people of all backgrounds to visit and show their support.$wis$, 50),
  ('donate', $wis$How is my donation processed?$wis$, $wis$Payments are processed securely by Stripe. Your card details are entered in a Stripe-hosted field and never reach our servers.$wis$, 10),
  ('donate', $wis$Are there any fees?$wis$, $wis$Stripe charges the society its standard processing fee on each payment. We add no extra fees on top.$wis$, 20),
  ('donate', $wis$Is this donation tax-deductible?$wis$, $wis$The society is registered with the ACNC. Please contact the committee to confirm whether a tax-deductible receipt is available for your gift.$wis$, 30),
  ('donate', $wis$Will I receive a receipt?$wis$, $wis$Enter your email and Stripe sends a payment receipt when receipts are enabled on the society's account. You can also contact us to confirm your gift.$wis$, 40),
  ('donate', $wis$Can I cancel a monthly donation?$wis$, $wis$Yes. Contact us at any time and we will cancel it for you.$wis$, 50)
) as v(page, question, answer, sort_order)
where not exists (select 1 from public.faqs);

-- Start every current admin with "everything so far has been seen", so old history does not show as new.
insert into public.admin_seen (email, section)
select a.email, s.section
from public.admins a
cross join (values ('messages'), ('members'), ('donations'), ('admins')) as s(section)
on conflict do nothing;
