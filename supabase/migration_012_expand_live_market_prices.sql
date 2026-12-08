-- فعال‌سازی قیمت‌های قابل اتکا از پروفایل‌های واقعی TGJU.
-- اقلام بدون منبع معتبر عمداً غیرفعال می‌مانند.
insert into public.price_items (key, label_fa, category, unit, sort_order, is_active)
values
  ('eur', 'یورو', 'iranian', 'تومان', 11, true),
  ('gbp', 'پوند', 'iranian', 'تومان', 12, true),
  ('aed', 'درهم امارات', 'iranian', 'تومان', 13, true),
  ('try', 'لیر ترکیه', 'iranian', 'تومان', 14, true),
  ('chf', 'فرانک سوئیس', 'iranian', 'تومان', 15, true),
  ('cny', 'یوآن چین', 'iranian', 'تومان', 16, true),
  ('jpy', 'یکصد ین ژاپن', 'iranian', 'تومان', 17, true),
  ('cad', 'دلار کانادا', 'iranian', 'تومان', 18, true),
  ('aud', 'دلار استرالیا', 'iranian', 'تومان', 19, true),
  ('inr', 'روپیه هند', 'iranian', 'تومان', 20, true),
  ('pkr', 'روپیه پاکستان', 'iranian', 'تومان', 21, true),
  ('iqd', 'دینار عراق', 'iranian', 'تومان', 22, true),
  ('sek', 'کرون سوئد', 'iranian', 'تومان', 23, true),
  ('sar', 'ریال عربستان', 'iranian', 'تومان', 24, true),
  ('qar', 'ریال قطر', 'iranian', 'تومان', 25, true),
  ('omr', 'ریال عمان', 'iranian', 'تومان', 26, true),
  ('kwd', 'دینار کویت', 'iranian', 'تومان', 27, true),
  ('bhd', 'دینار بحرین', 'iranian', 'تومان', 28, true),
  ('myr', 'رینگیت مالزی', 'iranian', 'تومان', 29, true),
  ('thb', 'بات تایلند', 'iranian', 'تومان', 30, true),
  ('rub', 'روبل روسیه', 'iranian', 'تومان', 31, true),
  ('azn', 'منات آذربایجان', 'iranian', 'تومان', 32, true),
  ('amd', 'درام ارمنستان', 'iranian', 'تومان', 33, true),
  ('gel', 'لاری گرجستان', 'iranian', 'تومان', 34, true),
  ('afn', 'افغانی', 'iranian', 'تومان', 35, true),
  ('syp', 'لیر سوریه', 'iranian', 'تومان', 36, true),
  ('xauusd', 'انس طلا', 'global', 'دلار / انس', 37, true),
  ('xptusd', 'پلاتین', 'global', 'دلار / انس', 38, true),
  ('xpdusd', 'پالادیوم', 'global', 'دلار / انس', 39, true),
  ('al', 'آلومینیوم', 'global', 'دلار / متریک‌تن', 40, true),
  ('ni', 'نیکل', 'global', 'دلار / متریک‌تن', 41, true),
  ('iron_ore', 'سنگ‌آهن ۶۲٪', 'global', 'دلار / تن', 42, true)
on conflict (key) do update set
  label_fa = excluded.label_fa, category = excluded.category, unit = excluded.unit,
  sort_order = excluded.sort_order, is_active = true;

insert into public.price_values (price_item_id)
select id from public.price_items
where key in ('eur','gbp','aed','try','chf','cny','jpy','cad','aud','inr','pkr','iqd','sek','sar','qar','omr','kwd','bhd','myr','thb','rub','azn','amd','gel','afn','syp','xauusd','xptusd','xpdusd','al','ni','iron_ore')
on conflict (price_item_id) do nothing;
