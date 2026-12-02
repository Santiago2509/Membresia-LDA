import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { SITE_URL, isIndexableHost } from '@/lib/seo';

/**
 * robots.txt. En la dirección de prueba (*.vercel.app) se bloquea todo para que Google
 * no la indexe; en el dominio real se permite todo menos las zonas privadas.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (await headers()).get('host');

  if (!isIndexableHost(host)) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/api/', '/aula$', '/aula/perfil', '/login', '/restablecer', '/checkout'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
