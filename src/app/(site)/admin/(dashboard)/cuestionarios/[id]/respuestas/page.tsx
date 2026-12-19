import Link from 'next/link';
import { notFound } from 'next/navigation';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { Pagination, pageSlice, readPage } from '@/components/admin/Pagination';

export const revalidate = 0;

interface Resp {
  id: string;
  created_at: string;
  score: number | null;
  result_title: string | null;
  answers: { q: string; a: string }[];
  source: string | null;
  campaign: string | null;
  path: string | null;
  contact: { id: string; name: string | null; phone: string | null; email: string | null } | null;
}

export default async function RespuestasPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pagina?: string }> }) {
  const { id } = await params;
  const { pagina } = await searchParams;
  const { data: quiz } = await supabaseAdmin.from('quizzes').select('id, title, slug').eq('id', id).maybeSingle();
  if (!quiz) notFound();
  const { data } = await supabaseAdmin
    .from('quiz_responses')
    .select('id, created_at, score, result_title, answers, source, campaign, path, contact:contacts(id, name, phone, email)')
    .eq('quiz_id', id)
    .order('created_at', { ascending: false })
    .limit(500);
  const responses = (data || []) as unknown as Resp[];
  const byResult = new Map<string, number>();
  for (const r of responses) byResult.set(r.result_title || 'Sin resultado', (byResult.get(r.result_title || 'Sin resultado') || 0) + 1);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <div className="flex flex-wrap items-center gap-4 border-b border-black/10 pb-6">
        <Link href="/admin/cuestionarios" aria-label="Volver" className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-black/10 shadow-sm">
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Respuestas · {quiz.title}</h1>
          <p className="text-sm text-neutral-600 mt-0.5">{responses.length} respuestas{responses.length === 500 ? ' (las 500 más recientes)' : ''}</p>
        </div>
        <Link href={`/admin/cuestionarios/${quiz.id}`} className="ml-auto rounded-full border border-black/15 bg-white px-4 py-2 text-sm font-bold text-neutral-800">
          Editar cuestionario
        </Link>
      </div>

      {byResult.size > 0 && (
        <div className="flex flex-wrap gap-3">
          {[...byResult.entries()].map(([title, n]) => (
            <div key={title} className="rounded-2xl border border-black/10 bg-white px-4 py-3">
              <p className="text-xs text-neutral-500">{title}</p>
              <p className="text-2xl font-bold tabular-nums text-neutral-900">{n}</p>
            </div>
          ))}
        </div>
      )}

      {responses.length === 0 ? (
        <div className="p-10 text-center rounded-3xl border border-black/10 bg-white text-neutral-500">Todavía nadie ha respondido este cuestionario.</div>
      ) : (
        <div className="space-y-3">
          {pageSlice(responses, readPage(pagina), 25).items.map((r) => (
            <details key={r.id} className="group rounded-2xl border border-black/10 bg-white">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-6 gap-y-1 p-4">
                <span className="min-w-[180px] flex-1">
                  {r.contact ? (
                    <Link href={`/admin/contactos/${r.contact.id}`} className="font-bold text-[#133a73] hover:underline">
                      {r.contact.name || r.contact.phone || r.contact.email}
                    </Link>
                  ) : (
                    <span className="font-bold text-neutral-500">Anónimo</span>
                  )}
                  {r.contact?.phone && <span className="ml-2 text-sm text-neutral-500">{r.contact.phone}</span>}
                </span>
                <span className="text-sm font-semibold text-neutral-800">
                  {r.result_title || 'Sin resultado'}
                  {r.score !== null && <span className="font-normal text-neutral-500"> · {r.score} pts</span>}
                </span>
                <span className="text-sm text-neutral-500">{r.source || 'Directo'}{r.campaign ? ` · ${r.campaign}` : ''}</span>
                <span className="text-sm text-neutral-500">{format(new Date(r.created_at), "d MMM yyyy, h:mm a", { locale: es })}</span>
                <span className="text-neutral-400 transition-transform group-open:rotate-180">▾</span>
              </summary>
              <ol className="space-y-2 border-t border-black/5 p-4 text-sm">
                {r.answers.map((a, i) => (
                  <li key={i}>
                    <p className="text-neutral-500">{i + 1}. {a.q}</p>
                    <p className="font-semibold text-neutral-900">{a.a}</p>
                  </li>
                ))}
                {r.path && <li className="pt-2 text-xs text-neutral-400">Respondido en {r.path}</li>}
              </ol>
            </details>
          ))}
          {(() => {
            const view = pageSlice(responses, readPage(pagina), 25);
            return <Pagination basePath={`/admin/cuestionarios/${id}/respuestas`} page={view.page} totalPages={view.totalPages} total={view.total} pageSize={25} label="respuestas" />;
          })()}
        </div>
      )}
    </div>
  );
}
