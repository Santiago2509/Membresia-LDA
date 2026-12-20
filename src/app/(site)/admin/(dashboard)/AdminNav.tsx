'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import SignOutButton from '@/components/SignOutButton';
import { SantaHat } from './Snowfall';
import { SECTION_HOME, type AdminSection } from '@/lib/adminAccess';

export function AdminNav({ adminEmail, sections, roleLabel }: { adminEmail: string; sections: AdminSection[]; roleLabel: string }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const allLinks = [
    {
      group: 'General',
      items: [
        {
          href: '/admin',
          label: 'Dashboard',
          icon: 'space_dashboard',
          exact: true,
        },
        {
          href: '/admin/suscriptores',
          label: 'Suscriptores',
          icon: 'groups',
          exact: false,
        },
        {
          href: '/admin/pagos',
          label: 'Pagos ePayco',
          icon: 'receipt_long',
          exact: false,
        },
        {
          href: '/admin/estadisticas',
          label: 'Estadísticas',
          icon: 'monitoring',
          exact: false,
        },
      ],
    },
    {
      group: 'Contenido',
      items: [
        {
          href: '/admin/cursos',
          label: 'Cursos',
          icon: 'school',
          exact: false,
        },
        {
          href: '/admin/contenido',
          label: 'Catálogo de Contenido',
          icon: 'library_books',
          exact: true,
        },
        {
          href: '/admin/contenido/nuevo',
          label: 'Crear Nuevo',
          icon: 'add_circle',
          exact: false,
        },
        {
          href: '/admin/blog',
          label: 'Blog',
          icon: 'article',
          exact: false,
        },
        {
          href: '/admin/landings',
          label: 'Landing pages',
          icon: 'web',
          exact: false,
        },
        {
          href: '/admin/medios',
          label: 'Medios',
          icon: 'photo_library',
          exact: false,
        },
        {
          href: '/admin/redirecciones',
          label: 'Redirecciones',
          icon: 'alt_route',
          exact: false,
        },
      ],
    },
    {
      group: 'Contactos',
      items: [
        {
          href: '/admin/contactos',
          label: 'Contactos',
          icon: 'contacts',
          exact: false,
        },
        {
          href: '/admin/cuestionarios',
          label: 'Cuestionarios',
          icon: 'quiz',
          exact: false,
        },
      ],
    },
    {
      group: 'Sitio',
      items: [
        {
          href: '/admin/configuracion',
          label: 'Configuración',
          icon: 'settings',
          exact: false,
        },
        {
          href: '/admin/administradores',
          label: 'Administradores',
          icon: 'admin_panel_settings',
          exact: false,
        },
        {
          href: '/admin/historial',
          label: 'Historial',
          icon: 'history',
          exact: false,
        },
      ],
    },
  ];

  // Cada enlace pertenece a una sección; solo se muestran las que esta persona puede usar
  const sectionOf = (href: string): AdminSection | null => {
    if (href === '/admin/contenido/nuevo') return 'contenido';
    const entry = (Object.entries(SECTION_HOME) as [AdminSection, string][]).find(([, home]) => home === href);
    return entry ? entry[0] : null;
  };
  const links = allLinks
    .map((group) => ({ ...group, items: group.items.filter((item) => {
      const section = sectionOf(item.href);
      return section !== null && sections.includes(section);
    }) }))
    .filter((group) => group.items.length > 0);

  const isLinkActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  };

  // El cajón del celular se cierra solo al cambiar de página y bloquea el scroll de fondo
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const initial = (adminEmail || 'A').charAt(0).toUpperCase();

  const brand = (
    <Link href="/admin" className="group flex items-center gap-3" aria-label="Libre de Ansiedad, inicio del panel">
      <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white shadow-[0_6px_18px_rgba(0,0,0,0.25)] transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3">
        <img src="/logo-mark.png" alt="" className="h-8 w-auto" />
        <SantaHat className="-right-3 -top-[18px] h-[30px] w-[34px]" />
      </span>
      <span className="leading-tight">
        <span className="block font-display text-[19px] text-white">Libre de Ansiedad</span>
        <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45">Panel</span>
      </span>
    </Link>
  );

  const nav = (onNavigate?: () => void) => (
    <div className="space-y-6">
      {links.map((section) => (
        <div key={section.group}>
          <span className="mb-2 block px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-white/35">{section.group}</span>
          <nav className="space-y-0.5">
            {section.items.map((item) => {
              const active = isLinkActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={`adm-nav-link flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] ${
                    active ? 'bg-white/[0.12] font-semibold text-white' : 'text-white/65 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span className={`material-symbols-outlined text-[20px] ${active ? 'text-white' : 'text-white/55'}`}>{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      ))}
    </div>
  );

  const account = (
    <div className="rounded-2xl bg-white/[0.06] p-3">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2b93d1] to-[#133a73] text-sm font-bold text-white ring-2 ring-white/15">
          {initial}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-white">{adminEmail}</p>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#7fc0ea]">{roleLabel}</p>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <Link
          href="/"
          target="_blank"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/[0.08] px-3 py-2 text-[12px] font-semibold text-white/80 transition-colors hover:bg-white/[0.14] hover:text-white"
        >
          <span className="material-symbols-outlined text-[16px]">open_in_new</span>
          Ver sitio
        </Link>
        <SignOutButton
          type="admin"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white/[0.08] px-3 py-2 text-[12px] font-semibold text-white/80 transition-colors hover:bg-[#d6006f]/25 hover:text-white"
        >
          <span className="material-symbols-outlined text-[16px]">logout</span>
          <span>Salir</span>
        </SignOutButton>
      </div>
    </div>
  );

  return (
    <>
      {/* Barra superior en celular */}
      <header className="sticky top-0 z-40 flex items-center justify-between bg-[#0b1f3a] px-4 py-3 shadow-lg md:hidden">
        {brand}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-xl bg-white/10 p-2 text-white transition-colors hover:bg-white/20"
          aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={mobileOpen}
        >
          <span className="material-symbols-outlined text-[24px]">{mobileOpen ? 'close' : 'menu'}</span>
        </button>
      </header>

      {/* Cajón del menú en celular */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="adm-drawer flex h-full w-[86%] max-w-[300px] flex-col gap-6 overflow-y-auto bg-[#0b1f3a] p-5 shadow-2xl adm-nav-scroll">
            <div className="flex items-center justify-between">
              {brand}
              <button onClick={() => setMobileOpen(false)} className="rounded-lg p-1.5 text-white/70 hover:bg-white/10" aria-label="Cerrar menú">
                <span className="material-symbols-outlined text-[22px]">close</span>
              </button>
            </div>
            <div className="flex-1">{nav(() => setMobileOpen(false))}</div>
            {account}
          </div>
          <div className="adm-fade flex-1 bg-[#0b1f3a]/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Menú lateral en computador */}
      <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 flex-col bg-[#0b1f3a] md:flex">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-20 -top-24 h-64 w-64 rounded-full bg-[#2b93d1]/20 blur-3xl" />
          <div className="absolute -bottom-24 -right-16 h-56 w-56 rounded-full bg-[#d6006f]/10 blur-3xl" />
        </div>
        <div className="relative px-6 pb-6 pt-7">{brand}</div>
        <div className="adm-nav-scroll relative min-h-0 flex-1 overflow-y-auto px-4 pb-4">{nav()}</div>
        <div className="relative border-t border-white/[0.08] p-4">{account}</div>
      </aside>
    </>
  );
}
