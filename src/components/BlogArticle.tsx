import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { CLINIC } from '@/lib/clinic';
import { EPAYCO_PLAN_URL } from '@/lib/membership';
import { SITE_URL } from '@/lib/seo';
import type { BlogCard, BlogPost } from '@/lib/blog';
import BlogCardItem from './BlogCardItem';

export default function BlogArticle({ post, html, related }: { post: BlogPost; html: string; related: BlogCard[] }) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.seo_title || post.title,
    description: post.seo_description || post.excerpt || undefined,
    image: post.cover_image || undefined,
    datePublished: post.published_at || post.created_at,
    dateModified: post.updated_at,
    author: { '@type': 'Person', name: post.author || 'Nelson Arturo' },
    publisher: { '@type': 'Organization', name: 'Libre de Ansiedad', logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo-mark.png` } },
    mainEntityOfPage: `${SITE_URL}/${post.slug}`,
    keywords: post.tags.join(', ') || undefined,
  };

  return (
    <article className="pt-28 pb-24 sm:pt-32">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <header className="mx-auto max-w-[760px] px-4 sm:px-6">
        <Link href="/blog" className="text-[15px] font-medium text-body hover:text-ink">← Blog</Link>
        <p className="mt-8 text-sm font-semibold uppercase tracking-[0.12em] text-brand">
          {post.category || 'Artículo'}
          {post.published_at && (
            <span className="font-normal normal-case tracking-normal text-body">
              {' '}· {format(new Date(post.published_at), "d 'de' MMMM, yyyy", { locale: es })}
            </span>
          )}
        </p>
        <h1 className="mt-4 font-display text-4xl leading-[1.12] tracking-[-0.01em] text-ink sm:text-5xl">{post.title}</h1>
      </header>

      {post.cover_image && (
        <div className="mx-auto mt-10 max-w-[960px] px-4 sm:px-6">
          <img src={post.cover_image} alt="" className="w-full rounded-[1.75rem] object-cover" />
        </div>
      )}

      <div className="lda-article mx-auto mt-10 max-w-[720px] px-4 sm:px-6" dangerouslySetInnerHTML={{ __html: html }} />

      {/* Llamado a la acción */}
      <aside className="mx-auto mt-16 max-w-[720px] px-4 sm:px-6">
        <div className="rounded-[1.75rem] bg-white/70 p-8 shadow-[0_14px_40px_rgba(11,31,58,0.08)] backdrop-blur">
          <p className="text-sm font-semibold uppercase tracking-[0.12em] text-calm">¿Quieres ayuda con tu ansiedad?</p>
          <h2 className="mt-3 font-display text-2xl text-ink">Da el siguiente paso, a tu ritmo</h2>
          <p className="mt-2 text-lg text-body">Agenda una valoración con un psicólogo del equipo o aprende desde casa con la membresía.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={CLINIC.whatsappValoracion} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center rounded-full bg-[#1f9d55] px-6 font-semibold text-white">
              Agendar valoración por WhatsApp
            </a>
            <Link href={EPAYCO_PLAN_URL} className="inline-flex h-12 items-center rounded-full border border-ink/20 px-6 font-semibold text-ink">
              Conocer la membresía
            </Link>
          </div>
        </div>
      </aside>

      {related.length > 0 && (
        <section className="mx-auto mt-20 max-w-[1240px] px-4 sm:px-6 lg:px-10">
          <h2 className="font-display text-3xl text-ink">Sigue leyendo</h2>
          <div className="mt-8 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <BlogCardItem key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
