-- نمایش ساده قیمت مس به‌صورت دلار؛ واحد پوند از رابط کاربری حذف می‌شود.
-- migration قبلی مقدار را به دلار/تن تبدیل کرده بود، بنابراین اینجا به مقدار خام برمی‌گردانیم.
update public.price_items
set unit = 'دلار'
where key = 'cu';

update public.price_values
set current_value = current_value / 2204.62262185,
    previous_value = case when previous_value is null then null else previous_value / 2204.62262185 end,
    day_low = case when day_low is null then null else day_low / 2204.62262185 end,
    day_high = case when day_high is null then null else day_high / 2204.62262185 end,
    updated_at = now()
where price_item_id = (select id from public.price_items where key = 'cu');
