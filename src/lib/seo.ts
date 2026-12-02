import { CLINIC } from '@/lib/clinic';

/**
 * Dirección pública del sitio. Se cambia con la variable NEXT_PUBLIC_SITE_URL en Vercel
 * el día que se conecte el dominio (https://nelsonarturopsicologo.com).
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://membresia-lda.vercel.app').replace(/\/+$/, '');

export const SITE_NAME = 'Libre de Ansiedad';

export const DEFAULT_DESCRIPTION =
  'Centro de psicología online especializado en ansiedad. Psicoterapia con psicólogos especializados y membresía con cursos, videos y guías para manejar la ansiedad, el estrés y el pánico.';

/** Imagen por defecto al compartir un enlace (WhatsApp, Facebook, LinkedIn). */
export const DEFAULT_SHARE_IMAGE = '/nelson-quien-soy.jpg';

/**
 * true si en ese dominio la página debe aparecer en Google. Las direcciones de prueba
 * (*.vercel.app, localhost) nunca se indexan, para no duplicar el contenido del dominio real.
 */
export function isIndexableHost(host?: string | null): boolean {
  if (!host) return false;
  const h = host.toLowerCase().split(':')[0];
  return !(h.endsWith('.vercel.app') || h === 'localhost' || h === '127.0.0.1');
}

/** Recorta un texto a la longitud recomendada para la descripción en Google. */
export function toMetaDescription(text?: string | null, max = 155): string | undefined {
  if (!text) return undefined;
  const clean = text.replace(/[#*_>`\[\]]/g, '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

/** Datos estructurados del centro para Google (schema.org). */
export const ORGANIZATION_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'MedicalBusiness',
  name: SITE_NAME,
  alternateName: CLINIC.tagline,
  description: DEFAULT_DESCRIPTION,
  url: SITE_URL,
  logo: `${SITE_URL}/logo-mark.png`,
  image: `${SITE_URL}${DEFAULT_SHARE_IMAGE}`,
  telephone: '+573117606107',
  founder: { '@type': 'Person', name: 'Nelson Arturo', jobTitle: 'Psicólogo especialista en ansiedad' },
  medicalSpecialty: 'Psychiatric',
  areaServed: 'Latinoamérica',
  availableLanguage: 'es',
  sameAs: [CLINIC.instagram, CLINIC.facebook, CLINIC.youtube],
};
