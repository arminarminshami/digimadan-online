-- ردیف‌های تابلوی قیمت ایران: دلار، طلا و انواع سکه
-- قابل اجرای مجدد و بدون حذف قیمت‌های قبلی
insert into public.price_items (key, label_fa, category, unit, sort_order, is_active)
values
  ('usd', 'دلار آزاد', 'iranian', 'تومان', 1, true),
  ('ir_gold_18k', 'طلای ۱۸ عیار', 'iranian', 'تومان / گرم', 2, true),
  ('ir_gold_24k', 'طلای ۲۴ عیار', 'iranian', 'تومان / گرم', 3, true),
  ('ir_coin_emami', 'سکه تمام', 'iranian', 'تومان', 4, true),
  ('ir_coin_half', 'نیم سکه', 'iranian', 'تومان', 5, true),
  ('ir_coin_quarter', 'ربع سکه', 'iranian', 'تومان', 6, true)
on conflict (key) do update set
  label_fa = excluded.label_fa,
  category = excluded.category,
  unit = excluded.unit,
  sort_order = excluded.sort_order,
  is_active = true;

insert into public.price_values (price_item_id)
select id from public.price_items
where key in ('usd', 'ir_gold_18k', 'ir_gold_24k', 'ir_coin_emami', 'ir_coin_half', 'ir_coin_quarter')
on conflict (price_item_id) do nothing;
