-- ============================================================
-- SplitFlow — Full Database Schema + RLS Policies
-- Run this in your Supabase SQL editor
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- EXTENSIONS
-- ─────────────────────────────────────────────────────────────
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ─────────────────────────────────────────────────────────────
-- HELPER: Generate user_code like SPL-8K3F92
-- ─────────────────────────────────────────────────────────────
create or replace function generate_user_code()
returns text
language plpgsql
as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code  text := 'SPL-';
  i     int;
begin
  for i in 1..6 loop
    code := code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
  end loop;
  return code;
end;
$$;

-- ─────────────────────────────────────────────────────────────
-- TABLE: profiles
-- ─────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  full_name    text not null default '',
  email        text,
  avatar_url   text,
  user_code    text unique not null default generate_user_code(),
  currency     text not null default 'USD',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Ensure user_code is unique (retry if collision)
create or replace function ensure_unique_user_code()
returns trigger language plpgsql as $$
begin
  while exists (select 1 from public.profiles where user_code = new.user_code and id != new.id) loop
    new.user_code := generate_user_code();
  end loop;
  return new;
end;
$$;

create or replace trigger trg_unique_user_code
  before insert on public.profiles
  for each row execute procedure ensure_unique_user_code();

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email
  );
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Updated_at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- TABLE: friendships
-- ─────────────────────────────────────────────────────────────
create table if not exists public.friendships (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  friend_id   uuid not null references public.profiles(id) on delete cascade,
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'blocked')),
  created_at  timestamptz not null default now(),
  unique(user_id, friend_id)
);

create index if not exists idx_friendships_user on public.friendships(user_id);
create index if not exists idx_friendships_friend on public.friendships(friend_id);

-- ─────────────────────────────────────────────────────────────
-- TABLE: groups
-- ─────────────────────────────────────────────────────────────
create table if not exists public.groups (
  id           uuid primary key default uuid_generate_v4(),
  name         text not null,
  description  text,
  category     text not null default 'other' check (category in ('trip', 'home', 'food', 'other')),
  avatar_url   text,
  created_by   uuid not null references public.profiles(id) on delete cascade,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists idx_groups_created_by on public.groups(created_by);

create or replace trigger groups_updated_at
  before update on public.groups
  for each row execute procedure public.set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- TABLE: group_members
-- ─────────────────────────────────────────────────────────────
create table if not exists public.group_members (
  id          uuid primary key default uuid_generate_v4(),
  group_id    uuid not null references public.groups(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  role        text not null default 'member' check (role in ('admin', 'member')),
  joined_at   timestamptz not null default now(),
  unique(group_id, user_id)
);

create index if not exists idx_group_members_group on public.group_members(group_id);
create index if not exists idx_group_members_user on public.group_members(user_id);

-- ─────────────────────────────────────────────────────────────
-- TABLE: expenses
-- ─────────────────────────────────────────────────────────────
create table if not exists public.expenses (
  id            uuid primary key default uuid_generate_v4(),
  group_id      uuid references public.groups(id) on delete cascade,
  description   text not null,
  amount        numeric(12,2) not null check (amount > 0),
  currency      text not null default 'USD',
  paid_by       uuid not null references public.profiles(id) on delete cascade,
  split_type    text not null default 'equal' check (split_type in ('equal', 'custom', 'percentage', 'shares')),
  receipt_url   text,
  expense_date  date not null default current_date,
  notes         text,
  created_by    uuid not null references public.profiles(id) on delete cascade,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists idx_expenses_group on public.expenses(group_id);
create index if not exists idx_expenses_paid_by on public.expenses(paid_by);
create index if not exists idx_expenses_created_by on public.expenses(created_by);
create index if not exists idx_expenses_date on public.expenses(expense_date desc);

create or replace trigger expenses_updated_at
  before update on public.expenses
  for each row execute procedure public.set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- TABLE: expense_splits
-- ─────────────────────────────────────────────────────────────
create table if not exists public.expense_splits (
  id          uuid primary key default uuid_generate_v4(),
  expense_id  uuid not null references public.expenses(id) on delete cascade,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  amount      numeric(12,2) not null,
  percentage  numeric(5,2),
  shares      int,
  settled     boolean not null default false,
  settled_at  timestamptz,
  created_at  timestamptz not null default now(),
  unique(expense_id, user_id)
);

create index if not exists idx_expense_splits_expense on public.expense_splits(expense_id);
create index if not exists idx_expense_splits_user on public.expense_splits(user_id);

-- ─────────────────────────────────────────────────────────────
-- TABLE: settlements
-- ─────────────────────────────────────────────────────────────
create table if not exists public.settlements (
  id          uuid primary key default uuid_generate_v4(),
  from_user   uuid not null references public.profiles(id) on delete cascade,
  to_user     uuid not null references public.profiles(id) on delete cascade,
  amount      numeric(12,2) not null check (amount > 0),
  currency    text not null default 'USD',
  group_id    uuid references public.groups(id) on delete set null,
  notes       text,
  settled_at  timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

create index if not exists idx_settlements_from on public.settlements(from_user);
create index if not exists idx_settlements_to on public.settlements(to_user);
create index if not exists idx_settlements_group on public.settlements(group_id);

-- ─────────────────────────────────────────────────────────────
-- STORAGE: receipts bucket
-- ─────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipts',
  'receipts',
  false,
  10485760, -- 10MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
on conflict (id) do nothing;

-- ─────────────────────────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ─────────────────────────────────────────────────────────────

alter table public.profiles enable row level security;
alter table public.friendships enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_splits enable row level security;
alter table public.settlements enable row level security;

-- ── profiles ──
-- Anyone authenticated can read basic profile info (for user_code search)
create policy "profiles_read_own_or_by_code"
  on public.profiles for select
  using (auth.uid() = id or auth.uid() is not null);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id);

-- ── friendships ──
create policy "friendships_read_own"
  on public.friendships for select
  using (auth.uid() = user_id or auth.uid() = friend_id);

create policy "friendships_insert_own"
  on public.friendships for insert
  with check (auth.uid() = user_id);

create policy "friendships_update_own"
  on public.friendships for update
  using (auth.uid() = user_id or auth.uid() = friend_id);

create policy "friendships_delete_own"
  on public.friendships for delete
  using (auth.uid() = user_id or auth.uid() = friend_id);

-- ── groups ──
create policy "groups_read_member"
  on public.groups for select
  using (
    created_by = auth.uid() or public.is_group_member(id)
  );

create policy "groups_insert_auth"
  on public.groups for insert
  with check (auth.uid() = created_by);

create policy "groups_update_admin"
  on public.groups for update
  using (
    created_by = auth.uid() or public.is_group_admin(id)
  );

create policy "groups_delete_admin"
  on public.groups for delete
  using (
    created_by = auth.uid() or public.is_group_admin(id)
  );

-- ── group_members ──
-- Helper functions to avoid infinite recursion in RLS
create or replace function public.is_group_member(check_group_id uuid)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.group_members
    where group_id = check_group_id and user_id = auth.uid()
  );
$$;

create or replace function public.is_group_admin(check_group_id uuid)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.group_members
    where group_id = check_group_id and user_id = auth.uid() and role = 'admin'
  );
$$;

create policy "group_members_read_same_group"
  on public.group_members for select
  using (
    user_id = auth.uid() or public.is_group_member(group_id)
  );

create policy "group_members_insert_admin"
  on public.group_members for insert
  with check (
    user_id = auth.uid() or public.is_group_admin(group_id)
  );

create policy "group_members_delete_admin_or_self"
  on public.group_members for delete
  using (
    user_id = auth.uid() or public.is_group_admin(group_id)
  );

-- ── expenses ──
create or replace function public.is_expense_participant(check_expense_id uuid)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.expense_splits
    where expense_id = check_expense_id and user_id = auth.uid()
  );
