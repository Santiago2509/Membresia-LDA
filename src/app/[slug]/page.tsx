import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPublishedLanding } from '@/lib/landings';
import { toMetaDescription } from '@/lib/seo';

export const dynamic = 'force-dynamic';

/**
 * Landing pages en la raíz del dominio (ej. /psicoterapia-ansiedad-nelson), igual que
 * en WordPress. Se muestran solas, sin el menú ni el pie del sitio (como "Elementor Canvas").
 * El código se guardó ya limpio (sin scripts) desde el panel de admin.
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const landing = await getPublishedLanding(slug);
  if (!landing) return { title: 'Página no encontrada', robots: { index: false } };
  const title = landing.seo_title || landing.title;
  const description = toMetaDescription(landing.seo_description) || undefined;
  return {
    title,
    description,
    robots: landing.seo_noindex ? { index: false, follow: true } : undefined,
    alternates: { canonical: `/${landing.slug}` },
    openGraph: {
      type: 'website',
      title,
      description,
      images: landing.seo_image ? [landing.seo_image] : undefined,
    },
  };
}

export default async function LandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const landing = await getPublishedLanding(slug);
  if (!landing) notFound();

  return <div className="lda-landing w-full" dangerouslySetInnerHTML={{ __html: landing.html }} />;
}
