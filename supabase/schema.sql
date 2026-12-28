-- Tabel ruang sinkronisasi Keuangan Pondok Tajalidin.
-- Jalankan sekali di Supabase Dashboard -> SQL Editor -> New query -> Run.

create table if not exists public.sync_rooms (
  code text primary key,
  data text not null,
  rev integer not null default 1,
  updated_by text not null default 'Perangkat',
  updated_at timestamptz not null default now()
);

-- Aktifkan keamanan baris (RLS).
alter table public.sync_rooms enable row level security;

-- Aplikasi statis memakai kunci anon, jadi izin diberikan ke role anon.
-- Rahasia data adalah kode ruang. Jangan pakai tabel ini untuk data rahasia tinggi.
drop policy if exists "sync_rooms anon select" on public.sync_rooms;
create policy "sync_rooms anon select" on public.sync_rooms
  for select to anon using (true);

drop policy if exists "sync_rooms anon insert" on public.sync_rooms;
create policy "sync_rooms anon insert" on public.sync_rooms
  for insert to anon with check (true);

drop policy if exists "sync_rooms anon update" on public.sync_rooms;
create policy "sync_rooms anon update" on public.sync_rooms
  for update to anon using (true) with check (true);
