-- ============================================================================
-- Redirecciones (ejecutar una vez en Supabase → SQL Editor)
-- 1) redirects: dirección vieja → dirección nueva (ej. /entradas → /blog)
-- 2) not_found_log: direcciones que la gente visita y no existen (para redirigirlas)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.redirects (
    source_path TEXT PRIMARY KEY,              -- ej. /entradas  (sin barra final)
    destination TEXT NOT NULL,                  -- ej. /blog  o  https://wa.me/...
    note TEXT,
    hits BIGINT NOT NULL DEFAULT 0,
    last_hit_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);
ALTER TABLE public.redirects ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.not_found_log (
    path TEXT PRIMARY KEY,
    hits BIGINT NOT NULL DEFAULT 1,
    last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);
ALTER TABLE public.not_found_log ENABLE ROW LEVEL SECURITY;

-- Suma una visita a una dirección no encontrada (una sola consulta, sin carreras)
CREATE OR REPLACE FUNCTION public.log_not_found(p_path TEXT)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.not_found_log (path) VALUES (p_path)
  ON CONFLICT (path) DO UPDATE SET hits = not_found_log.hits + 1, last_seen_at = NOW();
$$;
REVOKE ALL ON FUNCTION public.log_not_found(TEXT) FROM PUBLIC, anon, authenticated;

-- Suma una visita a una redirección
CREATE OR REPLACE FUNCTION public.log_redirect_hit(p_path TEXT)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.redirects SET hits = hits + 1, last_hit_at = NOW() WHERE source_path = p_path;
$$;
REVOKE ALL ON FUNCTION public.log_redirect_hit(TEXT) FROM PUBLIC, anon, authenticated;

-- Redirecciones iniciales de páginas útiles del WordPress
INSERT INTO public.redirects (source_path, destination, note) VALUES
  ('/entradas', '/blog', 'Listado del blog en WordPress'),
  ('/nuestrp-equipo', '/equipo', 'Página de equipo en WordPress'),
  ('/nuestro-equipo', '/equipo', 'Página de equipo en WordPress'),
  ('/psicologa-ingrid', '/equipo#ingrid-arguello', 'Perfil en WordPress'),
  ('/psicologa-erika', '/equipo#erika-espinoza', 'Perfil en WordPress'),
  ('/psicologa-aura', '/equipo', 'Ya no está en el equipo'),
  ('/psicologa-camila', '/equipo', 'Ya no está en el equipo'),
  ('/contactanos', '/contacto', 'Contacto en WordPress')
ON CONFLICT (source_path) DO NOTHING;

SELECT source_path, destination FROM public.redirects ORDER BY source_path;
