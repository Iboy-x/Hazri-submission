-- ===========================================================================
-- Haziri — Supabase schema
-- Run this in the Supabase SQL editor (Project -> SQL -> New query) before
-- pointing the app at a real Supabase project.
--
-- Design notes:
--   * Row Level Security is enabled on every table.
--   * Organizers only ever see data for organizations they belong to.
--   * The public can read PUBLISHED events + their forms, and can register
--     ONLY through the register_for_event() function (SECURITY DEFINER), which
--     enforces duplicate + capacity rules and issues the ticket server-side.
--   * Ticket lookup and check-in also go through SECURITY DEFINER functions so
--     tickets can't be enumerated and check-ins are duplicate-safe at the DB
--     level (unique constraint on check_ins.ticket_id).
--   * The service_role key is never needed on the client.
-- ===========================================================================

create extension if not exists pgcrypto;

-- --------------------------------------------------------------------------
-- Tables
-- --------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  organization_type text not null default 'Other',
  logo_url text,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'Staff' check (role in ('Owner', 'Admin', 'Staff')),
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  slug text not null unique,
  description text not null default '',
  cover_image_url text,
  category text not null default 'Other',
  event_type text not null default 'Physical' check (event_type in ('Physical', 'Online', 'Hybrid')),
  start_datetime timestamptz not null,
  end_datetime timestamptz not null,
  timezone text not null default 'Asia/Karachi',
  venue_name text not null default '',
  venue_address text not null default '',
  registration_start timestamptz,
  registration_deadline timestamptz,
  capacity integer not null default 0,
  allow_waitlist boolean not null default true,
  require_email boolean not null default true,
  status text not null default 'Draft' check (status in ('Draft', 'Published', 'Completed')),
  tags text[] not null default '{}',
  organizer_label text not null default '',
  created_by uuid not null references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.registration_forms (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique references public.events (id) on delete cascade,
  form_schema jsonb not null default '{"fields":[]}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  participant_name text not null,
  participant_email text not null,
  participant_phone text not null default '',
  form_responses jsonb not null default '{}'::jsonb,
  registration_status text not null default 'Registered' check (registration_status in ('Registered', 'Cancelled', 'Waitlisted')),
  registered_at timestamptz not null default now()
);

