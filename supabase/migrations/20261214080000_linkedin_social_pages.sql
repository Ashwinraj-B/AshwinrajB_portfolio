-- LinkedIn social pages: public posts and owner-approved connection cards.
-- Connection emails and other private contact fields are intentionally not stored.

create table if not exists public.linkedin_posts (
  id uuid primary key default gen_random_uuid(),
  post_url text not null unique,
  commentary text not null default '',
  posted_at timestamptz,
  visibility text not null default '',
  show_on_portfolio boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.linkedin_connections (
  id uuid primary key default gen_random_uuid(),
  profile_url text not null unique,
  first_name text not null default '',
  last_name text not null default '',
  company text not null default '',
  position text not null default '',
  connected_on date,
  show_on_portfolio boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists linkedin_posts_public_date_idx
  on public.linkedin_posts (posted_at desc)
  where show_on_portfolio = true;

create index if not exists linkedin_connections_public_name_idx
  on public.linkedin_connections (last_name, first_name)
  where show_on_portfolio = true;

alter table public.linkedin_posts enable row level security;
alter table public.linkedin_connections enable row level security;

grant select on public.linkedin_posts to anon, authenticated;
grant insert, update, delete on public.linkedin_posts to authenticated;
grant select on public.linkedin_connections to anon, authenticated;
grant insert, update, delete on public.linkedin_connections to authenticated;

drop policy if exists "Public can view published LinkedIn posts" on public.linkedin_posts;
create policy "Public can view published LinkedIn posts"
  on public.linkedin_posts for select
  to anon, authenticated
  using (show_on_portfolio = true);

drop policy if exists "Admins can manage LinkedIn posts" on public.linkedin_posts;
create policy "Admins can manage LinkedIn posts"
  on public.linkedin_posts for all
  to authenticated
  using (private.has_role((select auth.uid()), 'admin'::app_role))
  with check (private.has_role((select auth.uid()), 'admin'::app_role));

drop policy if exists "Public can view approved LinkedIn connections" on public.linkedin_connections;
create policy "Public can view approved LinkedIn connections"
  on public.linkedin_connections for select
  to anon, authenticated
  using (show_on_portfolio = true);

drop policy if exists "Admins can manage LinkedIn connections" on public.linkedin_connections;
create policy "Admins can manage LinkedIn connections"
  on public.linkedin_connections for all
  to authenticated
  using (private.has_role((select auth.uid()), 'admin'::app_role))
  with check (private.has_role((select auth.uid()), 'admin'::app_role));
