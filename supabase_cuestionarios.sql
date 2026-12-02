-- Cuestionarios y base de contactos.
-- Ejecutar una vez en Supabase → SQL Editor.

-- Contactos: personas que dejaron sus datos (cuestionarios) o que se agregan a mano.
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  name text,
  email text,
  phone text,
  email_norm text,
  phone_norm text,
  status text not null default 'nuevo' check (status in ('nuevo', 'contactado', 'agendado', 'paciente', 'descartado')),
  notes text,
  origin text,
  source text,
  medium text,
  campaign text,
  ad_content text,
  first_path text,
  consent_at timestamptz
);
create unique index if not exists contacts_phone_norm_key on public.contacts (phone_norm) where phone_norm is not null;
create unique index if not exists contacts_email_norm_key on public.contacts (email_norm) where email_norm is not null;
create index if not exists contacts_activity_idx on public.contacts (last_activity_at desc);

-- Cuestionarios: preguntas, resultados y textos en "config".
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  config jsonb not null default '{}'::jsonb,
  seo_title text,
  seo_description text,
  seo_noindex boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Respuestas: se borran solas si se borra el cuestionario o el contacto.
create table if not exists public.quiz_responses (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  contact_id uuid references public.contacts (id) on delete cascade,
  answers jsonb not null default '[]'::jsonb,
  score integer,
  result_title text,
  path text,
  visitor text,
  source text,
  medium text,
  campaign text,
  ad_content text
);
create index if not exists quiz_responses_quiz_idx on public.quiz_responses (quiz_id, created_at desc);
create index if not exists quiz_responses_contact_idx on public.quiz_responses (contact_id);
create index if not exists quiz_responses_visitor_idx on public.quiz_responses (visitor, created_at);

-- Datos personales y de salud: solo el servidor (service role) puede leer y escribir.
alter table public.contacts enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_responses enable row level security;
