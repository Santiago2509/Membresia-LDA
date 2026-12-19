import Link from 'next/link';
import { Pagination, pageSlice, readPage } from '@/components/admin/Pagination';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { requireSection } from '@/lib/authAdmin';
import { ADMIN_SECTIONS } from '@/lib/adminAccess';

export const revalidate = 0;

interface Activity {
  id: number;
  created_at: string;
  actor_email: string | null;
  action: string;
  section: string;
  target_label: string | null;
  details: Record<string, unknown> | null;
}

const PERIODS = [
  { days: 1, label: 'Hoy' },
  { days: 7, label: '7 días' },
  { days: 30, label: '30 días' },
  { days: 365, label: '1 año' },
];
const SECTION_LABEL: Record<string, string> = {
  ...Object.fromEntries(ADMIN_SECTIONS.map((s) => [s.key, s.label])),
  administradores: 'Administradores',
  historial: 'Historial',
};
const ACTION_COLOR: Record<string, string> = {
  creó: 'bg-emerald-50 text-emerald-800',
  importó: 'bg-emerald-50 text-emerald-800',
  activó: 'bg-emerald-50 text-emerald-800',
  borró: 'bg-red-50 text-red-800',
  desactivó: 'bg-red-50 text-red-800',
};

function detailText(d: Activity['details']): string {
  if (!d) return '';
  return Object.entries(d)
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`)
    .join(' · ');
}

/** Desde el inicio del primer día del periodo (hora de Colombia). */
function since(days: number) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
  return new Date(new Date(`${today}T00:00:00-05:00`).getTime() - (days - 1) * 86400000).toISOString();
}

type Search = { dias?: string; quien?: string; seccion?: string; pagina?: string };

export default async function HistorialPage({ searchParams }: { searchParams: Promise<Search> }) {
  await requireSection('historial');
  const sp = await searchParams;
  const days = PERIODS.some((p) => String(p.days) === sp.dias) ? Number(sp.dias) : 30;
  const who = sp.quien || '';
  const section = sp.seccion && SECTION_LABEL[sp.seccion] ? sp.seccion : '';

  let query = supabaseAdmin
    .from('admin_activity')
    .select('id, created_at, actor_email, action, section, target_label, details')
    .gte('created_at', since(days))
    .order('created_at', { ascending: false })
    .limit(500);
  if (who) query = query.eq('actor_email', who);
  if (section) query = query.eq('section', section);

  const [{ data, error }, { data: people }] = await Promise.all([
    query,
    supabaseAdmin.from('admin_activity').select('actor_email').gte('created_at', since(365)).limit(5000),
  ]);
  const missing = Boolean(error && /admin_activity|schema cache|relation/i.test(error.message));
  const rows = (data || []) as Activity[];
  const view = pageSlice(rows, readPage(sp.pagina), 30);
  const actors = [...new Set((people || []).map((p) => p.actor_email).filter(Boolean) as string[])].sort();

  const link = (patch: Partial<Search>) => {
    const q = new URLSearchParams();
    const merged: Search = { dias: String(days), quien: who || undefined, seccion: section || undefined, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) q.set(k, v);
    return `/admin/historial?${q.toString()}`;
  };
  const pill = (active: boolean) =>
    `rounded-full px-4 py-1.5 font-semibold ${active ? 'bg-[#133a73] text-white' : 'text-neutral-600 hover:text-neutral-900'}`;
  const fmt = new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div>
        <h1 className="font-headline-md text-headline-md text-primary font-bold tracking-tight">Historial</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
          Qué hizo cada administrador en el panel y cuándo. Solo los super administradores ven esta página.
        </p>
      </div>

      {missing ? (
        <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-sm">
          <p className="font-bold">Falta preparar la base de datos.</p>
          <p>Ejecuta <code className="font-mono">supabase_administradores.sql</code> en Supabase → SQL Editor y recarga esta página.</p>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-black/10 bg-white p-4 lg:flex-row lg:flex-wrap lg:items-center">
            <nav className="flex rounded-full border border-black/10 bg-white p-1 text-sm">
              {PERIODS.map((p) => (
                <Link key={p.days} href={link({ dias: String(p.days) })} className={pill(p.days === days)}>{p.label}</Link>
              ))}
            </nav>
            <form action="/admin/historial" className="flex flex-wrap items-center gap-2 text-sm">
              <input type="hidden" name="dias" value={days} />
              <select name="quien" defaultValue={who} className="rounded-xl border border-black/15 bg-white px-3 py-2">
                <option value="">Todas las personas</option>
                {actors.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
              <select name="seccion" defaultValue={section} className="rounded-xl border border-black/15 bg-white px-3 py-2">
                <option value="">Todas las secciones</option>
                {Object.entries(SECTION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <button className="rounded-xl bg-[#133a73] px-4 py-2 font-semibold text-white">Filtrar</button>
            </form>
          </div>

          {rows.length === 0 ? (
            <div className="rounded-2xl border border-black/10 bg-white p-8 text-center text-sm text-neutral-600">
              No hay acciones registradas con estos filtros.
            </div>
          ) : (
            <ol className="divide-y divide-black/5 overflow-hidden rounded-2xl border border-black/10 bg-white">
              {view.items.map((r) => (
                <li key={r.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-start sm:gap-4">
                  <span className="w-32 shrink-0 text-xs tabular-nums text-neutral-500 sm:pt-0.5">{fmt.format(new Date(r.created_at))}</span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="text-neutral-800">
                      <strong className="font-semibold text-neutral-900">{r.actor_email || 'Desconocido'}</strong>{' '}
                      <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${ACTION_COLOR[r.action] || 'bg-blue-50 text-blue-800'}`}>{r.action}</span>{' '}
                      en <span className="font-semibold">{SECTION_LABEL[r.section] || r.section}</span>
                      {r.target_label && <>: <span className="break-words [overflow-wrap:anywhere]">«{r.target_label}»</span></>}
                    </p>
                    {r.details && <p className="mt-1 break-words text-xs text-neutral-500 [overflow-wrap:anywhere]">{detailText(r.details)}</p>}
                  </div>
                </li>
              ))}
            </ol>
          )}
          <Pagination
            basePath="/admin/historial"
            page={view.page}
            totalPages={view.totalPages}
            total={view.total}
            pageSize={30}
            params={{ dias: String(days), quien: who || undefined, seccion: section || undefined }}
            label="acciones"
          />
          {rows.length === 500 && <p className="text-xs text-neutral-500">Se muestran las 500 acciones más recientes. Usa los filtros para ver más atrás.</p>}
        </>
      )}
    </div>
  );
}
