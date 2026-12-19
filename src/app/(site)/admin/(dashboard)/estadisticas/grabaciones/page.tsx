import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { Pagination, pageSlice, readPage } from '@/components/admin/Pagination';
import { bogotaDayStart } from '@/lib/analytics';
import { RECORDING_RETENTION_DAYS, formatDuration } from '@/lib/replay';
import { StatsTabs } from '../StatsTabs';

export const revalidate = 0;

interface Rec {
  id: string;
  created_at: string;
  device: string | null;
  country: string | null;
  source: string | null;
  entry_path: string;
  pages: string[];
  first_ts: number | null;
  last_ts: number | null;
  clicks: number;
  whatsapp: boolean;
}

const PERIODS = [
  { days: 1, label: 'Hoy' },
  { days: 7, label: '7 días' },
  { days: 30, label: '30 días' },
];
const DEVICE_LABEL: Record<string, string> = { desktop: 'Computador', tablet: 'Tableta', mobile: 'Celular' };
const regionNames = (() => {
  try {
    return new Intl.DisplayNames(['es'], { type: 'region' });
  } catch {
    return null;
  }
})();

type Search = { dias?: string; wa?: string; disp?: string; cortas?: string; pagina?: string };

export default async function GrabacionesPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const days = PERIODS.some((p) => String(p.days) === sp.dias) ? Number(sp.dias) : 7;
  const onlyWa = sp.wa === '1';
  const showShort = sp.cortas === '1';
  const device = sp.disp && DEVICE_LABEL[sp.disp] ? sp.disp : '';
  const from = new Date(new Date(bogotaDayStart()).getTime() - (days - 1) * 86400000).toISOString();

  let query = supabaseAdmin
    .from('session_recordings')
    .select('id, created_at, device, country, source, entry_path, pages, first_ts, last_ts, clicks, whatsapp')
    .gte('created_at', from)
    .order('created_at', { ascending: false })
    .limit(200);
  if (onlyWa) query = query.eq('whatsapp', true);
  if (device) query = query.eq('device', device);
  const { data, error } = await query;
  const missing = Boolean(error && /session_recordings|schema cache|relation/i.test(error.message));
  const all = (data || []) as Rec[];
  const duration = (r: Rec) => (r.first_ts && r.last_ts ? r.last_ts - r.first_ts : 0);
  // Las de menos de 5 segundos casi nunca dicen nada: se ocultan salvo que se pidan
  const rows = showShort ? all : all.filter((r) => duration(r) >= 5000 || r.clicks > 0);
  const view = pageSlice(rows, readPage(sp.pagina), 25);

  const link = (patch: Partial<Search>) => {
    const q = new URLSearchParams();
    const merged: Search = { dias: String(days), wa: onlyWa ? '1' : undefined, disp: device || undefined, cortas: showShort ? '1' : undefined, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) q.set(k, v);
    return `/admin/estadisticas/grabaciones?${q.toString()}`;
  };
  const pill = (active: boolean) =>
    `rounded-full px-4 py-1.5 font-semibold ${active ? 'bg-[#133a73] text-white' : 'text-neutral-600 hover:text-neutral-900'}`;
  const fmtDate = new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <StatsTabs current="grabaciones" />
      <div>
        <h1 className="font-headline-md text-headline-md text-primary font-bold tracking-tight">Grabaciones de sesión</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
          Mira cómo navegó cada persona: por dónde pasó el mouse, qué tocó y hasta dónde bajó. Solo de quien aceptó las cookies de
          estadísticas; lo que escriben en los campos se oculta. Se borran solas a los {RECORDING_RETENTION_DAYS} días.
        </p>
      </div>

      {missing ? (
        <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-sm">
          <p className="font-bold">Falta preparar la base de datos.</p>
          <p>
            Ejecuta <code className="font-mono">supabase_mapas_calor.sql</code> en Supabase → SQL Editor y recarga esta página.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <nav className="flex rounded-full border border-black/10 bg-white p-1 text-sm">
              {PERIODS.map((p) => (
                <Link key={p.days} href={link({ dias: String(p.days) })} className={pill(p.days === days)}>{p.label}</Link>
              ))}
            </nav>
            <nav className="flex rounded-full border border-black/10 bg-white p-1 text-sm">
              <Link href={link({ disp: undefined })} className={pill(!device)}>Todos</Link>
              {Object.entries(DEVICE_LABEL).map(([k, v]) => (
                <Link key={k} href={link({ disp: k })} className={pill(device === k)}>{v}</Link>
              ))}
            </nav>
            <Link href={link({ wa: onlyWa ? undefined : '1' })} className={`rounded-full border px-4 py-2 text-sm font-semibold ${onlyWa ? 'border-[#1fae5b] bg-[#1fae5b] text-white' : 'border-black/10 bg-white text-neutral-700'}`}>
              Solo las que escribieron por WhatsApp
            </Link>
            <Link href={link({ cortas: showShort ? undefined : '1' })} className="text-sm font-semibold text-neutral-500 underline underline-offset-4">
              {showShort ? 'Ocultar visitas muy cortas' : 'Mostrar también visitas muy cortas'}
            </Link>
          </div>

          {rows.length === 0 ? (
            <div className="rounded-2xl border border-black/10 bg-white p-8 text-center text-sm text-neutral-600">
              Todavía no hay grabaciones en este periodo. Aparecen solas cuando alguien acepta las cookies y navega la página.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-black/10 bg-white">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-black/10 text-left text-[11px] uppercase tracking-wider text-neutral-500">
                    <th className="px-4 py-3 font-semibold">Fecha</th>
                    <th className="px-4 py-3 font-semibold">Entró por</th>
                    <th className="px-4 py-3 font-semibold">Duración</th>
                    <th className="px-4 py-3 font-semibold">Páginas</th>
                    <th className="px-4 py-3 font-semibold">Dispositivo</th>
                    <th className="px-4 py-3 font-semibold">Origen</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {view.items.map((r) => (
                    <tr key={r.id} className="hover:bg-neutral-50">
                      <td className="whitespace-nowrap px-4 py-3 text-neutral-700">{fmtDate.format(new Date(r.created_at))}</td>
                      <td className="max-w-[260px] px-4 py-3">
                        <span className="block truncate font-medium text-neutral-900" title={r.entry_path}>{r.entry_path}</span>
                        {r.whatsapp && <span className="mt-1 inline-block rounded-full bg-[#1fae5b]/10 px-2 py-0.5 text-[11px] font-bold text-[#138a47]">Escribió por WhatsApp</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-neutral-700">{formatDuration(duration(r))}</td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-neutral-700">{r.pages.length} · {r.clicks} clics</td>
                      <td className="whitespace-nowrap px-4 py-3 text-neutral-700">
                        {DEVICE_LABEL[r.device || ''] || '—'}
                        {r.country && <span className="text-neutral-400"> · {regionNames?.of(r.country) || r.country}</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-neutral-700">{r.source || '—'}</td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/admin/estadisticas/grabaciones/${r.id}`} className="inline-flex items-center rounded-full bg-[#133a73] px-4 py-1.5 text-xs font-semibold text-white">
                          ▶ Ver
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="border-t border-outline-variant/30 px-4 py-2">
                <Pagination
                  basePath="/admin/estadisticas/grabaciones"
                  page={view.page}
                  totalPages={view.totalPages}
                  total={view.total}
                  pageSize={25}
                  params={{ dias: String(days), wa: onlyWa ? '1' : undefined, disp: device || undefined, cortas: showShort ? '1' : undefined }}
                  label="grabaciones"
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
