import Link from 'next/link';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { bogotaDayStart } from '@/lib/analytics';
import { StatsTabs } from './StatsTabs';

export const revalidate = 0;

interface Row { [k: string]: string | number | null }
interface Summary {
  totals: { pageviews: number; visitors: number; whatsapp: number; whatsappVisitors: number; subscribe: number };
  daily: { day: string; visitors: number; pageviews: number; whatsapp: number }[];
  sources: Row[];
  campaigns: Row[];
  ads: Row[];
  pages: Row[];
  countries: Row[];
  devices: Row[];
}

const PERIODS = [
  { days: 1, label: 'Hoy' },
  { days: 7, label: '7 días' },
  { days: 30, label: '30 días' },
  { days: 90, label: '90 días' },
];

const nf = new Intl.NumberFormat('es-CO');
const pct = (part: number, total: number) => (total > 0 ? `${Math.round((part / total) * 1000) / 10}%` : '—');
const regionNames = (() => {
  try {
    return new Intl.DisplayNames(['es'], { type: 'region' });
  } catch {
    return null;
  }
})();
const countryName = (code: string) => (code && code !== '—' ? regionNames?.of(code) || code : 'Sin dato');

function shortDay(day: string) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString('es-CO', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

/** Completa los días sin visitas para que la gráfica no salte fechas. */
function fillDays(daily: Summary['daily'], days: number) {
  const byDay = new Map(daily.map((d) => [d.day, d]));
  const out: Summary['daily'] = [];
  const today = new Date(bogotaDayStart());
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today.getTime() - i * 86400000 + 12 * 3600000);
    const key = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(date);
    out.push(byDay.get(key) || { day: key, visitors: 0, pageviews: 0, whatsapp: 0 });
  }
  return out;
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-black/10 bg-white p-5">
      <p className="text-xs font-semibold text-neutral-500">{label}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums text-neutral-900">{value}</p>
      {note && <p className="mt-1 text-xs text-neutral-500">{note}</p>}
    </div>
  );
}

