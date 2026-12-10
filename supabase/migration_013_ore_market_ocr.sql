-- لایه‌ی دریافت و بازبینی جدول‌های قیمت تصویری بازار مواد معدنی
-- هیچ ردیف OCR تا زمان تأیید مدیر در سایت عمومی نمایش داده نمی‌شود.

create table if not exists public.ore_market_ocr_runs (
  id uuid primary key default gen_random_uuid(),
  source_name text not null default 'مس مارکت',
  source_url text not null,
  source_post_id text,
  image_url text not null,
  published_at timestamptz,
  fetched_at timestamptz not null default now(),
  raw_text text,
  status text not null default 'pending_review'
    check (status in ('pending_review', 'approved', 'rejected', 'failed')),
  confidence numeric check (confidence is null or (confidence >= 0 and confidence <= 1)),
  error_message text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists ore_market_ocr_runs_status_idx
  on public.ore_market_ocr_runs (status, fetched_at desc);

create table if not exists public.ore_market_ocr_quotes (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.ore_market_ocr_runs (id) on delete cascade,
  material text not null,
  product_type text,
  grade numeric,
  grade_unit text,
  price numeric not null,
  price_unit text not null default 'تومان / تن',
  raw_row text not null,
  confidence numeric check (confidence is null or (confidence >= 0 and confidence <= 1)),
  status text not null default 'candidate'
    check (status in ('candidate', 'approved', 'rejected')),
  approved_by uuid references auth.users (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists ore_market_ocr_quotes_run_idx
  on public.ore_market_ocr_quotes (run_id, status);

alter table public.ore_market_ocr_runs enable row level security;
alter table public.ore_market_ocr_quotes enable row level security;

drop policy if exists "Public can read approved ore OCR quotes" on public.ore_market_ocr_quotes;
create policy "Public can read approved ore OCR quotes"
  on public.ore_market_ocr_quotes for select to anon
  using (status = 'approved');

drop policy if exists "Authenticated admins manage ore OCR runs" on public.ore_market_ocr_runs;
create policy "Authenticated admins manage ore OCR runs"
  on public.ore_market_ocr_runs for all to authenticated
  using (exists (select 1 from public.admin_users au where au.auth_user_id = auth.uid()))
  with check (exists (select 1 from public.admin_users au where au.auth_user_id = auth.uid()));

drop policy if exists "Authenticated admins manage ore OCR quotes" on public.ore_market_ocr_quotes;
create policy "Authenticated admins manage ore OCR quotes"
  on public.ore_market_ocr_quotes for all to authenticated
  using (exists (select 1 from public.admin_users au where au.auth_user_id = auth.uid()))
  with check (exists (select 1 from public.admin_users au where au.auth_user_id = auth.uid()));
