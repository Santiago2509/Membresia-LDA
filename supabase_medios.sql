-- ============================================================================
-- Biblioteca de Medios (ejecutar una vez en Supabase → SQL Editor)
-- Cada imagen subida en el panel queda aquí con su nombre, para buscarla y reutilizarla.
-- Los archivos están en Storage (bucket blog-media, carpeta medios/), comprimidos en WebP.
-- ============================================================================

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null unique,
  bucket text,
  path text,
  width int,
  height int,
  size_bytes int,
  created_at timestamptz not null default now(),
  created_by text
);
create index if not exists media_created_idx on public.media (created_at desc);

-- Solo el servidor (service role) lee y escribe.
alter table public.media enable row level security;

-- Comprobación: debe salir "media".
select table_name from information_schema.tables where table_schema = 'public' and table_name = 'media';
