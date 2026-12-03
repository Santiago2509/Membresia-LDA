-- ============================================================================
-- Mapas de calor y grabaciones de sesión (ejecutar una vez en Supabase → SQL Editor)
--
-- * Mapas de calor: dónde hace clic la gente y hasta dónde baja en cada página.
--   Son anónimos (sin cookies ni datos personales), como las demás estadísticas.
-- * Grabaciones: solo de quien acepta las cookies de estadísticas. Lo que se escribe
--   en los campos queda oculto. Nunca en el aula, los pagos, el inicio de sesión ni el panel.
--   Los archivos de cada grabación se guardan en Storage (bucket privado "grabaciones").
-- * Limpieza automática: clics y scroll se borran a los 90 días; grabaciones a los 30.
-- ============================================================================

create table if not exists public.heatmap_clicks (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  path text not null,
  device text not null check (device in ('desktop', 'tablet', 'mobile')),
  selector text,            -- elemento donde se hizo clic (para ubicarlo aunque cambie el ancho)
  rx real,                  -- posición dentro del elemento (0 a 1)
  ry real,
  x real not null,          -- respaldo: posición horizontal en la página (0 a 1)
  y integer not null,       -- respaldo: píxeles desde arriba
  page_w integer,
  page_h integer,
  label text                -- texto del botón o enlace
);
create index if not exists heatmap_clicks_path_idx on public.heatmap_clicks (path, device, created_at);
create index if not exists heatmap_clicks_created_idx on public.heatmap_clicks (created_at);

create table if not exists public.heatmap_scrolls (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  path text not null,
  device text not null check (device in ('desktop', 'tablet', 'mobile')),
  depth integer not null,   -- píxel más bajo que llegó a ver
  page_h integer not null   -- alto total de la página
);
create index if not exists heatmap_scrolls_path_idx on public.heatmap_scrolls (path, device, created_at);
create index if not exists heatmap_scrolls_created_idx on public.heatmap_scrolls (created_at);

create table if not exists public.session_recordings (
  id uuid primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  visitor text,
  device text,
  country text,
  source text,
  entry_path text not null,
  pages text[] not null default '{}',
  first_ts bigint,
  last_ts bigint,
  chunks integer not null default 0,
  bytes integer not null default 0,
  clicks integer not null default 0,
  whatsapp boolean not null default false,
  width integer,
  height integer
);
create index if not exists session_recordings_created_idx on public.session_recordings (created_at desc);

-- Solo el servidor (service role) lee y escribe.
alter table public.heatmap_clicks enable row level security;
alter table public.heatmap_scrolls enable row level security;
alter table public.session_recordings enable row level security;

-- Suma un pedazo a una grabación (la crea si es el primero). Atómico para que dos
-- envíos seguidos no se pisen.
create or replace function public.recording_add_chunk(
  p_id uuid, p_visitor text, p_device text, p_country text, p_source text, p_path text,
  p_first_ts bigint, p_last_ts bigint, p_bytes integer, p_clicks integer, p_whatsapp boolean,
  p_width integer, p_height integer
) returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
begin
  insert into session_recordings (id, visitor, device, country, source, entry_path, pages, first_ts, last_ts, chunks, bytes, clicks, whatsapp, width, height)
  values (p_id, p_visitor, p_device, p_country, p_source, p_path, array[p_path], p_first_ts, p_last_ts, 1, p_bytes, p_clicks, p_whatsapp, p_width, p_height)
  on conflict (id) do update set
    updated_at = now(),
    pages = case when session_recordings.pages[array_length(session_recordings.pages, 1)] = p_path
                   or array_length(session_recordings.pages, 1) >= 50
                 then session_recordings.pages else session_recordings.pages || p_path end,
    first_ts = least(session_recordings.first_ts, p_first_ts),
    last_ts = greatest(session_recordings.last_ts, p_last_ts),
    chunks = session_recordings.chunks + 1,
    bytes = session_recordings.bytes + p_bytes,
    clicks = session_recordings.clicks + p_clicks,
    whatsapp = session_recordings.whatsapp or p_whatsapp
  returning chunks into n;
  return n;
end;
$$;

revoke all on function public.recording_add_chunk(uuid, text, text, text, text, text, bigint, bigint, integer, integer, boolean, integer, integer) from public, anon, authenticated;
grant execute on function public.recording_add_chunk(uuid, text, text, text, text, text, bigint, bigint, integer, integer, boolean, integer, integer) to service_role;

-- Páginas con datos de mapa de calor en un periodo (para el selector del panel).
create or replace function public.heatmap_pages(p_from timestamptz, p_to timestamptz)
returns table (path text, clicks bigint, views bigint)
language sql
stable
set search_path = public
as $$
  select path, sum(c)::bigint as clicks, sum(v)::bigint as views from (
    select path, count(*) as c, 0 as v from heatmap_clicks where created_at >= p_from and created_at < p_to group by path
    union all
    select path, 0, count(*) from heatmap_scrolls where created_at >= p_from and created_at < p_to group by path
  ) t
  group by path
  order by 3 desc, 2 desc
  limit 200;
$$;

revoke all on function public.heatmap_pages(timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.heatmap_pages(timestamptz, timestamptz) to service_role;

-- Comprobación: deben salir 3 tablas.
select table_name from information_schema.tables
where table_schema = 'public' and table_name in ('heatmap_clicks', 'heatmap_scrolls', 'session_recordings');
