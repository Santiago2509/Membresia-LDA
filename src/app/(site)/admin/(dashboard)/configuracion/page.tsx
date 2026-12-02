import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { normalizeTracking } from '@/lib/siteSettings';
import TrackingForm from './TrackingForm';

export const revalidate = 0;

export default async function ConfiguracionPage() {
  const { data, error } = await supabaseAdmin.from('site_settings').select('value').eq('key', 'tracking').maybeSingle();
  const missingTable = Boolean(error && /site_settings/i.test(error.message));

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-10">
      <div className="border-b border-outline-variant/30 pb-6">
        <h1 className="font-headline-md text-headline-md text-primary font-bold tracking-tight">Configuración</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
          Códigos de seguimiento para los anuncios. Solo se activan en las páginas públicas y cuando el visitante los acepta en el aviso de cookies.
        </p>
      </div>
      {missingTable ? (
        <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-sm">
          <p className="font-bold">Falta preparar la base de datos.</p>
          <p>Ejecuta <code className="font-mono">supabase_configuracion.sql</code> en Supabase → SQL Editor y recarga esta página.</p>
        </div>
      ) : (
        <TrackingForm initial={normalizeTracking(data?.value).value} />
      )}
    </div>
  );
}
