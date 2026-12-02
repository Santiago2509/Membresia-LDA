-- ============================================================================
-- SEO (ejecutar una vez en Supabase → SQL Editor)
-- Campos del panel SEO tipo Yoast para lecciones (content) y cursos (courses).
-- Solo agrega columnas: no borra ni cambia datos existentes.
-- ============================================================================

ALTER TABLE public.content ADD COLUMN IF NOT EXISTS seo_keyphrase TEXT;
ALTER TABLE public.content ADD COLUMN IF NOT EXISTS seo_title TEXT;
ALTER TABLE public.content ADD COLUMN IF NOT EXISTS seo_description TEXT;
ALTER TABLE public.content ADD COLUMN IF NOT EXISTS seo_noindex BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS seo_keyphrase TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS seo_title TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS seo_description TEXT;
ALTER TABLE public.courses ADD COLUMN IF NOT EXISTS seo_noindex BOOLEAN NOT NULL DEFAULT false;

-- Comprobación: debe listar 8 filas
SELECT table_name, column_name
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name IN ('content', 'courses') AND column_name LIKE 'seo_%'
ORDER BY table_name, column_name;