function DailyChart({ data }: { data: Summary['daily'] }) {
  const max = Math.max(1, ...data.map((d) => d.visitors));
  const labelEvery = Math.ceil(data.length / 8);
  return (
    <section className="min-w-0 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
      <h2 className="text-sm font-bold text-neutral-900">Visitantes por día</h2>
      <div className="mt-5 flex gap-3">
        <div className="flex h-44 flex-col justify-between text-right text-[11px] tabular-nums text-neutral-400">
          <span>{nf.format(max)}</span>
          <span>0</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative flex h-44 items-end gap-[2px] border-b border-black/10">
            <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-black/5" />
            {data.map((d) => (
              <div key={d.day} className="group relative flex h-full flex-1 items-end justify-center" tabIndex={0}>
                <div
                  className="w-full max-w-[56px] rounded-t-[4px] bg-[#133a73] transition-opacity group-hover:opacity-80"
                  style={{ height: `${d.visitors ? Math.max(2, (d.visitors / max) * 100) : 0}%` }}
                />
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-neutral-900 px-3 py-2 text-[11px] leading-relaxed text-white shadow-lg group-hover:block group-focus:block">
                  <p className="font-semibold">{shortDay(d.day)}</p>
                  <p>{nf.format(d.visitors)} visitantes · {nf.format(d.pageviews)} páginas</p>
                  <p>{nf.format(d.whatsapp)} clics en WhatsApp</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex gap-[2px] text-[10px] text-neutral-400">
            {data.map((d, i) => (
              <span key={d.day} className="flex-1 truncate text-center">
                {data.length <= 1 || i % labelEvery === 0 ? shortDay(d.day) : ''}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Table({
  title,
  hint,
  head,
  rows,
  empty = 'Todavía no hay datos en este periodo.',
}: {
  title: string;
  hint?: string;
  head: string[];
  rows: (string | number)[][];
  empty?: string;
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-black/10 bg-white p-4 sm:p-5">
      <h2 className="text-sm font-bold text-neutral-900">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-neutral-500">{hint}</p>}
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-neutral-500">{empty}</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-[13px] sm:text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider text-neutral-500">
                {head.map((h, i) => (
                  <th key={h} className={`pb-2 font-semibold ${i ? 'whitespace-nowrap pl-3 text-right' : ''}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {r.map((c, i) => (
                    <td key={i} className={`py-2 ${i ? 'whitespace-nowrap pl-3 text-right tabular-nums text-neutral-700' : 'min-w-[110px] break-words pr-2 text-neutral-900 [overflow-wrap:anywhere]'}`}>
                      {typeof c === 'number' ? nf.format(c) : c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** Pide el resumen desde el inicio del primer día del periodo hasta ahora (hora de Colombia). */
async function loadSummary(days: number) {
  const from = new Date(new Date(bogotaDayStart()).getTime() - (days - 1) * 86400000).toISOString();
  const to = new Date(Date.now() + 60000).toISOString();
  return supabaseAdmin.rpc('analytics_summary', { p_from: from, p_to: to });
}

export default async function EstadisticasPage({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const { dias } = await searchParams;
  const days = PERIODS.some((p) => String(p.days) === dias) ? Number(dias) : 7;
  const { data, error } = await loadSummary(days);
  const missing = Boolean(error && /analytics|function|schema cache/i.test(error.message));
  const s = (data || null) as Summary | null;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <StatsTabs current="resumen" />
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-outline-variant/30 pb-6">
        <div>
          <h1 className="font-headline-md text-headline-md text-primary font-bold tracking-tight">Estadísticas</h1>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
            Visitas de la página, de dónde llegan y cuántas personas escriben por WhatsApp. Propias, sin cookies ni servicios externos.
          </p>
        </div>
        <nav className="flex rounded-full border border-black/10 bg-white p-1 text-sm">
          {PERIODS.map((p) => (
            <Link
              key={p.days}
              href={`/admin/estadisticas?dias=${p.days}`}
              className={`rounded-full px-4 py-1.5 font-semibold ${p.days === days ? 'bg-[#133a73] text-white' : 'text-neutral-600 hover:text-neutral-900'}`}
            >
              {p.label}
            </Link>
          ))}
        </nav>
      </div>

      {missing || !s ? (
        <div className="p-5 rounded-2xl border border-amber-300 bg-amber-50 text-amber-900 text-sm">
          <p className="font-bold">{missing ? 'Falta preparar la base de datos.' : 'No se pudieron cargar las estadísticas.'}</p>
          <p>{missing ? <>Ejecuta <code className="font-mono">supabase_estadisticas.sql</code> en Supabase → SQL Editor y recarga esta página.</> : error?.message}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Tile label="Visitantes" value={nf.format(s.totals.visitors)} note="Personas distintas por día" />
            <Tile label="Páginas vistas" value={nf.format(s.totals.pageviews)} note={s.totals.visitors ? `${(s.totals.pageviews / s.totals.visitors).toFixed(1)} por visitante` : undefined} />
            <Tile label="Escribieron por WhatsApp" value={nf.format(s.totals.whatsappVisitors)} note={`${pct(s.totals.whatsappVisitors, s.totals.visitors)} de los visitantes · ${nf.format(s.totals.whatsapp)} clics`} />
            <Tile label="Clics en suscribirse" value={nf.format(s.totals.subscribe)} note="Botones que llevan al pago de la membresía" />
          </div>

          <DailyChart data={fillDays(s.daily, days)} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Table
              title="De dónde llegan"
              head={['Fuente', 'Visitantes', 'WhatsApp', '% escribe']}
              rows={s.sources.map((r) => [String(r.source), Number(r.visitors), Number(r.whatsapp), pct(Number(r.whatsapp), Number(r.visitors))])}
            />
            <Table
              title="Campañas"
              hint="Enlaces de anuncios con utm_campaign (ver cómo abajo)."
              head={['Campaña', 'Visitantes', 'WhatsApp', '% escribe']}
              rows={s.campaigns.map((r) => [`${r.campaign} · ${r.source}`, Number(r.visitors), Number(r.whatsapp), pct(Number(r.whatsapp), Number(r.visitors))])}
              empty="Aún no llegan visitas con campaña marcada."
            />
          </div>

          {s.ads.length > 0 && (
            <Table
              title="Anuncios"
              hint="Según utm_content: cuál anuncio de cada campaña trae más personas que escriben."
              head={['Anuncio', 'Visitantes', 'WhatsApp', '% escribe']}
              rows={s.ads.map((r) => [`${r.ad_content} · ${r.campaign ?? 'sin campaña'}`, Number(r.visitors), Number(r.whatsapp), pct(Number(r.whatsapp), Number(r.visitors))])}
            />
          )}

          <Table
            title="Páginas"
            hint="Entradas: cuántas veces fue la primera página que vio la persona."
            head={['Página', 'Vistas', 'Visitantes', 'Entradas', 'WhatsApp']}
            rows={s.pages.map((r) => [String(r.path), Number(r.views), Number(r.visitors), Number(r.entries), Number(r.whatsapp)])}
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Table
              title="Países"
              head={['País', 'Visitantes', '%']}
              rows={s.countries.map((r) => [countryName(String(r.country)), Number(r.visitors), pct(Number(r.visitors), s.totals.visitors)])}
            />
            <Table
              title="Dispositivos"
              head={['Dispositivo', 'Visitantes', '%']}
              rows={s.devices.map((r) => [String(r.device), Number(r.visitors), pct(Number(r.visitors), s.totals.visitors)])}
            />
          </div>

          <section className="rounded-2xl border border-black/10 bg-neutral-50 p-5 text-sm leading-relaxed text-neutral-700">
            <h2 className="font-bold text-neutral-900">Cómo marcar los anuncios para ver cuál funciona</h2>
            <p className="mt-1">
              Los anuncios de Meta y Google ya se reconocen solos. Para ver además <strong>cada campaña y cada anuncio</strong>, agrega esto al
              final del enlace del anuncio. En Meta: campaña → anuncio → <em>Parámetros de URL</em>:
            </p>
            <pre className="mt-3 whitespace-pre-wrap break-all rounded-xl bg-white p-3 font-mono text-xs text-neutral-800 ring-1 ring-black/5">utm_source=facebook&amp;utm_medium=anuncio&amp;utm_campaign={'{{campaign.name}}'}&amp;utm_content={'{{ad.name}}'}</pre>
            <p className="mt-3">
              Para enlaces en YouTube, Instagram o WhatsApp, puedes armarlos a mano, por ejemplo:{' '}
              <code className="break-all font-mono text-xs">/psicoterapia-ansiedad-nelson?utm_source=youtube&amp;utm_campaign=video-ataques-de-panico</code>
            </p>
            <p className="mt-3 text-xs text-neutral-500">
              Las visitas desde los navegadores donde entras al panel no se cuentan, para no mezclar tus pruebas con las visitas reales.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
