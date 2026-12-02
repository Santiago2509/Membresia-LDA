import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { normalizeConfig } from '@/lib/quizShared';
import QuizEditor from '../QuizEditor';

export const revalidate = 0;

export default async function EditarCuestionarioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: q } = await supabaseAdmin.from('quizzes').select('*').eq('id', id).maybeSingle();
  if (!q) notFound();

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16">
      <div className="flex flex-wrap items-center gap-4 border-b border-black/10 pb-6">
        <Link href="/admin/cuestionarios" aria-label="Volver" className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-black/10 shadow-sm">
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">{q.title}</h1>
          <p className="font-mono text-sm text-neutral-600 mt-0.5">/{q.slug}</p>
        </div>
        <Link href={`/admin/cuestionarios/${q.id}/respuestas`} className="ml-auto rounded-full border border-black/15 bg-white px-4 py-2 text-sm font-bold text-neutral-800">
          Ver respuestas
        </Link>
      </div>
      <QuizEditor
        initial={{
          id: q.id,
          title: q.title,
          slug: q.slug,
          description: q.description || '',
          status: q.status,
          config: normalizeConfig(q.config),
          seo_title: q.seo_title || '',
          seo_description: q.seo_description || '',
          seo_noindex: q.seo_noindex,
        }}
      />
    </div>
  );
}
