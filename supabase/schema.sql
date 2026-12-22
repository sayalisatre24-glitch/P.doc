-- P.doc Supabase Schema & Row Level Security (RLS) Policies
-- Run in your Supabase SQL Editor when connecting a live project.

-- 1. Private storage bucket for user documents
insert into storage.buckets (id, name, public)
values ('vault-documents', 'vault-documents', false)
on conflict (id) do nothing;

-- 2. Documents metadata table
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  file_name text not null,
  file_type text not null,
  mime_type text not null,
  size_bytes bigint not null,
  category text not null,
  description text default '',
  storage_path text not null,
  expiry_date date,
  starred boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.documents enable row level security;

-- 3. Strict per-user RLS policies on public.documents
create policy "Users can view own documents"
  on public.documents for select
  using (auth.uid() = user_id);

create policy "Users can insert own documents"
  on public.documents for insert
  with check (auth.uid() = user_id);

create policy "Users can update own documents"
  on public.documents for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own documents"
  on public.documents for delete
  using (auth.uid() = user_id);

-- 4. Private storage RLS policies (files scoped to <user_id>/...)
create policy "Users can read own vault files"
  on storage.objects for select
  using (
    bucket_id = 'vault-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can upload own vault files"
  on storage.objects for insert
  with check (
    bucket_id = 'vault-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete own vault files"
  on storage.objects for delete
  using (
    bucket_id = 'vault-documents'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
