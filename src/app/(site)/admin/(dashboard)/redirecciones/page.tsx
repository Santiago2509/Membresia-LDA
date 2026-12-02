import { supabaseAdmin } from '@/lib/supabaseAdmin';
import RedirectsManager from './RedirectsManager';

export const revalidate = 0;

export default async function RedireccionesPage() {
  const [{ data: redirects, error }, { data: missing }] = await Promise.all([
    supabaseAdmin.from('redirects').select('source_path, destination, note, hits, last_hit_at').order('hits', { ascending: false }),
    supabaseAdmin.from('not_found_log').select('path, hits, last_seen_at').order('hits', { ascending: false }).limit(100),
  ]);
  const missingTable = Boolean(error && /redirects/i.test(error.message));

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-10">
      <div className="border-b border-outline-variant/30 pb-6">
        <h1 className="font-headline-md text-headline-md text-primary font-bold tracking-tight">Redirecciones</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
          Lleva las direcciones viejas (de WordPress, redes, YouTube…) a su página nueva, sin perder visitas ni posicionamiento.
        </p>
      </div>
      {missingTable ? (
        <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-sm">
          <p className="font-bold">Falta preparar la base de datos.</p>
          <p>Ejecuta <code className="font-mono">supabase_redirecciones.sql</code> en Supabase → SQL Editor y recarga esta página.</p>
        </div>
      ) : (
        <RedirectsManager redirects={redirects || []} missing={missing || []} />
      )}
    </div>
  );
}
