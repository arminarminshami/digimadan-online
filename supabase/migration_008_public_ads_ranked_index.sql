-- بهینه‌سازی فهرست عمومی آگهی‌ها: فقط آگهی‌های قابل نمایش و مرتب‌شده
create index if not exists ads_public_ranked_at_idx
  on public.ads (ranked_at desc nulls last)
  where is_archived = false and status in ('published', 'live');
