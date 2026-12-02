import Link from 'next/link';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { CLINIC } from '@/lib/clinic';
import { EPAYCO_PLAN_URL } from '@/lib/membership';
import { SITE_URL } from '@/lib/seo';
import type { BlogCard, BlogPost, TocItem } from '@/lib/blog';
import BlogCardItem from './BlogCardItem';
import { Icon } from './ui/Icon';

interface BlogArticleProps {
  post: BlogPost;
  html: string;
  toc: TocItem[];
  minutes: number;
  related: BlogCard[];
}

export default function BlogArticle({ post, html, toc, minutes, related }: BlogArticleProps) {
  const url = `${SITE_URL}/${post.slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.seo_title || post.title,
    description: post.seo_description || post.excerpt || undefined,
    image: post.cover_image || undefined,
    datePublished: post.published_at || post.created_at,
    dateModified: post.updated_at,
    author: { '@type': 'Person', name: 'Nelson Arturo' },
    publisher: { '@type': 'Organization', name: 'Libre de Ansiedad', logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo-mark.png` } },
    mainEntityOfPage: url,
    keywords: post.tags.join(', ') || undefined,
  };
  const shareText = encodeURIComponent(`${post.title} ${url}`);

  return (
    <article className="pt-28 pb-24 sm:pt-32">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* Encabezado */}
      <header className="mx-auto max-w-[760px] px-4 sm:px-6">
        <nav className="flex items-center gap-2 text-sm text-body" aria-label="Ruta">
          <Link href="/blog" className="hover:text-ink">Blog</Link>
          {post.category && (
            <>
              <span aria-hidden="true">/</span>
              <Link href={`/blog?categoria=${encodeURIComponent(post.category)}`} className="font-semibold text-brand hover:underline">
                {post.category}
              </Link>
            </>
          )}
        </nav>
        <h1 className="mt-5 font-display text-[2.2rem] leading-[1.12] tracking-[-0.015em] text-ink sm:text-[2.9rem]">{post.title}</h1>
        {post.excerpt && <p className="mt-5 text-xl leading-relaxed text-body">{post.excerpt}</p>}

        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3 border-y border-ink/10 py-4">
          <div className="flex items-center gap-3">
            <img src="/nelson-quien-soy.jpg" alt="" className="h-11 w-11 rounded-full object-cover object-[70%_20%]" />
            <div className="leading-tight">
              <p className="text-[15px] font-semibold text-ink">Psic. Nelson Arturo</p>
              <p className="text-sm text-body">Especialista en ansiedad</p>
            </div>
          </div>
          <p className="flex items-center gap-4 text-sm text-body sm:ml-auto">
            {post.published_at && <span>{format(new Date(post.published_at), "d 'de' MMMM, yyyy", { locale: es })}</span>}
            <span className="flex items-center gap-1.5">
              <Icon name="book" className="h-4 w-4" /> {minutes} min de lectura
            </span>
          </p>
        </div>
      </header>

      {/* Imagen destacada: mismo ancho que la lectura */}
      {post.cover_image && (
        <div className="mx-auto mt-8 max-w-[760px] px-4 sm:px-6">
          <img src={post.cover_image} alt={post.title} className="aspect-video w-full rounded-2xl object-cover" />
        </div>
      )}

      <div className="mx-auto mt-10 max-w-[760px] px-4 sm:px-6">
        <div className="min-w-0">
          {toc.length >= 3 && (
            <nav className="mb-10 rounded-2xl bg-white/60 p-5 ring-1 ring-ink/10" aria-label="En este artículo">
              <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand">En este artículo</p>
              <ol className="mt-3 space-y-2 text-base">
                {toc.map((item, i) => (
                  <li key={item.id} className="flex gap-3">
                    <span className="w-7 shrink-0 tabular-nums text-body">{i + 1}.</span>
                    <a href={`#${item.id}`} className="text-ink hover:text-brand hover:underline">
                      {item.text}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          <div className="lda-article" dangerouslySetInnerHTML={{ __html: html }} />

          {/* Compartir */}
          <div className="mt-12 flex flex-wrap items-center gap-3 border-t border-ink/10 pt-6">
            <span className="text-sm font-semibold text-ink">Compartir:</span>
            <a href={`https://wa.me/?text=${shareText}`} target="_blank" rel="noopener noreferrer" className="rounded-full bg-[#1f9d55] px-4 py-2 text-sm font-semibold text-white">
              WhatsApp
            </a>
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" className="rounded-full border border-ink/15 px-4 py-2 text-sm font-semibold text-ink">
              Facebook
            </a>
          </div>

          {/* Llamado a la acción */}
          <aside className="mt-10 overflow-hidden rounded-[1.75rem] bg-ink text-white">
            <div className="grid grid-cols-1 items-center gap-6 p-7 sm:grid-cols-[auto_1fr] sm:p-9">
              <img src="/nelson-quien-soy.jpg" alt="" className="h-24 w-24 rounded-full object-cover object-[70%_20%] ring-4 ring-white/15" />
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-white/60">¿Te identificas con esto?</p>
                <h2 className="mt-2 font-display text-2xl leading-snug">No tienes que enfrentarlo solo</h2>
                <p className="mt-2 text-white/80">Agenda una valoración con un psicólogo del equipo o aprende desde casa con la membresía.</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a href={CLINIC.whatsappValoracion} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center rounded-full bg-[#1f9d55] px-6 font-semibold text-white">
                    Agendar valoración
                  </a>
                  <Link href={EPAYCO_PLAN_URL} className="inline-flex h-12 items-center rounded-full bg-white px-6 font-semibold text-ink">
                    Conocer la membresía
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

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
