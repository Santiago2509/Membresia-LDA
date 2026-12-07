'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { DIAL_CODES } from '@/lib/quizShared';

export const STATUS_LABELS: Record<string, string> = {
  nuevo: 'Nuevo',
  contactado: 'Contactado',
  agendado: 'Agendó cita',
  paciente: 'Paciente',
  descartado: 'Descartado',
};

const STATUS_COLORS: Record<string, string> = {
  nuevo: 'bg-blue-50 text-blue-800 border-blue-200',
  contactado: 'bg-amber-50 text-amber-800 border-amber-200',
  agendado: 'bg-violet-50 text-violet-800 border-violet-200',
  paciente: 'bg-green-50 text-green-800 border-green-200',
  descartado: 'bg-neutral-100 text-neutral-600 border-neutral-200',
};

async function patch(id: string, body: Record<string, unknown>) {
  const res = await fetch(`/api/admin/contacts/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return res.ok;
}

/** Selector de estado del contacto (se guarda al cambiarlo). */
export function StatusSelect({ id, value }: { id: string; value: string }) {
  const [status, setStatus] = useState(value);
  const [saving, setSaving] = useState(false);
  return (
    <select
      value={status}
      disabled={saving}
      aria-label="Estado del contacto"
      onChange={async (e) => {
        const prev = status;
        setStatus(e.target.value);
        setSaving(true);
        if (!(await patch(id, { status: e.target.value }))) setStatus(prev);
        setSaving(false);
      }}
      className={`rounded-full border px-3 py-1 text-xs font-bold ${STATUS_COLORS[status] || ''}`}
    >
      {Object.entries(STATUS_LABELS).map(([v, l]) => (
        <option key={v} value={v}>{l}</option>
      ))}
    </select>
  );
}

/** Notas internas del contacto. */
export function NotesEditor({ id, value }: { id: string; value: string }) {
  const [notes, setNotes] = useState(value);
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  return (
    <div>
      <textarea
        value={notes}
        onChange={(e) => {
          setNotes(e.target.value);
          setState('idle');
        }}
        rows={5}
        placeholder="Ej: Le escribí el 3 de dic, quiere cita en la tarde…"
        className="w-full rounded-xl border border-black/10 bg-white p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#133a73]/40"
      />
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          disabled={state === 'saving'}
          onClick={async () => {
            setState('saving');
            setState((await patch(id, { notes })) ? 'saved' : 'error');
          }}
          className="rounded-full bg-[#133a73] px-5 py-2 text-sm font-bold text-white disabled:opacity-40"
        >
          Guardar notas
        </button>
        {state === 'saved' && <span className="text-sm text-green-700">Guardado</span>}
        {state === 'error' && <span className="text-sm text-red-700">No se pudo guardar</span>}
      </div>
    </div>
  );
}

/** Borra el contacto y sus respuestas. */
export function DeleteContact({ id }: { id: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        if (!confirm('¿Borrar este contacto y todas sus respuestas? No se puede deshacer.')) return;
        const res = await fetch(`/api/admin/contacts/${id}`, { method: 'DELETE' });
        if (res.ok) router.push('/admin/contactos');
        else alert('No se pudo borrar.');
      }}
      className="text-sm font-semibold text-red-700 hover:underline"
    >
      Borrar contacto
    </button>
  );
}

/** Formulario para agregar un contacto a mano. */
export function AddContact() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [dial, setDial] = useState('57');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [source, setSource] = useState('WhatsApp');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const input = 'w-full rounded-xl border border-black/10 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#133a73]/40';

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm font-bold text-neutral-800">
        + Agregar contacto
      </button>
    );
  }
  return (
    <form
      className="w-full space-y-3 rounded-2xl border border-black/10 bg-white p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        const res = await fetch('/api/admin/contacts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, dial, phone, email, source }) });
        const data = await res.json().catch(() => ({}));
        setSaving(false);
        if (!res.ok) return setError(data.error || 'No se pudo guardar.');
        setOpen(false);
        setName('');
        setPhone('');
        setEmail('');
        router.refresh();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre" className={input} />
        <div className="grid grid-cols-[110px_1fr] gap-2">
          <select value={dial} onChange={(e) => setDial(e.target.value)} className={input} aria-label="Indicativo">
            {DIAL_CODES.map((d) => (
              <option key={d.code + d.label} value={d.code}>+{d.code}</option>
            ))}
          </select>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Teléfono" inputMode="tel" className={input} />
        </div>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo" type="email" className={input} />
        <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="¿De dónde llegó?" className={input} />
      </div>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="rounded-full bg-[#133a73] px-5 py-2 text-sm font-bold text-white disabled:opacity-40">
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-full border border-black/15 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50">Cancelar</button>
      </div>
    </form>
  );
}