-- One active registration per (event, email). Cancelled rows don't block re-reg.
create unique index if not exists registrations_active_email_uidx
  on public.registrations (event_id, lower(participant_email))
  where registration_status <> 'Cancelled';

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null unique references public.registrations (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  ticket_code text not null unique,
  verification_token text not null unique,
  status text not null default 'Valid' check (status in ('Valid', 'Cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.check_ins (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null unique references public.tickets (id) on delete cascade, -- one check-in per ticket
  event_id uuid not null references public.events (id) on delete cascade,
  checked_in_by uuid references auth.users (id) on delete set null,
  checked_in_by_name text not null default 'Staff',
  checked_in_at timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- Indexes
-- --------------------------------------------------------------------------
create index if not exists events_org_idx on public.events (organization_id);
create index if not exists events_status_idx on public.events (status);
create index if not exists registrations_event_idx on public.registrations (event_id);
create index if not exists registrations_email_idx on public.registrations (lower(participant_email));
create index if not exists registrations_status_idx on public.registrations (registration_status);
create index if not exists tickets_event_idx on public.tickets (event_id);
create index if not exists tickets_code_idx on public.tickets (ticket_code);
create index if not exists tickets_token_idx on public.tickets (verification_token);
create index if not exists check_ins_event_idx on public.check_ins (event_id);

-- --------------------------------------------------------------------------
-- Helper: is the current user a member of an organization?
-- --------------------------------------------------------------------------
create or replace function public.is_org_member(p_org uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.organization_members m
    where m.organization_id = p_org and m.user_id = auth.uid()
  ) or exists (
    select 1 from public.organizations o
    where o.id = p_org and o.owner_id = auth.uid()
  );
$$;

create or replace function public.is_event_manager(p_event uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_org_member((select organization_id from public.events where id = p_event));
$$;

-- --------------------------------------------------------------------------
-- Row Level Security
-- --------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.events enable row level security;
alter table public.registration_forms enable row level security;
alter table public.registrations enable row level security;
alter table public.tickets enable row level security;
alter table public.check_ins enable row level security;

-- profiles: owner-only
drop policy if exists profiles_self on public.profiles;
create policy profiles_self on public.profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

-- organizations
drop policy if exists orgs_read on public.organizations;
create policy orgs_read on public.organizations
  for select using (public.is_org_member(id));
drop policy if exists orgs_insert on public.organizations;
create policy orgs_insert on public.organizations
  for insert with check (owner_id = auth.uid());
drop policy if exists orgs_update on public.organizations;
create policy orgs_update on public.organizations
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- organization_members
drop policy if exists members_read on public.organization_members;
create policy members_read on public.organization_members
  for select using (public.is_org_member(organization_id));
drop policy if exists members_write on public.organization_members;
create policy members_write on public.organization_members
  for all using (
    exists (select 1 from public.organizations o where o.id = organization_id and o.owner_id = auth.uid())
  ) with check (
    exists (select 1 from public.organizations o where o.id = organization_id and o.owner_id = auth.uid())
  );

-- events: public can read Published; members read/manage their org's events
drop policy if exists events_public_read on public.events;
create policy events_public_read on public.events
  for select using (status = 'Published' or public.is_org_member(organization_id));
drop policy if exists events_manage on public.events;
create policy events_manage on public.events
  for all using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

-- registration_forms: public read for published events; members manage
drop policy if exists forms_read on public.registration_forms;
create policy forms_read on public.registration_forms
  for select using (
    exists (select 1 from public.events e where e.id = event_id and (e.status = 'Published' or public.is_org_member(e.organization_id)))
  );
drop policy if exists forms_manage on public.registration_forms;
create policy forms_manage on public.registration_forms
  for all using (public.is_event_manager(event_id))
  with check (public.is_event_manager(event_id));

-- registrations: members read/manage. Public inserts go through RPC only.
drop policy if exists regs_read on public.registrations;
create policy regs_read on public.registrations
  for select using (public.is_event_manager(event_id));
drop policy if exists regs_manage on public.registrations;
create policy regs_manage on public.registrations
  for update using (public.is_event_manager(event_id))
  with check (public.is_event_manager(event_id));

-- tickets: members read. Public lookup via RPC only.
drop policy if exists tickets_read on public.tickets;
create policy tickets_read on public.tickets
  for select using (public.is_event_manager(event_id));

-- check_ins: members read. Writes via RPC only.
drop policy if exists checkins_read on public.check_ins;
create policy checkins_read on public.check_ins
  for select using (public.is_event_manager(event_id));

-- --------------------------------------------------------------------------
-- Ticket code / token generators
-- --------------------------------------------------------------------------
create or replace function public.gen_ticket_code()
returns text language sql volatile as $$
  select 'HZR-' ||
    upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 4)) || '-' ||
    upper(substr(encode(gen_random_bytes(4), 'hex'), 1, 4));
$$;

-- --------------------------------------------------------------------------
-- RPC: create_event_with_form
-- --------------------------------------------------------------------------
create or replace function public.create_event_with_form(
  p_organization_id uuid,
  p_payload jsonb,
  p_form_schema jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event_id uuid;
  v_slug text;
  v_base text;
  v_n int := 1;
begin
  if not public.is_org_member(p_organization_id) then
    raise exception 'NOT_AUTHORIZED';
  end if;

  v_base := regexp_replace(lower(coalesce(p_payload->>'name','event')), '[^a-z0-9]+', '-', 'g');
  v_base := trim(both '-' from v_base);
  if v_base = '' then v_base := 'event'; end if;
  v_slug := v_base;
  while exists (select 1 from public.events where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;

  insert into public.events (
    organization_id, name, slug, description, cover_image_url, category, event_type,
    start_datetime, end_datetime, timezone, venue_name, venue_address,
    registration_start, registration_deadline, capacity, allow_waitlist, require_email,
    status, tags, organizer_label, created_by
  ) values (
    p_organization_id,
    p_payload->>'name',
    v_slug,
    coalesce(p_payload->>'description',''),
    p_payload->>'cover_image_url',
    coalesce(p_payload->>'category','Other'),
    coalesce(p_payload->>'event_type','Physical'),
    (p_payload->>'start_datetime')::timestamptz,
    (p_payload->>'end_datetime')::timestamptz,
    coalesce(p_payload->>'timezone','Asia/Karachi'),
    coalesce(p_payload->>'venue_name',''),
    coalesce(p_payload->>'venue_address',''),
    nullif(p_payload->>'registration_start','')::timestamptz,
    nullif(p_payload->>'registration_deadline','')::timestamptz,
    coalesce((p_payload->>'capacity')::int, 0),
    coalesce((p_payload->>'allow_waitlist')::boolean, true),
    coalesce((p_payload->>'require_email')::boolean, true),
    coalesce(p_payload->>'status','Draft'),
    coalesce((select array_agg(value) from jsonb_array_elements_text(p_payload->'tags')), '{}'),
    coalesce(p_payload->>'organizer_label',''),
    auth.uid()
  ) returning id into v_event_id;

  insert into public.registration_forms (event_id, form_schema)
  values (v_event_id, coalesce(p_form_schema, '{"fields":[]}'::jsonb));

  return jsonb_build_object('event_id', v_event_id, 'slug', v_slug);
end;
$$;

-- --------------------------------------------------------------------------
-- RPC: register_for_event  (public; enforces duplicate + capacity rules)
-- --------------------------------------------------------------------------
create or replace function public.register_for_event(
  p_event_id uuid,
  p_name text,
  p_email text,
  p_phone text,
  p_responses jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_event public.events;
  v_active int;
  v_status text := 'Registered';
  v_reg public.registrations;
  v_ticket public.tickets;
  v_code text;
begin
  select * into v_event from public.events where id = p_event_id;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if v_event.status <> 'Published' then raise exception 'EVENT_NOT_OPEN'; end if;

  if exists (
    select 1 from public.registrations
    where event_id = p_event_id
      and lower(participant_email) = lower(p_email)
      and registration_status <> 'Cancelled'
  ) then
    raise exception 'DUPLICATE_REGISTRATION';
  end if;

  select count(*) into v_active from public.registrations
    where event_id = p_event_id and registration_status = 'Registered';

  if v_active >= v_event.capacity then
    if v_event.allow_waitlist then
      v_status := 'Waitlisted';
    else
      raise exception 'EVENT_FULL';
    end if;
  end if;

  insert into public.registrations (event_id, participant_name, participant_email, participant_phone, form_responses, registration_status)
  values (p_event_id, p_name, p_email, coalesce(p_phone,''), coalesce(p_responses,'{}'::jsonb), v_status)
  returning * into v_reg;

  loop
    v_code := public.gen_ticket_code();
    exit when not exists (select 1 from public.tickets where ticket_code = v_code);
  end loop;

  insert into public.tickets (registration_id, event_id, ticket_code, verification_token, status)
  values (v_reg.id, p_event_id, v_code, encode(gen_random_bytes(20), 'hex'), 'Valid')
  returning * into v_ticket;

  return jsonb_build_object('registration', to_jsonb(v_reg), 'ticket', to_jsonb(v_ticket));
end;
$$;

-- --------------------------------------------------------------------------
-- RPC: get_ticket_by_token  (public; opaque token is the only key)
-- --------------------------------------------------------------------------
create or replace function public.get_ticket_by_token(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ticket public.tickets;
  v_reg public.registrations;
  v_event public.events;
  v_ci public.check_ins;
begin
  select * into v_ticket from public.tickets where verification_token = p_token;
  if not found then return null; end if;
  select * into v_reg from public.registrations where id = v_ticket.registration_id;
  select * into v_event from public.events where id = v_ticket.event_id;
  select * into v_ci from public.check_ins where ticket_id = v_ticket.id;
  return jsonb_build_object(
    'ticket', to_jsonb(v_ticket),
    'registration', to_jsonb(v_reg),
    'event', to_jsonb(v_event),
    'check_in', case when v_ci.id is null then null else to_jsonb(v_ci) end
  );
end;
$$;

-- --------------------------------------------------------------------------
-- RPC: confirm_check_in  (organizer; duplicate-safe)
-- --------------------------------------------------------------------------
create or replace function public.confirm_check_in(
  p_ticket_id uuid,
  p_event_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ticket public.tickets;
  v_ci public.check_ins;
  v_name text := 'Staff';
begin
  select * into v_ticket from public.tickets where id = p_ticket_id;
  if not found then return jsonb_build_object('outcome', 'invalid'); end if;
  if not public.is_event_manager(v_ticket.event_id) then raise exception 'NOT_AUTHORIZED'; end if;
  if v_ticket.event_id <> p_event_id then return jsonb_build_object('outcome', 'wrong_event'); end if;
  if v_ticket.status = 'Cancelled' then return jsonb_build_object('outcome', 'cancelled'); end if;

  select full_name into v_name from public.profiles where id = auth.uid();

  begin
    insert into public.check_ins (ticket_id, event_id, checked_in_by, checked_in_by_name)
    values (p_ticket_id, p_event_id, auth.uid(), coalesce(v_name, 'Staff'))
    returning * into v_ci;
  exception when unique_violation then
    select * into v_ci from public.check_ins where ticket_id = p_ticket_id;
    return jsonb_build_object('outcome', 'already_checked_in', 'check_in', to_jsonb(v_ci));
  end;

  return jsonb_build_object('outcome', 'valid', 'check_in', to_jsonb(v_ci));
end;
$$;

-- --------------------------------------------------------------------------
-- Auto-create a profile row when a new auth user signs up.
-- --------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.raw_user_meta_data->>'avatar_url')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- --------------------------------------------------------------------------
-- RPC: complete_org_setup
-- --------------------------------------------------------------------------
create or replace function public.complete_org_setup(
  p_full_name text,
  p_org_name text,
  p_org_type text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_org public.organizations;
  v_base text;
  v_slug text;
begin
  if v_user is null then
    raise exception 'NOT_AUTHENTICATED';
  end if;
  if btrim(p_full_name) = '' or btrim(p_org_name) = '' then
    raise exception 'REQUIRED_FIELDS';
  end if;

  insert into public.profiles (id, full_name)
  values (v_user, btrim(p_full_name))
  on conflict (id) do update set full_name = excluded.full_name;

  v_base := regexp_replace(lower(p_org_name), '[^a-z0-9]+', '-', 'g');
  v_base := trim(both '-' from v_base);
  if v_base = '' then v_base := 'organization'; end if;
  v_slug := v_base;

  while exists (select 1 from public.organizations where slug = v_slug) loop
    v_slug := v_base || '-' || substr(gen_random_uuid()::text, 1, 6);
  end loop;

  insert into public.organizations (
    name,
    slug,
    organization_type,
    owner_id
  ) values (
    btrim(p_org_name),
    v_slug,
    p_org_type,
    v_user
  )
  on conflict do nothing
  returning * into v_org;

  if v_org.id is null then
    select * into v_org
    from public.organizations
    where owner_id = v_user
    order by created_at
    limit 1;
  else
    insert into public.organization_members (organization_id, user_id, role)
    values (v_org.id, v_user, 'Owner')
    on conflict (organization_id, user_id) do update set role = 'Owner';
  end if;

  return to_jsonb(v_org);
end;
$$;

-- Explicit PostgREST table access. RLS still controls row visibility.
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.organizations, public.organization_members,
  public.events, public.registration_forms, public.registrations,
  public.tickets, public.check_ins to authenticated;
grant insert, update on public.profiles, public.organizations,
  public.organization_members to authenticated;
grant delete on public.organizations, public.organization_members to authenticated;

-- Grant execute on public RPCs to anon + authenticated roles.
grant execute on function public.register_for_event(uuid, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.get_ticket_by_token(text) to anon, authenticated;
grant execute on function public.confirm_check_in(uuid, uuid) to authenticated;
grant execute on function public.create_event_with_form(uuid, jsonb, jsonb) to authenticated;
grant execute on function public.complete_org_setup(text, text, text) to authenticated;
