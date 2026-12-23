-- ============================================================================
-- MemiCut / Memi Motion — Discord bug inbox setup (run once in Supabase SQL Editor)
-- ============================================================================
-- What this does:
--   1. Creates public.bug_reports (app bug reports; insert allowed for the app,
--      read/update only for admins via existing public.is_admin()).
--   2. Creates public.app_private_config (RLS enabled, no public policies) and
--      stores the Discord #memicut-bugs webhook URL there. The URL is NEVER in
--      the app/client/repo.
--   3. Creates public storage bucket 'bug-attachments' (public read, insert-only
--      uploads under bugs/ with 10 MB limit) for screenshots / short recordings.
--   4. Adds a Postgres trigger that posts every new bug report to Discord via
--      pg_net (net.http_post) — no Edge Function or extra server needed.
--
-- HOW TO RUN (2 short queries):
--   STEP 1: Copy this ENTIRE file as-is and press Run in Supabase SQL Editor.
--           It creates the tables, bucket and trigger (webhook starts empty).
--   STEP 2: In a NEW query run this one line after replacing the URL with your
--           #memicut-bugs Discord webhook URL:
--             update public.app_private_config set bug_webhook = 'YOUR_BUGS_WEBHOOK_URL' where id = 1;
--   The webhook URL stays only inside your Supabase database (never in this repo/app).
-- ============================================================================

create extension if not exists pg_net;

-- 1) Bug reports table --------------------------------------------------------
create table if not exists public.bug_reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  description text not null check (char_length(description) between 1 and 2000),
  app text not null default 'MemiCut Lite',
  version text not null default '',
  platform text not null default '',
  attachment_url text,
  attachment_type text,
  report jsonb not null default '{}'::jsonb,
  status text not null default 'new' check (status in ('new', 'triaged', 'fixed', 'wontfix'))
);
create index if not exists bug_reports_created_idx on public.bug_reports (created_at desc);
alter table public.bug_reports enable row level security;

-- Table privileges (RLS policies below decide which rows are allowed)
grant usage on schema public to anon, authenticated;
grant insert on public.bug_reports to anon, authenticated;
grant select, update, delete on public.bug_reports to authenticated;

drop policy if exists "bug_reports_insert_public" on public.bug_reports;
create policy "bug_reports_insert_public" on public.bug_reports
  for insert to anon, authenticated
  with check (char_length(description) between 1 and 2000 and char_length(app) <= 80 and char_length(version) <= 40);

drop policy if exists "bug_reports_admin_read" on public.bug_reports;
create policy "bug_reports_admin_read" on public.bug_reports
  for select to authenticated
  using (public.is_admin());

drop policy if exists "bug_reports_admin_update" on public.bug_reports;
create policy "bug_reports_admin_update" on public.bug_reports
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "bug_reports_admin_delete" on public.bug_reports;
create policy "bug_reports_admin_delete" on public.bug_reports
  for delete to authenticated
  using (public.is_admin());

-- 2) Private webhook config ---------------------------------------------------
create table if not exists public.app_private_config (
  id int primary key default 1 check (id = 1),
  bug_webhook text not null default ''
);
alter table public.app_private_config enable row level security;
-- No RLS policies: clients cannot read this table. Only the SECURITY DEFINER
-- trigger function below (and Supabase service role) can read it.
revoke all on public.app_private_config from anon, authenticated;

insert into public.app_private_config (id, bug_webhook)
values (1, '')
on conflict (id) do nothing;

-- 3) Attachment storage bucket ------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'bug-attachments', 'bug-attachments', true, 10485760,
  array['image/png','image/jpeg','image/webp','video/mp4','video/webm']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 10485760,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "bug_attachments_insert_public" on storage.objects;
create policy "bug_attachments_insert_public" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'bug-attachments' and (storage.foldername(name))[1] = 'bugs');

-- 4) Discord relay trigger ----------------------------------------------------
create or replace function public.notify_discord_bug()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  wh text;
  fields jsonb;
  embed jsonb;
begin
  select bug_webhook into wh from public.app_private_config where id = 1;
  if wh is null or wh not like 'https://discord.com/api/webhooks/%' then
    return new;
  end if;

  fields := jsonb_build_array(
    jsonb_build_object('name', 'App', 'value', coalesce(new.app, '?') || ' v' || coalesce(new.version, '?'), 'inline', true),
    jsonb_build_object('name', 'Report ID', 'value', new.id::text, 'inline', true),
    jsonb_build_object('name', 'Platform', 'value', left(coalesce(new.platform, '?'), 200), 'inline', false)
  );
  if new.attachment_url is not null and new.attachment_url <> '' then
    fields := fields || jsonb_build_array(
      jsonb_build_object('name', 'Attachment', 'value', left(new.attachment_url, 1000), 'inline', false)
    );
  end if;

  embed := jsonb_build_object(
    'title', 'New bug report — ' || coalesce(new.app, 'MemiCut') || ' v' || coalesce(new.version, '?'),
    'description', left(new.description, 1800),
    'color', 15548997,
    'fields', fields,
    'footer', jsonb_build_object('text', 'MemiCut Bugs · ' || to_char(new.created_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI') || ' UTC')
  );
  if new.attachment_type like 'image/%' and new.attachment_url is not null and new.attachment_url <> '' then
    embed := embed || jsonb_build_object('image', jsonb_build_object('url', new.attachment_url));
  end if;

  perform net.http_post(
    url := wh,
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object(
      'username', 'MemiCut Bugs',
      'allowed_mentions', jsonb_build_object('parse', jsonb_build_array()),
      'embeds', jsonb_build_array(embed)
    )
  );
  return new;
end;
$$;

revoke all on function public.notify_discord_bug() from public;

drop trigger if exists bug_reports_discord on public.bug_reports;
create trigger bug_reports_discord
  after insert on public.bug_reports
  for each row execute function public.notify_discord_bug();

-- Done. Test from the app: Settings/About → Troubleshooting → Create bug report
-- → Send to MemiCut Bugs. It should appear in #memicut-bugs within seconds.
