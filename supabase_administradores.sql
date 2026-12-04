-- ============================================================================
-- Administradores con permisos e historial (ejecutar una vez en Supabase → SQL Editor)
--
-- * admins.role: 'super' (todo + administradores + historial), 'admin' (todo) o
--   'editor' (solo las secciones marcadas en admins.sections).
-- * admin_activity: qué hizo cada administrador en el panel y cuándo.
-- Los correos de la variable ADMIN_EMAILS siempre son super administradores.
-- ============================================================================

alter table public.admins add column if not exists role text not null default 'admin';
alter table public.admins add column if not exists sections text[];
alter table public.admins add column if not exists created_at timestamptz not null default now();
alter table public.admins add column if not exists created_by text;

alter table public.admins drop constraint if exists admins_role_check;
alter table public.admins add constraint admins_role_check check (role in ('super', 'admin', 'editor'));

create table if not exists public.admin_activity (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  actor_id uuid,
  actor_email text,
  action text not null,        -- creó, editó, borró, publicó…
  section text not null,       -- blog, landings, cursos…
  target_id text,
  target_label text,           -- título o dirección de lo que se cambió
  details jsonb
);
create index if not exists admin_activity_created_idx on public.admin_activity (created_at desc);
create index if not exists admin_activity_actor_idx on public.admin_activity (actor_email, created_at desc);

-- Solo el servidor (service role) lee y escribe el historial.
alter table public.admin_activity enable row level security;

-- Comprobación: deben salir las columnas role y sections, y la tabla admin_activity.
select column_name from information_schema.columns
where table_schema = 'public' and table_name = 'admins' and column_name in ('role', 'sections')
union all
select table_name from information_schema.tables
where table_schema = 'public' and table_name = 'admin_activity';
