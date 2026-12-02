import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import type { BlogPost } from '@/lib/blog';
import BlogEditor from '../BlogEditor';

export const revalidate = 0;

export default async function EditarArticuloPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ data }, { data: cats }] = await Promise.all([
    supabaseAdmin.from('blog_posts').select('*').eq('id', id).maybeSingle(),
    supabaseAdmin.from('blog_posts').select('category'),
  ]);
  if (!data) notFound();
  const post = data as BlogPost;
  const categories = Array.from(new Set((cats || []).map((c) => c.category).filter(Boolean))) as string[];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      <div className="flex items-center gap-4 border-b border-black/10 pb-6">
        <Link href="/admin/blog" aria-label="Volver" className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-black/10 shadow-sm">
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight line-clamp-1">{post.title}</h1>
          <p className="font-mono text-sm text-neutral-600 mt-0.5 truncate">/{post.slug}</p>
        </div>
      </div>
      <BlogEditor
        categories={categories}
        initial={{
          id: post.id,
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt || '',
          body: post.body,
          body_format: post.body_format,
          cover_image: post.cover_image || '',
          category: post.category || '',
          tags: post.tags.join(', '),
          status: post.status,
          published_at: post.published_at || '',
          seo: {
            keyphrase: post.seo_keyphrase || '',
            title: post.seo_title || '',
            description: post.seo_description || '',
            noindex: post.seo_noindex,
          },
        }}
      />
    </div>
  );
}
