import Link from 'next/link';
import { notFound } from 'next/navigation';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { DeleteContact, NotesEditor, StatusSelect } from '../ContactControls';

export const revalidate = 0;

export default async function ContactoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: c } = await supabaseAdmin.from('contacts').select('*').eq('id', id).maybeSingle();
  if (!c) notFound();
  const { data: responses } = await supabaseAdmin
    .from('quiz_responses')
    .select('id, created_at, score, result_title, answers, path, quiz:quizzes(title)')
    .eq('contact_id', id)
    .order('created_at', { ascending: false });
  const when = (d: string | null) => (d ? format(new Date(d), "d 'de' MMMM yyyy, h:mm a", { locale: es }) : '—');
  const rows: [string, string | null][] = [
    ['Teléfono', c.phone],
    ['Correo', c.email],
    ['Origen', c.origin],
    ['Fuente', [c.source, c.medium].filter(Boolean).join(' · ') || null],
    ['Campaña', [c.campaign, c.ad_content].filter(Boolean).join(' · ') || null],
    ['Página de entrada', c.first_path],
    ['Primer contacto', when(c.created_at)],
    ['Última actividad', when(c.last_activity_at)],
    ['Autorizó datos', c.consent_at ? when(c.consent_at) : 'No registrado'],
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div className="flex flex-wrap items-center gap-4 border-b border-black/10 pb-6">
        <Link href="/admin/contactos" aria-label="Volver" className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-black/10 shadow-sm">
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">{c.name || 'Sin nombre'}</h1>
          <div className="mt-1"><StatusSelect id={c.id} value={c.status} /></div>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          {c.phone_norm && (
            <a href={`https://wa.me/${c.phone_norm}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#1f9d55] px-5 py-2.5 text-sm font-bold text-white">
              Escribir por WhatsApp
            </a>
          )}
          {c.email && (
            <a href={`mailto:${c.email}`} className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm font-bold text-neutral-800">
              Enviar correo
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_1fr]">
        <section className="rounded-2xl border border-black/10 bg-white p-5">
          <h2 className="text-sm font-bold text-neutral-900">Datos</h2>
          <dl className="mt-3 divide-y divide-black/5 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex gap-4 py-2">
                <dt className="w-36 shrink-0 text-neutral-500">{k}</dt>
                <dd className="min-w-0 break-words text-neutral-900">{v || '—'}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="rounded-2xl border border-black/10 bg-white p-5">
          <h2 className="mb-3 text-sm font-bold text-neutral-900">Notas internas</h2>
          <NotesEditor id={c.id} value={c.notes || ''} />
        </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-neutral-900">Cuestionarios respondidos</h2>
        {!responses?.length ? (
          <p className="rounded-2xl border border-black/10 bg-white p-5 text-sm text-neutral-500">No ha respondido cuestionarios.</p>
        ) : (
          responses.map((r) => {
            const quiz = r.quiz as unknown as { title: string } | null;
            const answers = (r.answers || []) as { q: string; a: string }[];
            return (
              <div key={r.id} className="rounded-2xl border border-black/10 bg-white p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-bold text-neutral-900">{quiz?.title || 'Cuestionario borrado'}</p>
                  <p className="text-sm text-neutral-500">{when(r.created_at)}</p>
                </div>
                <p className="mt-1 text-sm font-semibold text-[#133a73]">
                  {r.result_title || 'Sin resultado'}{r.score !== null ? ` · ${r.score} pts` : ''}
                </p>
                <ol className="mt-3 space-y-2 text-sm">
                  {answers.map((a, i) => (
                    <li key={i}>
                      <p className="text-neutral-500">{i + 1}. {a.q}</p>
                      <p className="font-semibold text-neutral-900">{a.a}</p>
                    </li>
                  ))}
                </ol>
              </div>
            );
          })
        )}
      </section>

      <div className="border-t border-black/10 pt-4">
        <DeleteContact id={c.id} />
        <p className="mt-1 text-xs text-neutral-500">Si la persona pide que borremos sus datos (Ley 1581), usa esta opción: se borran el contacto y sus respuestas.</p>
      </div>
    </div>
  );
}
