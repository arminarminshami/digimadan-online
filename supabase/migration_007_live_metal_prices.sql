-- قیمت زنده فلزات دیجی‌معدن؛ قابل اجرای مجدد و بدون حذف داده‌های قبلی
insert into public.price_items (key, label_fa, category, unit, sort_order, is_active)
values
  ('cu', 'مس', 'global', 'دلار / پوند', 2, true),
  ('xagusd', 'نقره', 'global', 'دلار / انس', 3, true),
  ('pb', 'سرب', 'global', 'دلار / متریک‌تن', 4, true),
  ('zn', 'روی', 'global', 'دلار / متریک‌تن', 5, true),
  ('mn', 'منگنز', 'global', 'دلار / متریک‌تن', 6, true)
on conflict (key) do update set
  label_fa = excluded.label_fa,
  category = excluded.category,
  unit = excluded.unit,
  sort_order = excluded.sort_order,
  is_active = true;

insert into public.price_values (price_item_id)
select id from public.price_items
where key in ('cu', 'xagusd', 'pb', 'zn', 'mn')
on conflict (price_item_id) do nothing;

update public.price_provider_config
set provider_name = 'tgju',
    refresh_interval_minutes = 5,
    is_enabled = true,
    updated_at = now();

-- اگر قبلا زمان‌بندی ساخته نشده باشد، تابع جدید هر پنج دقیقه اجرا می‌شود.
select cron.schedule(
  'metal-price-sync',
  '*/5 * * * *',
  $$select net.http_post(
    url := 'https://gdafmztscwtqtjzgnhvp.supabase.co/functions/v1/metal-price-sync',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb,
    timeout_milliseconds := 25000
  )$$
)
where not exists (select 1 from cron.job where jobname = 'metal-price-sync');
