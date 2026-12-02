-- ============================================================================
-- Imágenes migradas de WordPress (ejecutar una vez en Supabase → SQL Editor)
-- Guarda la dirección vieja (/wp-content/uploads/...) y la nueva (Supabase), para
-- reemplazarlas en los artículos y redirigir las direcciones viejas (Google Imágenes).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.media_migrations (
    old_path TEXT PRIMARY KEY,          -- ej. /wp-content/uploads/2026/06/foto.jpg
    new_url TEXT NOT NULL,
    original_bytes BIGINT,
    new_bytes BIGINT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

ALTER TABLE public.media_migrations ENABLE ROW LEVEL SECURITY;

SELECT count(*) AS columnas FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'media_migrations';
