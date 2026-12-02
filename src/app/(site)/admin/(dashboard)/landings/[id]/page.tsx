import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import type { LandingPage } from '@/lib/landings';
import LandingEditor from '../LandingEditor';

export const revalidate = 0;

export default async function EditarLandingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data } = await supabaseAdmin.from('landing_pages').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const landing = data as LandingPage;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16">
      <div className="flex items-center gap-4 border-b border-black/10 pb-6">
        <Link href="/admin/landings" aria-label="Volver" className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-black/10 shadow-sm">
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">{landing.title}</h1>
          <p className="font-mono text-sm text-neutral-600 mt-0.5">/{landing.slug}</p>
        </div>
      </div>
      <LandingEditor
        initial={{
          id: landing.id,
          title: landing.title,
          slug: landing.slug,
          html: landing.html,
          status: landing.status,
          seo_image: landing.seo_image || '',
          seo: {
            keyphrase: landing.seo_keyphrase || '',
            title: landing.seo_title || '',
            description: landing.seo_description || '',
            noindex: landing.seo_noindex,
          },
        }}
      />
    </div>
  );
}