$$;

create policy "expenses_read_member_or_split"
  on public.expenses for select
  using (
    auth.uid() = paid_by
    or auth.uid() = created_by
    or (group_id is not null and public.is_group_member(group_id))
    or public.is_expense_participant(id)
  );

create policy "expenses_insert_auth"
  on public.expenses for insert
  with check (
    auth.uid() = created_by
    and (group_id is null or public.is_group_member(group_id))
  );

create policy "expenses_update_creator_or_admin"
  on public.expenses for update
  using (
    auth.uid() = created_by
    or auth.uid() = paid_by
    or (group_id is not null and public.is_group_admin(group_id))
  );

create policy "expenses_delete_creator_or_admin"
  on public.expenses for delete
  using (
    auth.uid() = created_by
    or (group_id is not null and public.is_group_admin(group_id))
  );

-- ── expense_splits ──
create or replace function public.is_expense_creator_or_payer(check_expense_id uuid)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.expenses e
    where e.id = check_expense_id and (e.paid_by = auth.uid() or e.created_by = auth.uid())
  );
$$;

create or replace function public.is_expense_group_member(check_expense_id uuid)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.expenses e
    join public.group_members gm on gm.group_id = e.group_id
    where e.id = check_expense_id and gm.user_id = auth.uid()
  );
$$;

create policy "expense_splits_read_involved"
  on public.expense_splits for select
  using (
    auth.uid() = user_id
    or public.is_expense_creator_or_payer(expense_id)
    or public.is_expense_group_member(expense_id)
  );

create policy "expense_splits_insert_expense_creator"
  on public.expense_splits for insert
  with check (
    public.is_expense_creator_or_payer(expense_id)
  );

create policy "expense_splits_update_involved"
  on public.expense_splits for update
  using (
    auth.uid() = user_id
    or public.is_expense_creator_or_payer(expense_id)
  );

create policy "expense_splits_delete_expense_creator"
  on public.expense_splits for delete
  using (
    public.is_expense_creator_or_payer(expense_id)
  );

-- ── settlements ──
create policy "settlements_read_own"
  on public.settlements for select
  using (auth.uid() = from_user or auth.uid() = to_user);

create policy "settlements_insert_from_user"
  on public.settlements for insert
  with check (auth.uid() = from_user);

create policy "settlements_delete_from_user"
  on public.settlements for delete
  using (auth.uid() = from_user);

-- ── storage: receipts ──
create policy "receipts_upload_auth"
  on storage.objects for insert
  with check (bucket_id = 'receipts' and auth.uid() is not null);

create policy "receipts_read_auth"
  on storage.objects for select
  using (bucket_id = 'receipts' and auth.uid() is not null);

create policy "receipts_delete_owner"
  on storage.objects for delete
  using (bucket_id = 'receipts' and auth.uid()::text = (storage.foldername(name))[1]);
