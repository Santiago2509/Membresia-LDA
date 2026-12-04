import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { ADMIN_EMAILS } from '@/lib/membership';
import { requireSection } from '@/lib/authAdmin';
import { AdminsManager, type AdminRow } from './AdminsManager';

export const revalidate = 0;

export default async function AdministradoresPage() {
  const auth = await requireSection('administradores');
  const { data, error } = await supabaseAdmin
    .from('admins')
    .select('id, email, full_name, role, sections, created_at, created_by')
    .order('created_at', { ascending: true });
  const missing = Boolean(error && /role|sections|created|column/i.test(error.message));
  const rows = ((data || []) as AdminRow[]).filter((r) => !ADMIN_EMAILS.includes((r.email || '').toLowerCase()));

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div>
        <h1 className="font-headline-md text-headline-md text-primary font-bold tracking-tight">Administradores</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
          Quién entra al panel y qué secciones puede usar. Solo los super administradores ven esta página.
        </p>
      </div>
      {missing ? (
        <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-sm">
          <p className="font-bold">Falta preparar la base de datos.</p>
          <p>Ejecuta <code className="font-mono">supabase_administradores.sql</code> en Supabase → SQL Editor y recarga esta página.</p>
        </div>
      ) : (
        <AdminsManager rows={rows} fixed={ADMIN_EMAILS} me={auth.user?.id || ''} />
      )}
    </div>
  );
}
