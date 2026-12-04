import { requireSection } from '@/lib/authAdmin';

/** Solo entra quien tiene permiso para esta sección del panel. */
export default async function SectionLayout({ children }: { children: React.ReactNode }) {
  await requireSection('redirecciones');
  return children;
}
