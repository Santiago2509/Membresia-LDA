-- Configuración general del sitio (códigos de seguimiento, etc.).
-- Ejecutar una vez en Supabase → SQL Editor.
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Solo el servidor (service role) lee y escribe esta tabla.
alter table public.site_settings enable row level security;

-- Píxel de Meta que ya usaba la web de WordPress (se puede cambiar o borrar en el panel).
insert into public.site_settings (key, value)
values ('tracking', '{"metaPixelId": "2240183352845347", "googleTagIds": []}'::jsonb)
on conflict (key) do nothing;
