import Link from 'next/link';

const TABS = [
  { key: 'resumen', href: '/admin/estadisticas', label: 'Resumen' },
  { key: 'mapas', href: '/admin/estadisticas/mapas', label: 'Mapas de calor' },
  { key: 'grabaciones', href: '/admin/estadisticas/grabaciones', label: 'Grabaciones' },
] as const;

/** Pestañas de la sección Estadísticas. */
export function StatsTabs({ current }: { current: (typeof TABS)[number]['key'] }) {
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-black/10 text-sm" aria-label="Secciones de estadísticas">
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 font-semibold ${
            t.key === current ? 'border-[#133a73] text-[#133a73]' : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
