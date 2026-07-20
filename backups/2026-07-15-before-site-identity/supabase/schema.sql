-- Enze Garden Notes: run once in Supabase Dashboard > SQL Editor.

create table if not exists public.notes (
  id uuid primary key,
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category text not null check (category in ('life', 'study', 'games', 'anime')),
  slug text not null unique,
  title text not null,
  content jsonb not null,
  plain_text text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.note_assets (
  id uuid primary key,
  note_id uuid not null references public.notes(id) on delete cascade,
  storage_path text not null unique,
  mime_type text not null,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists notes_set_updated_at on public.notes;
create trigger notes_set_updated_at before update on public.notes
for each row execute function public.set_updated_at();

alter table public.notes enable row level security;
alter table public.note_assets enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.notes, public.note_assets to anon, authenticated;
grant insert, update, delete on public.notes, public.note_assets to authenticated;

create policy "published notes are public" on public.notes
for select to anon, authenticated using (status = 'published');

create policy "authors read their own notes" on public.notes
for select to authenticated using (author_id = auth.uid());

create policy "authors create their own notes" on public.notes
for insert to authenticated with check (author_id = auth.uid());

create policy "authors update their own notes" on public.notes
for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());

create policy "authors delete their own notes" on public.notes
for delete to authenticated using (author_id = auth.uid());

create policy "public reads published note media" on public.note_assets
for select to anon, authenticated using (
  exists (select 1 from public.notes where notes.id = note_assets.note_id and notes.status = 'published')
);

create policy "authors manage their own note media" on public.note_assets
for all to authenticated using (
  exists (select 1 from public.notes where notes.id = note_assets.note_id and notes.author_id = auth.uid())
) with check (
  exists (select 1 from public.notes where notes.id = note_assets.note_id and notes.author_id = auth.uid())
);

insert into storage.buckets (id, name, public)
values ('note-assets', 'note-assets', false)
on conflict (id) do nothing;

create policy "published note files are readable" on storage.objects
for select to anon, authenticated using (
  bucket_id = 'note-assets' and exists (
    select 1 from public.note_assets assets
    join public.notes on notes.id = assets.note_id
    where assets.storage_path = name and notes.status = 'published'
  )
);

create policy "authors read their own note files" on storage.objects
for select to authenticated using (bucket_id = 'note-assets' and owner_id = auth.uid()::text);

create policy "authors upload note files" on storage.objects
for insert to authenticated with check (bucket_id = 'note-assets');

create policy "authors update their own note files" on storage.objects
for update to authenticated using (bucket_id = 'note-assets' and owner_id = auth.uid()::text);

create policy "authors delete their own note files" on storage.objects
for delete to authenticated using (bucket_id = 'note-assets' and owner_id = auth.uid()::text);
