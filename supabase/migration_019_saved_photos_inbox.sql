-- Private Telegram photo inbox for the site owner.
-- No website/API client policies are created; only the server-side service_role may access it.

create table if not exists public.saved_photos (
  id uuid primary key default gen_random_uuid(),
  telegram_update_id bigint not null unique,
  telegram_message_id bigint not null,
  telegram_user_id bigint not null,
  telegram_chat_id bigint not null,
  title text not null default 'عکس بدون عنوان',
  caption text not null default '',
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  file_size_bytes bigint not null check (file_size_bytes > 0),
  dispatch_status text not null default 'pending' check (dispatch_status in ('pending', 'sent', 'failed')),
  dispatch_error text,
  created_at timestamptz not null default now()
);

create index if not exists saved_photos_created_at_idx
  on public.saved_photos (created_at desc);

alter table public.saved_photos enable row level security;
revoke all on table public.saved_photos from anon, authenticated;
grant select, insert, update, delete on table public.saved_photos to service_role;

create table if not exists public.telegram_inbox_settings (
  id boolean primary key default true check (id),
  owner_telegram_user_id bigint,
  owner_telegram_chat_id bigint,
  pairing_code_hash text,
  pairing_expires_at timestamptz,
  webhook_secret_hash text,
  trigger_webhook_url text,
  admin_token_hash text not null,
  updated_at timestamptz not null default now()
);

alter table public.telegram_inbox_settings enable row level security;
revoke all on table public.telegram_inbox_settings from anon, authenticated;
grant select, insert, update, delete on table public.telegram_inbox_settings to service_role;

-- Store only a SHA-256 hash of the one-time local bootstrap token; its raw value is not in the repo.
insert into public.telegram_inbox_settings (id, admin_token_hash)
values (true, '702c5ba273c5e4b043b3dbcbb352b6c5e12110ebe628c5d563efa94db1d53093')
on conflict (id) do nothing;

-- Private by default. No storage.objects policies are added for this bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('saved-photos', 'saved-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
