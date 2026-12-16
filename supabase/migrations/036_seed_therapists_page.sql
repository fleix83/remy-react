-- Make the therapist directory's intro (title, lead, optional sections)
-- editable in Admin → CMS → Seiten. German only, like the other pages; the
-- page falls back to its i18n strings when this row is missing.
-- ON CONFLICT keeps re-runs and live edits safe.

INSERT INTO documents (slug, title, lead_text, sections, published) VALUES
(
  'therapists',
  'Therapeut:innen',
  'Finde hier alle Therapeut:innen und Institutionen und dazugehörige Erfahrungsberichte.',
  '[]'::jsonb,
  true
)
ON CONFLICT (slug) DO NOTHING;
