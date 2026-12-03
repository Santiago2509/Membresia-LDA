import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { bogotaDayStart } from '@/lib/analytics';
import { StatsTabs } from '../StatsTabs';
import { HeatmapViewer, type HeatClick, type HeatScroll } from './HeatmapViewer';

export const revalidate = 0;

const PERIODS = [
  { days: 7, label: '7 días' },
  { days: 30, label: '30 días' },
  { days: 90, label: '90 días' },
];
const DEVICES = [
  { key: 'desktop', label: 'Computador' },
  { key: 'tablet', label: 'Tableta' },
  { key: 'mobile', label: 'Celular' },
] as const;
const MODES = [
  { key: 'clics', label: 'Clics' },
  { key: 'scroll', label: 'Hasta dónde bajan' },
] as const;

const nf = new Intl.NumberFormat('es-CO');

/** Desde el inicio del primer día del periodo (hora de Colombia) hasta ahora. */
function periodRange(days: number) {
  return {
    from: new Date(new Date(bogotaDayStart()).getTime() - (days - 1) * 86400000).toISOString(),
    to: new Date(Date.now() + 60000).toISOString(),
  };
}

type Search = { pagina?: string; disp?: string; modo?: string; dias?: string };

export default async function MapasPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const days = PERIODS.some((p) => String(p.days) === sp.dias) ? Number(sp.dias) : 30;
  const device = DEVICES.find((d) => d.key === sp.disp)?.key || 'desktop';
  const mode = MODES.find((m) => m.key === sp.modo)?.key || 'clics';
  const { from, to } = periodRange(days);

  const { data: pagesData, error } = await supabaseAdmin.rpc('heatmap_pages', { p_from: from, p_to: to });
  const missing = Boolean(error && /heatmap|function|schema cache/i.test(error.message));
  const pages = (pagesData || []) as { path: string; clicks: number; views: number }[];
  const path = sp.pagina && sp.pagina.startsWith('/') ? sp.pagina : pages[0]?.path || null;

  let clicks: HeatClick[] = [];
  let scrolls: HeatScroll[] = [];
  if (path && !missing) {
    const [c, s] = await Promise.all([
      supabaseAdmin
        .from('heatmap_clicks')
        .select('selector, rx, ry, x, y, page_h, label')
        .eq('path', path)
        .eq('device', device)
        .gte('created_at', from)
        .order('created_at', { ascending: false })
        .limit(5000),
      supabaseAdmin
        .from('heatmap_scrolls')
        .select('depth, page_h')
        .eq('path', path)
        .eq('device', device)
        .gte('created_at', from)
        .order('created_at', { ascending: false })
        .limit(5000),
    ]);
    clicks = (c.data || []) as HeatClick[];
    scrolls = (s.data || []) as HeatScroll[];
  }

  // Elementos con más clics (por el texto del botón o enlace)
  const byLabel = new Map<string, number>();
  for (const c of clicks) {
    const key = c.label || '(sin texto)';
    byLabel.set(key, (byLabel.get(key) || 0) + 1);
  }
  const topLabels = [...byLabel.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);

  const link = (patch: Partial<Search>) => {
    const q = new URLSearchParams();
    const merged = { pagina: path || undefined, disp: device, modo: mode, dias: String(days), ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) q.set(k, v);
    return `/admin/estadisticas/mapas?${q.toString()}`;
  };
  const pill = (active: boolean) =>
    `rounded-full px-4 py-1.5 font-semibold ${active ? 'bg-[#133a73] text-white' : 'text-neutral-600 hover:text-neutral-900'}`;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <StatsTabs current="mapas" />
      <div>
        <h1 className="font-headline-md text-headline-md text-primary font-bold tracking-tight">Mapas de calor</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
          Dónde hace clic la gente y hasta dónde baja en cada página. Anónimo: no se sabe quién es cada persona. Tus propias
          visitas no cuentan.
        </p>
      </div>

      {missing ? (
        <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-sm">
          <p className="font-bold">Falta preparar la base de datos.</p>
          <p>
            Ejecuta <code className="font-mono">supabase_mapas_calor.sql</code> en Supabase → SQL Editor y recarga esta página.
          </p>
        </div>
      ) : pages.length === 0 ? (
        <div className="rounded-2xl border border-black/10 bg-white p-8 text-center text-sm text-neutral-600">
          Todavía no hay datos en este periodo. Los mapas se llenan solos a medida que la gente visita la página.
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-black/10 bg-white p-4 lg:flex-row lg:flex-wrap lg:items-center">
            <form action="/admin/estadisticas/mapas" className="flex min-w-0 flex-1 items-center gap-2">
              <input type="hidden" name="disp" value={device} />
              <input type="hidden" name="modo" value={mode} />
              <input type="hidden" name="dias" value={days} />
              <label className="text-xs font-semibold text-neutral-500" htmlFor="pagina">Página</label>
              <select
                id="pagina"
                name="pagina"
                defaultValue={path || ''}
                className="min-w-0 flex-1 rounded-xl border border-black/15 bg-white px-3 py-2 text-sm"
              >
                {pages.map((p) => (
                  <option key={p.path} value={p.path}>
                    {p.path} · {nf.format(p.views)} visitas · {nf.format(p.clicks)} clics
                  </option>
                ))}
              </select>
              <button className="rounded-xl bg-[#133a73] px-4 py-2 text-sm font-semibold text-white">Ver</button>
            </form>
            <nav className="flex rounded-full border border-black/10 bg-white p-1 text-sm">
              {DEVICES.map((d) => (
                <Link key={d.key} href={link({ disp: d.key })} className={pill(d.key === device)}>{d.label}</Link>
              ))}
            </nav>
            <nav className="flex rounded-full border border-black/10 bg-white p-1 text-sm">
              {MODES.map((m) => (
                <Link key={m.key} href={link({ modo: m.key })} className={pill(m.key === mode)}>{m.label}</Link>
              ))}
            </nav>
            <nav className="flex rounded-full border border-black/10 bg-white p-1 text-sm">
              {PERIODS.map((p) => (
                <Link key={p.days} href={link({ dias: String(p.days) })} className={pill(p.days === days)}>{p.label}</Link>
              ))}
            </nav>
          </div>

          {path && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
              <HeatmapViewer key={`${path}|${device}|${mode}`} path={path} device={device} mode={mode} clicks={clicks} scrolls={scrolls} />
              <aside className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-black/10 bg-white p-4">
                    <p className="text-xs font-semibold text-neutral-500">Visitas medidas</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums">{nf.format(scrolls.length)}</p>
                  </div>
                  <div className="rounded-2xl border border-black/10 bg-white p-4">
                    <p className="text-xs font-semibold text-neutral-500">Clics</p>
                    <p className="mt-1 text-2xl font-bold tabular-nums">{nf.format(clicks.length)}</p>
                  </div>
                </div>
                <section className="rounded-2xl border border-black/10 bg-white p-4">
                  <h2 className="text-sm font-bold text-neutral-900">Lo que más tocan</h2>
                  {topLabels.length === 0 ? (
                    <p className="mt-3 text-sm text-neutral-500">Sin clics en este dispositivo y periodo.</p>
                  ) : (
                    <ol className="mt-3 space-y-2 text-sm">
                      {topLabels.map(([label, n]) => (
                        <li key={label} className="flex items-start justify-between gap-3">
                          <span className="min-w-0 break-words text-neutral-800 [overflow-wrap:anywhere]">{label}</span>
                          <span className="shrink-0 tabular-nums font-semibold text-neutral-600">{nf.format(n)}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
                <p className="text-xs leading-relaxed text-neutral-500">
                  Rojo es donde más se concentra; azul, donde menos. La página se muestra como se ve hoy, así que si cambiaste el
                  diseño hace poco, algunos clics viejos pueden quedar corridos.
                </p>
              </aside>
            </div>
          )}
        </>
      )}
    </div>
  );
}
