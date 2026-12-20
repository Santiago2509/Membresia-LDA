import { redirect } from 'next/navigation';
import { verifyAdmin } from '@/lib/authAdmin';
import { AdminNav } from './AdminNav';
import { ROLE_LABEL } from '@/lib/adminAccess';
import { IgnoreThisBrowser } from '@/components/SiteAnalytics';
import { Snowfall } from './Snowfall';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const auth = await verifyAdmin();

  if (!auth) {
    redirect('/admin/login');
  }

  const adminEmail = auth.profile?.email || auth.user?.email || '';

  return (
    <div className="adm-shell flex min-h-screen flex-col font-body-md text-on-surface md:flex-row">
      {/* Menú (lateral en computador, barra superior en celular) */}
      <AdminNav adminEmail={adminEmail || ''} sections={auth.access.sections} roleLabel={ROLE_LABEL[auth.access.role]} />
      {/* Las visitas de quien administra no se cuentan en las estadísticas */}
      <IgnoreThisBrowser />
      {/* Nieve de fondo en temporada navideña (1 dic – 6 ene) */}
      <Snowfall />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-[#e4ecf7] to-transparent" />
        <main className="relative z-10 flex-1 px-4 py-6 sm:px-6 md:px-10 md:py-10">{children}</main>
      </div>
    </div>
  );
}
