import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { BLOG_CARD_COLUMNS, type BlogCard } from '@/lib/blog';
import BlogCardItem from '@/components/BlogCardItem';
import { SectionHeading } from '@/components/ui/SectionHeading';

export const revalidate = 300;

export const metadata = {
  title: 'Blog sobre ansiedad, pánico y bienestar emocional',
  description:
    'Artículos del Psic. Nelson Arturo y su equipo para entender la ansiedad, los ataques de pánico y el estrés, con herramientas prácticas.',
  alternates: { canonical: '/blog' },
};

const PAGE_SIZE = 24;

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ categoria?: string; pagina?: string }> }) {
  const { categoria, pagina } = await searchParams;
  const page = Math.max(1, Number(pagina) || 1);

  let query = supabaseAdmin
    .from('blog_posts')
    .select(BLOG_CARD_COLUMNS, { count: 'exact' })
    .eq('status', 'published');
  if (categoria) query = query.eq('category', categoria);
  const { data, count } = await query
    .order('published_at', { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const { data: cats } = await supabaseAdmin.from('blog_posts').select('category').eq('status', 'published');
  const categories = Array.from(new Set((cats || []).map((c) => c.category).filter(Boolean))) as string[];
  const posts = (data || []) as BlogCard[];
  const totalPages = Math.max(1, Math.ceil((count || 0) / PAGE_SIZE));
  const qs = (p: number) => `/blog?${new URLSearchParams({ ...(categoria ? { categoria } : {}), ...(p > 1 ? { pagina: String(p) } : {}) })}`;

  return (
    <div className="min-h-screen pt-28 pb-24 sm:pt-32">
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10">
        <SectionHeading
          eyebrow="Blog"
          title="Aprende a entender tu ansiedad"
          text="Artículos gratuitos con explicaciones claras y herramientas prácticas del Psic. Nelson Arturo y su equipo."
        />

        {categories.length > 0 && (
          <div className="mt-10 flex flex-wrap gap-2 border-b border-ink/10 pb-6">
            <Link href="/blog" className={`rounded-full px-4 py-2 text-sm ${!categoria ? 'bg-ink text-white' : 'text-body hover:bg-ink/5'}`}>
              Todos
            </Link>
            {categories.map((c) => (
              <Link
                key={c}
                href={`/blog?categoria=${encodeURIComponent(c)}`}
                className={`rounded-full px-4 py-2 text-sm ${categoria === c ? 'bg-ink text-white' : 'text-body hover:bg-ink/5'}`}
              >
                {c}
              </Link>
            ))}
          </div>
        )}

        {posts.length === 0 ? (
          <p className="mt-16 text-center text-lg text-body">Muy pronto publicaremos artículos aquí.</p>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <BlogCardItem key={post.id} post={post} />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <nav className="mt-16 flex items-center justify-center gap-4 text-base" aria-label="Páginas del blog">
            {page > 1 && (
              <Link href={qs(page - 1)} className="rounded-full border border-ink/15 px-5 py-2 font-semibold text-ink">
                ← Anteriores
              </Link>
            )}
            <span className="text-body">
              Página {page} de {totalPages}
            </span>
            {page < totalPages && (
              <Link href={qs(page + 1)} className="rounded-full border border-ink/15 px-5 py-2 font-semibold text-ink">
                Siguientes →
              </Link>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}
