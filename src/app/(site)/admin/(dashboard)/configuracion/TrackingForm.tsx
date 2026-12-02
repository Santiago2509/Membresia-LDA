'use client';

import { useState } from 'react';
import type { TrackingSettings } from '@/lib/siteSettings';

export default function TrackingForm({ initial }: { initial: TrackingSettings }) {
  const [meta, setMeta] = useState(initial.metaPixelId);
  const [google, setGoogle] = useState(initial.googleTagIds.join(', '));
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tracking: { metaPixelId: meta, googleTagIds: google } }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setStatus({ ok: false, text: data.error || 'No se pudo guardar.' });
      else {
        setMeta(data.tracking.metaPixelId);
        setGoogle(data.tracking.googleTagIds.join(', '));
        setStatus({ ok: true, text: 'Guardado. Los cambios se ven en la página en unos 5 minutos.' });
      }
    } catch {
      setStatus({ ok: false, text: 'No hubo respuesta del servidor.' });
    } finally {
      setSaving(false);
    }
  };

  const input =
    'w-full px-4 py-2.5 bg-neutral-50 rounded-xl border border-black/10 focus:outline-none focus:ring-2 focus:ring-[#133a73]/40 text-sm font-mono';

  return (
    <section className="space-y-6 rounded-2xl border border-black/10 bg-white p-6">
      <div>
        <label className="text-sm font-bold text-neutral-900">Píxel de Meta (Facebook e Instagram)</label>
        <input value={meta} onChange={(e) => setMeta(e.target.value)} placeholder="Ej: 2240183352845347" className={`${input} mt-1.5`} />
        <p className="mt-1.5 text-xs text-neutral-500">
          Solo el número. Está en Meta → Administrador de eventos → tu píxel. Déjalo vacío para no usarlo.
        </p>
      </div>
      <div>
        <label className="text-sm font-bold text-neutral-900">Google Analytics / Google Ads</label>
        <input value={google} onChange={(e) => setGoogle(e.target.value)} placeholder="Ej: G-ABC123XYZ, AW-123456789" className={`${input} mt-1.5`} />
        <p className="mt-1.5 text-xs text-neutral-500">
          Uno o varios IDs separados por coma: los de Analytics empiezan por <code>G-</code> y los de Google Ads por <code>AW-</code>.
        </p>
      </div>
      <div className="rounded-xl bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-600">
        Cada vez que alguien toca un botón de WhatsApp se registra como <strong>“Contacto”</strong> en Meta y como{' '}
        <strong>“whatsapp_click”</strong> en Google, para que las campañas puedan medir y optimizar por personas que escriben.
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={save} disabled={saving} className="rounded-full bg-[#133a73] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-40">
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
        {status && <p className={`text-sm ${status.ok ? 'text-green-700' : 'text-red-700'}`}>{status.text}</p>}
      </div>
    </section>
  );
}
