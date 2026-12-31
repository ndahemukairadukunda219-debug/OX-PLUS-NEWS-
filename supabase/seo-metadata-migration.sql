-- OX+ NEWS: add per-article SEO fields
ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS seo_title text,
  ADD COLUMN IF NOT EXISTS seo_description text,
  ADD COLUMN IF NOT EXISTS seo_keywords text;

COMMENT ON COLUMN public.articles.seo_title IS 'Custom SEO title for search engines and social previews';
COMMENT ON COLUMN public.articles.seo_description IS 'Custom meta description for search engines';
COMMENT ON COLUMN public.articles.seo_keywords IS 'Editorial keywords associated with the article';
