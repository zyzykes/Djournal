-- Cache table for AI-generated monthly stories.
-- Run this in the Supabase SQL editor after creating your project.
-- Only the Vercel serverless functions (service role key) read or write it.

create table if not exists public.monthly_stories (
  id text primary key,
  year integer not null,
  month integer not null,
  notes_hash text not null,
  story jsonb not null,
  source text not null default 'ai',
  generated_at timestamptz not null default now()
);

alter table public.monthly_stories enable row level security;

-- No public policies on purpose: the table is reachable only through the
-- service role key, which bypasses RLS and never reaches the browser.

-- Ensure the server-side service role can read/write the cache table.
-- (Some projects don't grant table privileges to service_role by default.)
grant select, insert, update on public.monthly_stories to service_role;
