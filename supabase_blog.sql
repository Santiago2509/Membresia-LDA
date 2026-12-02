-- ============================================================================
-- Blog (ejecutar una vez en Supabase → SQL Editor)
-- Artículos públicos en la raíz del dominio (ej. /como-hablarte-cuando-tienes-ansiedad),
-- con las mismas direcciones que tenían en WordPress.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.blog_posts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    excerpt TEXT,
    body TEXT NOT NULL DEFAULT '',
    body_format TEXT NOT NULL DEFAULT 'html' CHECK (body_format IN ('html', 'markdown')),
    cover_image TEXT,
    category TEXT,
    tags TEXT[] NOT NULL DEFAULT '{}',
    author TEXT,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    published_at TIMESTAMP WITH TIME ZONE,
    old_slugs TEXT[] NOT NULL DEFAULT '{}',
    wp_id BIGINT UNIQUE,
    seo_keyphrase TEXT,
    seo_title TEXT,
    seo_description TEXT,
    seo_noindex BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS blog_posts_published_idx ON public.blog_posts (status, published_at DESC);
CREATE INDEX IF NOT EXISTS blog_posts_old_slugs_idx ON public.blog_posts USING GIN (old_slugs);

-- Solo el servidor lee y escribe (service_role).
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;

SELECT count(*) AS columnas FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'blog_posts';
