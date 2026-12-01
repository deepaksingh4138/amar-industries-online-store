-- Amar Industries authentication foundation
-- Apply in Supabase SQL Editor or via Supabase CLI.
-- Admin is NEVER assignable from public signup metadata.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  company_name text not null default '',
  phone text not null default '',
  role text not null default 'customer'
    check (role in ('admin', 'dealer', 'customer')),
  approval_status text not null default 'active'
    check (approval_status in ('pending', 'active', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_type text;
begin
  requested_type := coalesce(new.raw_user_meta_data ->> 'account_type', 'customer');
  if requested_type not in ('customer', 'dealer') then
    requested_type := 'customer';
  end if;

  insert into public.profiles (id, full_name, company_name, phone, role, approval_status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'company_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    requested_type,
    case when requested_type = 'dealer' then 'pending' else 'active' end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and approval_status = 'active'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Users can read their own profile; admins can read all profiles.
drop policy if exists "Read own profile or admin" on public.profiles;
create policy "Read own profile or admin"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

-- Do not grant users general UPDATE access to role or approval columns.
revoke update on public.profiles from anon, authenticated;
grant update (full_name, company_name, phone) on public.profiles to authenticated;

drop policy if exists "Update own contact fields" on public.profiles;
create policy "Update own contact fields"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Only an active administrator can approve/reject a dealer. The function
-- changes approval_status only and cannot promote a user to admin.
create or replace function public.set_dealer_approval(target_user_id uuid, approve boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required';
  end if;

  update public.profiles
  set approval_status = case when approve then 'active' else 'rejected' end,
      updated_at = now()
  where id = target_user_id and role = 'dealer';

  if not found then
    raise exception 'Dealer account not found';
  end if;
end;
$$;

revoke all on function public.set_dealer_approval(uuid, boolean) from public;
grant execute on function public.set_dealer_approval(uuid, boolean) to authenticated;

grant select on public.profiles to authenticated;

-- Bootstrap the first administrator manually after registering that user.
-- Replace the email below with the verified administrator email and run
-- this statement in the Supabase SQL Editor (never expose service-role keys).
-- update public.profiles p
-- set role = 'admin', approval_status = 'active'
-- from auth.users u
-- where p.id = u.id and lower(u.email) = lower('YOUR_ADMIN_EMAIL');
