-- Pens ship ready to use. A catalogue seeded before this said every peptide was a freeze-dried vial
-- with a separate pen, and carried mixing instructions; the seed only fills an empty catalogue, so
-- the wording of an existing one is corrected here.
--
-- Wording only: no price, cost, stock, lot or document changes. Each statement matches the exact
-- seeded text, so anything rewritten in the Console stays as it was written. On a new database the
-- tables are still empty and nothing happens.

-- What each compound is supplied as. The four nasal sprays first, then every pen.
update public.products set
  identity_en = replace(identity_en,
    'Supplied lyophilised in a sealed vial with a reusable injection pen,',
    'Supplied as a ready solution in a sealed nasal spray bottle,'),
  identity_id = replace(identity_id,
    'Disediakan dalam bentuk liofilisasi dalam vial tersegel dengan pen injeksi reusable,',
    'Disediakan sebagai larutan siap pakai dalam botol semprot hidung tersegel,')
where kind = 'peptide' and slug in ('adamax', 'selank', 'semax', 'selank-plus-semax')
  and (identity_en like '%Supplied lyophilised in a sealed vial with a reusable injection pen,%'
    or identity_id like '%Disediakan dalam bentuk liofilisasi dalam vial tersegel dengan pen injeksi reusable,%');

update public.products set
  identity_en = replace(identity_en,
    'Supplied lyophilised in a sealed vial with a reusable injection pen,',
    'Supplied as a ready solution in a sealed pen,'),
  identity_id = replace(identity_id,
    'Disediakan dalam bentuk liofilisasi dalam vial tersegel dengan pen injeksi reusable,',
    'Disediakan sebagai larutan siap pakai dalam pen tersegel,')
where kind = 'peptide'
  and (identity_en like '%Supplied lyophilised in a sealed vial with a reusable injection pen,%'
    or identity_id like '%Disediakan dalam bentuk liofilisasi dalam vial tersegel dengan pen injeksi reusable,%');

-- The content line on every size.
update public.product_variants v set
  content = case when p.slug in ('adamax', 'selank', 'semax', 'selank-plus-semax') then 'Nasal spray' else 'Pen' end
from public.products p
where p.id = v.product_id and p.kind = 'peptide' and v.content = 'Vial + pen';

-- The shared handling text, each language only where it still reads as seeded.
update public.site_settings set
  value = jsonb_set(value, '{en}', to_jsonb('Supplied as a ready solution in a sealed pen. Keep it in the fridge, 2–8 °C. Do not freeze it, do not shake it, and keep it out of the light.'::text))
where key = 'handling_baseline'
  and value->>'en' = 'Supplied lyophilised (freeze-dried). Store sealed at −20 °C and protect from light. For in-vitro work, reconstitute with sterile or bacteriostatic water added slowly down the vial wall — do not shake; swirl until dissolved. Refrigerate (2–8 °C) once reconstituted and avoid repeated freeze–thaw.';

update public.site_settings set
  value = jsonb_set(value, '{id}', to_jsonb('Disediakan sebagai larutan siap pakai dalam pen tersegel. Simpan di lemari pendingin, 2–8 °C. Jangan dibekukan, jangan dikocok, dan lindungi dari cahaya.'::text))
where key = 'handling_baseline'
  and value->>'id' = 'Disediakan dalam bentuk liofilisasi (beku-kering). Simpan tersegel pada −20 °C dan lindungi dari cahaya. Untuk kerja in-vitro, rekonstitusi dengan air steril atau bakteriostatik yang dialirkan perlahan menuruni dinding vial — jangan dikocok; putar perlahan hingga larut. Dinginkan (2–8 °C) setelah rekonstitusi dan hindari siklus beku–cair berulang.';

-- The sprays carry their own handling, unless they already have some.
update public.products set
  handling_en = coalesce(nullif(handling_en, ''), 'Supplied as a ready solution in a sealed nasal spray bottle. Keep it in the fridge, 2–8 °C, upright and out of the light. Keep the cap on and do not freeze it.'),
  handling_id = coalesce(nullif(handling_id, ''), 'Disediakan sebagai larutan siap pakai dalam botol semprot hidung tersegel. Simpan di lemari pendingin, 2–8 °C, posisi tegak dan terlindung dari cahaya. Tutup botol dan jangan dibekukan.')
where kind = 'peptide' and slug in ('adamax', 'selank', 'semax', 'selank-plus-semax')
  and (coalesce(handling_en, '') = '' or coalesce(handling_id, '') = '');
