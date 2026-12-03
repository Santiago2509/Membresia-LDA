import { notFound, permanentRedirect, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getPublishedLanding } from '@/lib/landings';
import { findPostByOldSlug, getPublishedPost, getRelatedPosts, plainText, readingMinutes, renderPostWithToc } from '@/lib/blog';
import { toMetaDescription } from '@/lib/seo';
import { SiteChrome } from '@/components/SiteChrome';
import BlogArticle from '@/components/BlogArticle';
import { findRedirect, isLegacyWordPress, logNotFound, withQuery, wordpressPatternRedirect } from '@/lib/redirects';
import { getPublishedQuiz, prepareQuizEmbeds } from '@/lib/quizzes';
import QuizPage from '@/components/QuizPage';
import QuizMounter from '@/components/QuizMounter';

export const dynamic = 'force-dynamic';

/**
 * Direcciones en la raíz del dominio, igual que en WordPress:
 * 1) landings (solas, sin menú), 2) artículos del blog (con el menú del sitio),
 * 3) direcciones viejas de un artículo → redirección permanente a la nueva.
 */
type Params = { params: Promise<{ path: string[] }> };
type PageProps = Params & { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Una sola parte en minúsculas (ej. "como-hablarte..."), o null si la dirección tiene varias partes. */
function singleSlug(path: string[]): string | null {
  return path.length === 1 ? decodeURIComponent(path[0]).toLowerCase() : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const slug = singleSlug((await params).path);
  if (!slug) return { title: 'Página no encontrada', robots: { index: false } };

  const landing = await getPublishedLanding(slug);
  if (landing) {
    const title = landing.seo_title || landing.title;
    const description = toMetaDescription(landing.seo_description) || undefined;
    return {
      title,
      description,
      robots: landing.seo_noindex ? { index: false, follow: true } : undefined,
      alternates: { canonical: `/${landing.slug}` },
      openGraph: { type: 'website', title, description, images: landing.seo_image ? [landing.seo_image] : undefined },
    };
  }

  const quiz = await getPublishedQuiz(slug);
  if (quiz) {
    const title = quiz.seo_title || quiz.title;
    const description = toMetaDescription(quiz.seo_description || quiz.description) || undefined;
    return {
      title,
      description,
      robots: quiz.seo_noindex ? { index: false, follow: true } : undefined,
      alternates: { canonical: `/${quiz.slug}` },
      openGraph: { type: 'website', title, description },
    };
  }

  const post = await getPublishedPost(slug);
  if (post) {
    const title = post.seo_title || post.title;
    const description = toMetaDescription(post.seo_description || post.excerpt || plainText(post.body)) || undefined;
    return {
      title,
      description,
      robots: post.seo_noindex ? { index: false, follow: true } : undefined,
      alternates: { canonical: `/${post.slug}` },
      openGraph: {
        type: 'article',
        title,
        description,
        publishedTime: post.published_at || undefined,
        images: post.cover_image ? [post.cover_image] : undefined,
      },
    };
  }

  return { title: 'Página no encontrada', robots: { index: false } };
}

export default async function RootPathPage({ params, searchParams }: PageProps) {
  const { path } = await params;
  const slug = singleSlug(path);
  const fullPath = '/' + path.map((p) => decodeURIComponent(p)).join('/');

  if (slug) {
    const landing = await getPublishedLanding(slug);
    if (landing) {
      const { html, quizzes } = await prepareQuizEmbeds(landing.html);
      return (
        <>
          <div className="lda-landing w-full" dangerouslySetInnerHTML={{ __html: html }} />
          {quizzes.length > 0 && <QuizMounter quizzes={quizzes} />}
        </>
      );
    }

    const quiz = await getPublishedQuiz(slug);
    if (quiz) {
      return (
        <SiteChrome>
          <QuizPage quiz={{ id: quiz.id, slug: quiz.slug, title: quiz.title, description: quiz.description, config: quiz.config }} />
        </SiteChrome>
      );
    }

    const post = await getPublishedPost(slug);
    if (post) {
      const related = await getRelatedPosts(post);
      const rendered = renderPostWithToc(post);
      const { html, quizzes } = await prepareQuizEmbeds(rendered.html);
      const toc = rendered.toc;
      const cleanExcerpt = post.excerpt && /^Has clic aqu/i.test(post.excerpt) ? null : post.excerpt;
      return (
        <SiteChrome>
          <BlogArticle post={{ ...post, excerpt: cleanExcerpt }} html={html} toc={toc} minutes={readingMinutes(html)} related={related} />
          {quizzes.length > 0 && <QuizMounter quizzes={quizzes} />}
        </SiteChrome>
      );
    }

    const newSlug = await findPostByOldSlug(slug);
    if (newSlug) permanentRedirect(`/${newSlug}`);
  }

  // Redirecciones configuradas en el panel
  const destination = await findRedirect(fullPath);
  if (destination) {
    // Se conservan los parámetros de la visita (utm_*, fbclid, gclid) para no perder la atribución de la pauta.
    const target = withQuery(destination, await searchParams);
    // Las páginas que siguen en el WordPress de respaldo se redirigen de forma temporal:
    // el día que se migren al sitio nuevo, los navegadores no deben tener guardado el destino viejo.
    if (isLegacyWordPress(destination)) redirect(target);
    permanentRedirect(target);
  }

  // Direcciones típicas de WordPress (/category/…, /tag/…, /feed…)
  const pattern = wordpressPatternRedirect(path.map((p) => decodeURIComponent(p)));
  if (pattern) redirect(pattern);

  logNotFound(fullPath);
  notFound();
}
