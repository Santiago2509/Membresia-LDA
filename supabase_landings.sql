-- ============================================================================
-- Landing pages (ejecutar una vez en Supabase → SQL Editor)
-- Páginas de campaña publicadas en la raíz del dominio (ej. /psicoterapia-ansiedad-nelson).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.landing_pages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    html TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    seo_keyphrase TEXT,
    seo_title TEXT,
    seo_description TEXT,
    seo_image TEXT,
    seo_noindex BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

-- Solo el servidor lee y escribe (service_role); nada desde el navegador.
ALTER TABLE public.landing_pages ENABLE ROW LEVEL SECURITY;

-- Comprobación
SELECT column_name FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'landing_pages' ORDER BY ordinal_position;
