-- DEEP STORAGE: server-side vault password verification.
-- Run this once in the Supabase SQL editor, then set the password with the
-- statement at the bottom. The password is stored only as a bcrypt hash and is
-- never sent to, or stored in, the frontend.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.vault_secret (
  id boolean primary key default true check (id),
  password_hash text not null,
  updated_at timestamptz not null default now()
);

-- No policies: anon/authenticated clients cannot read or write this table.
alter table public.vault_secret enable row level security;
revoke all on public.vault_secret from anon, authenticated;

create or replace function public.verify_vault_passphrase(passphrase text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  stored text;
begin
  if passphrase is null or length(passphrase) = 0 or length(passphrase) > 256 then
    return false;
  end if;
  select password_hash into stored from public.vault_secret where id;
  if stored is null then
    return false;
  end if;
  return stored = extensions.crypt(passphrase, stored);
end;
$$;

revoke all on function public.verify_vault_passphrase(text) from public;
grant execute on function public.verify_vault_passphrase(text) to anon, authenticated;

-- Set or change the password (replace YOUR_PASSWORD_HERE, run, then clear it
-- from the editor; do not save this line with a real password in Git):
--
-- insert into public.vault_secret (id, password_hash)
-- values (true, extensions.crypt('YOUR_PASSWORD_HERE', extensions.gen_salt('bf', 10)))
-- on conflict (id) do update
--   set password_hash = excluded.password_hash, updated_at = now();
