-- Estadísticas propias de la página (visitas, campañas, clics en WhatsApp).
-- Sin cookies: cada visitante se identifica con un código anónimo que cambia cada día.
-- Ejecutar una vez en Supabase → SQL Editor.

create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  type text not null check (type in ('pageview', 'whatsapp', 'subscribe')),
  path text not null,
  visitor text not null,
  is_entry boolean not null default false,
  source text not null default 'Directo',
  medium text,
  campaign text,
  ad_content text,
  referrer_host text,
  device text,
  country text,
  city text,
  target text
);

create index if not exists analytics_events_created_idx on public.analytics_events (created_at);
create index if not exists analytics_events_visitor_idx on public.analytics_events (visitor, created_at);

-- Solo el servidor (service role) lee y escribe.
alter table public.analytics_events enable row level security;

-- Resumen para el panel (fechas en hora de Colombia).
create or replace function public.analytics_summary(p_from timestamptz, p_to timestamptz)
returns jsonb
language sql
stable
set search_path = public
as $$
  with e as (
    select * from analytics_events where created_at >= p_from and created_at < p_to
  )
  select jsonb_build_object(
    'totals', (
      select jsonb_build_object(
        'pageviews', count(*) filter (where type = 'pageview'),
        'visitors', count(distinct visitor) filter (where type = 'pageview'),
        'whatsapp', count(*) filter (where type = 'whatsapp'),
        'whatsappVisitors', count(distinct visitor) filter (where type = 'whatsapp'),
        'subscribe', count(*) filter (where type = 'subscribe')
      ) from e
    ),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', day, 'visitors', v, 'pageviews', p, 'whatsapp', w) order by day)
      from (
        select to_char(created_at at time zone 'America/Bogota', 'YYYY-MM-DD') as day,
               count(distinct visitor) filter (where type = 'pageview') as v,
               count(*) filter (where type = 'pageview') as p,
               count(*) filter (where type = 'whatsapp') as w
        from e group by 1
      ) t
    ), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.visitors desc, t.whatsapp desc)
      from (
        select source, count(distinct visitor) filter (where type = 'pageview') as visitors,
               count(distinct visitor) filter (where type = 'whatsapp') as whatsapp
        from e group by source limit 20
      ) t
    ), '[]'::jsonb),
    'campaigns', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.visitors desc, t.whatsapp desc)
      from (
        select source, campaign, count(distinct visitor) filter (where type = 'pageview') as visitors,
               count(distinct visitor) filter (where type = 'whatsapp') as whatsapp
        from e where campaign is not null group by source, campaign limit 30
      ) t
    ), '[]'::jsonb),
    'ads', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.visitors desc, t.whatsapp desc)
      from (
        select campaign, ad_content, count(distinct visitor) filter (where type = 'pageview') as visitors,
               count(distinct visitor) filter (where type = 'whatsapp') as whatsapp
        from e where ad_content is not null group by campaign, ad_content limit 30
      ) t
    ), '[]'::jsonb),
    'pages', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.views desc, t.whatsapp desc)
      from (
        select path, count(*) filter (where type = 'pageview') as views,
               count(distinct visitor) filter (where type = 'pageview') as visitors,
               count(*) filter (where type = 'pageview' and is_entry) as entries,
               count(*) filter (where type = 'whatsapp') as whatsapp
        from e group by path
        order by count(*) filter (where type = 'pageview') desc, count(*) filter (where type = 'whatsapp') desc
        limit 50
      ) t
    ), '[]'::jsonb),
    'countries', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.visitors desc)
      from (
        select coalesce(country, '—') as country, count(distinct visitor) as visitors
        from e where type = 'pageview' group by 1 order by 2 desc limit 15
      ) t
    ), '[]'::jsonb),
    'devices', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.visitors desc)
      from (
        select coalesce(device, '—') as device, count(distinct visitor) as visitors
        from e where type = 'pageview' group by 1
      ) t
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.analytics_summary(timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.analytics_summary(timestamptz, timestamptz) to service_role;
