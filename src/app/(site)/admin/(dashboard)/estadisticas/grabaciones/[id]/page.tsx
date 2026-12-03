import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { formatDuration } from '@/lib/replay';
import { StatsTabs } from '../../StatsTabs';
import { RecordingPlayer } from './RecordingPlayer';

export const revalidate = 0;

const DEVICE_LABEL: Record<string, string> = { desktop: 'Computador', tablet: 'Tableta', mobile: 'Celular' };

export default async function GrabacionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data: rec } = await supabaseAdmin
    .from('session_recordings')
    .select('id, created_at, device, country, source, entry_path, pages, first_ts, last_ts, clicks, whatsapp, width, height')
    .eq('id', id)
    .maybeSingle();
  if (!rec) notFound();

  const fmt = new Intl.DateTimeFormat('es-CO', { timeZone: 'America/Bogota', dateStyle: 'long', timeStyle: 'short' });
  const duration = rec.first_ts && rec.last_ts ? rec.last_ts - rec.first_ts : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <StatsTabs current="grabaciones" />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/admin/estadisticas/grabaciones" className="text-sm font-semibold text-neutral-500 hover:text-neutral-900">← Todas las grabaciones</Link>
          <h1 className="mt-2 font-headline-md text-headline-md text-primary font-bold tracking-tight">Grabación del {fmt.format(new Date(rec.created_at))}</h1>
          <p className="mt-1 text-sm text-neutral-600">
            {DEVICE_LABEL[rec.device || ''] || 'Dispositivo desconocido'} · {formatDuration(duration)} · {rec.clicks} clics · Origen: {rec.source || '—'}
            {rec.whatsapp && <span className="ml-2 rounded-full bg-[#1fae5b]/10 px-2 py-0.5 text-xs font-bold text-[#138a47]">Escribió por WhatsApp</span>}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_260px]">
        <RecordingPlayer id={rec.id} width={rec.width || 1280} height={rec.height || 800} />
        <aside className="space-y-4">
          <section className="rounded-2xl border border-black/10 bg-white p-4">
            <h2 className="text-sm font-bold text-neutral-900">Recorrido</h2>
            <ol className="mt-3 space-y-2 text-sm">
              {(rec.pages as string[]).map((p, i) => (
                <li key={`${p}-${i}`} className="flex gap-2">
                  <span className="w-5 shrink-0 text-right tabular-nums text-neutral-400">{i + 1}.</span>
                  <span className="min-w-0 break-words text-neutral-800 [overflow-wrap:anywhere]">{p}</span>
                </li>
              ))}
            </ol>
          </section>
          <p className="text-xs leading-relaxed text-neutral-500">
            Los campos de texto aparecen con asteriscos: lo que la persona escribió nunca se graba. Las partes en pausa se saltan
            automáticamente.
          </p>
        </aside>
      </div>
    </div>
  );
}
