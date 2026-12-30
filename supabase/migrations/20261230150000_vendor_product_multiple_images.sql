-- Allow each vendor product to store an ordered gallery of images.
alter table public.vendor_products
  add column if not exists image_urls jsonb not null default '[]'::jsonb;

update public.vendor_products
set image_urls = case
  when image_url <> '' then jsonb_build_array(image_url)
  else '[]'::jsonb
end
where image_urls = '[]'::jsonb;
