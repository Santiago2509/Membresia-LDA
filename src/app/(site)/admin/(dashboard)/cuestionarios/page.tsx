import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

export const revalidate = 0;

export default async function CuestionariosPage() {
  const { data, error } = await supabaseAdmin.from('quizzes').select('id, slug, title, status, updated_at').order('updated_at', { ascending: false });
  const missingTable = Boolean(error && /quizzes|schema cache/i.test(error.message));
  const quizzes = data || [];
  const counts = await Promise.all(
    quizzes.map(async (q) => {
      const { count } = await supabaseAdmin.from('quiz_responses').select('id', { count: 'exact', head: true }).eq('quiz_id', q.id);
      return count || 0;
    })
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-outline-variant/30 pb-6">
        <div>
          <h1 className="font-headline-md text-headline-md text-primary font-bold tracking-tight">Cuestionarios</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Tests y formularios con su propia página o dentro de landings y artículos. Quien responde queda en Contactos.
          </p>
        </div>
        {!missingTable && (
          <Link href="/admin/cuestionarios/nuevo" className="px-6 py-2.5 bg-primary text-on-primary rounded-full font-label-md font-bold flex items-center gap-2 hover:bg-primary/90 shadow-sm">
            <span className="material-symbols-outlined text-[20px]">add</span>
            Nuevo cuestionario
          </Link>
        )}
      </div>

      {missingTable ? (
        <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-sm">
          <p className="font-bold">Falta preparar la base de datos.</p>
          <p>Ejecuta <code className="font-mono">supabase_cuestionarios.sql</code> en Supabase → SQL Editor y recarga esta página.</p>
        </div>
      ) : error ? (
        <div className="p-4 bg-error-container text-on-error-container rounded-xl">Error: {error.message}</div>
      ) : quizzes.length === 0 ? (
        <div className="p-10 text-center bg-surface-container-lowest/90 rounded-3xl border border-outline-variant/30 text-on-surface-variant">
          Todavía no hay cuestionarios. Crea el primero con &quot;Nuevo cuestionario&quot; (hay una plantilla de test de ansiedad lista).
        </div>
      ) : (
        <div className="bg-surface-container-lowest/90 rounded-3xl shadow-sm border border-outline-variant/30 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container/50 border-b border-outline-variant/30 text-xs uppercase tracking-wider text-on-surface-variant">
                <th className="p-4 font-bold">Cuestionario</th>
                <th className="p-4 font-bold">Estado</th>
                <th className="p-4 font-bold text-right">Respuestas</th>
                <th className="p-4 font-bold hidden md:table-cell">Actualizado</th>
                <th className="p-4" />
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {quizzes.map((q, i) => (
                <tr key={q.id} className="hover:bg-surface-container/30">
                  <td className="p-4">
                    <p className="font-bold text-on-surface">{q.title}</p>
                    <p className="font-mono text-xs text-on-surface-variant">/{q.slug}</p>
                  </td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${q.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-neutral-200 text-neutral-700'}`}>
                      {q.status === 'published' ? 'Publicado' : 'Borrador'}
                    </span>
                  </td>
                  <td className="p-4 text-right font-bold tabular-nums">{counts[i]}</td>
                  <td className="p-4 hidden md:table-cell text-sm text-on-surface-variant">{format(new Date(q.updated_at), 'dd MMM yyyy', { locale: es })}</td>
                  <td className="p-4 text-right whitespace-nowrap text-sm font-semibold">
                    <Link href={`/admin/cuestionarios/${q.id}/respuestas`} className="adm-btn mr-2"><span className="material-symbols-outlined">inbox</span>Respuestas</Link>
                    <Link href={`/admin/cuestionarios/${q.id}`} className="adm-btn"><span className="material-symbols-outlined">edit</span>Editar</Link>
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
