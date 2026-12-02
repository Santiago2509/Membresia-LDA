import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import BlogEditor from '../BlogEditor';

export default async function NuevoArticuloPage() {
  const { data } = await supabaseAdmin.from('blog_posts').select('category');
  const categories = Array.from(new Set((data || []).map((c) => c.category).filter(Boolean))) as string[];
  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      <div className="flex items-center gap-4 border-b border-black/10 pb-6">
        <Link href="/admin/blog" aria-label="Volver" className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-black/10 shadow-sm">
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </Link>
        <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Nuevo artículo</h1>
      </div>
      <BlogEditor categories={categories} />
    </div>
  );
}
