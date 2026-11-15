-- Gulf markets (Kuwait, Qatar, Bahrain, Oman) and the Pets category (client request, 2026-11-16).
-- The markets start with no stores: the app and site show an empty-state message there until stores are connected.
-- The Pets category starts with no products. Safe to run twice.

begin;

insert into public.currencies (code, symbol_en, symbol_ar, decimals, per_usd) values
  ('KWD', 'KWD', 'د.ك', 3, 0.3075),
  ('QAR', 'QAR', 'ر.ق', 2, 3.64),
  ('BHD', 'BHD', 'د.ب', 3, 0.376),
  ('OMR', 'OMR', 'ر.ع', 3, 0.3845)
on conflict (code) do nothing;

insert into public.markets (id, currency, price_factor, active) values
  ('kw', 'KWD', 1, true),
  ('qa', 'QAR', 1, true),
  ('bh', 'BHD', 1, true),
  ('om', 'OMR', 1, true)
on conflict (id) do update set active = true;

insert into public.categories (id, name_en, name_ar, tint, icon, intro_en, intro_ar, pos) values
  ('pets', 'Pets', 'الحيوانات الأليفة', '#EEF0FB',
   'M8 7a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM16 7a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM5 12a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM19 12a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM12 11c-3 0-5 3.5-5 6 0 2 1.5 3 3 3 1 0 1.3-.5 2-.5s1 .5 2 .5c1.5 0 3-1 3-3 0-2.5-2-6-5-6z',
   'Compare prices on pet food, grooming and accessories for cats, dogs and other pets from pet stores.',
   'قارن أسعار طعام الحيوانات الأليفة ومستلزمات العناية والإكسسوارات للقطط والكلاب وغيرها من متاجر الحيوانات الأليفة.', 5)
on conflict (id) do nothing;

insert into public.subcategories (category_id, id, name_en, name_ar, pos) values
  ('pets', 'pet-food', 'Pet food', 'طعام الحيوانات', 0),
  ('pets', 'pet-care', 'Grooming & care', 'العناية والنظافة', 1),
  ('pets', 'pet-accessories', 'Accessories & toys', 'الإكسسوارات والألعاب', 2)
on conflict (category_id, id) do nothing;

commit;
