import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export const revalidate = 0;

export default async function AdminLandingsPage() {
  const { data, error } = await supabaseAdmin
    .from('landing_pages')
    .select('id, slug, title, status, seo_noindex, updated_at')
    .order('updated_at', { ascending: false });
  const missingTable = Boolean(error && /landing_pages/i.test(error.message));
  const landings = data || [];

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-outline-variant/30 pb-6">
        <div>
          <h1 className="font-headline-md text-headline-md text-primary font-bold tracking-tight">Landing pages</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Páginas de campaña en la raíz del dominio (ej. /psicoterapia-ansiedad-nelson), con su SEO.
          </p>
        </div>
        {!missingTable && (
          <Link
            href="/admin/landings/nuevo"
            className="px-6 py-2.5 bg-primary text-on-primary rounded-full font-label-md font-bold flex items-center gap-2 hover:bg-primary/90 transition-colors shadow-sm"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Nueva landing
          </Link>
        )}
      </div>

      {missingTable ? (
        <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-sm">
          <p className="font-bold">Falta preparar la base de datos para las landings.</p>
          <p>
            Ejecuta <code className="font-mono">supabase_landings.sql</code> en Supabase → SQL Editor y recarga esta página.
          </p>
        </div>
      ) : error ? (
        <div className="p-4 bg-error-container text-on-error-container rounded-xl">Error: {error.message}</div>
      ) : landings.length === 0 ? (
        <div className="p-10 text-center bg-surface-container-lowest/90 rounded-3xl border border-outline-variant/30 text-on-surface-variant">
          Todavía no hay landings. Crea la primera con &quot;Nueva landing&quot;.
        </div>
      ) : (
        <div className="bg-surface-container-lowest/90 rounded-3xl shadow-sm border border-outline-variant/30 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container/50 border-b border-outline-variant/30">
                <th className="p-4 font-label-sm text-on-surface-variant font-bold uppercase tracking-wider">Landing</th>
                <th className="p-4 font-label-sm text-on-surface-variant font-bold uppercase tracking-wider">Estado</th>
                <th className="p-4 font-label-sm text-on-surface-variant font-bold uppercase tracking-wider hidden md:table-cell">Actualizada</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {landings.map((l) => (
                <tr key={l.id} className="hover:bg-surface-container/30">
                  <td className="p-4">
                    <p className="font-label-md text-on-surface font-bold">{l.title}</p>
                    <p className="font-mono text-xs text-on-surface-variant">/{l.slug}</p>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        l.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-neutral-200 text-neutral-700'
                      }`}
                    >
                      {l.status === 'published' ? 'Publicada' : 'Borrador'}
                    </span>
                    {l.seo_noindex && <span className="ml-2 text-xs text-on-surface-variant">· Oculta en Google</span>}
                  </td>
                  <td className="p-4 hidden md:table-cell text-sm text-on-surface-variant">
                    {format(new Date(l.updated_at), "dd MMM yyyy, h:mm a", { locale: es })}
                  </td>
                  <td className="p-4 text-right whitespace-nowrap">
                    {l.status === 'published' && (
                      <Link href={`/${l.slug}`} target="_blank" className="adm-btn mr-2">
                        <span className="material-symbols-outlined">open_in_new</span>Ver
                      </Link>
                    )}
                    <Link href={`/admin/landings/${l.id}`} className="adm-btn">
                      <span className="material-symbols-outlined">edit</span>Editar
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
