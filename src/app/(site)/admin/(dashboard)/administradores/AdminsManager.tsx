'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ADMIN_SECTIONS, EDITOR_DEFAULT, ROLE_LABEL, type AdminRole } from '@/lib/adminAccess';

export interface AdminRow {
  id: string;
  email: string | null;
  full_name: string | null;
  role: AdminRole | null;
  sections: string[] | null;
  created_at: string | null;
  created_by: string | null;
}

const ROLE_HELP: Record<AdminRole, string> = {
  super: 'Todo el panel, más Administradores e Historial.',
  admin: 'Todo el panel, menos Administradores e Historial.',
  editor: 'Solo las secciones que marques (por defecto, el contenido).',
};

const input = 'w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-sm focus:border-[#133a73] focus:outline-none';

function SectionPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const groups = [...new Set(ADMIN_SECTIONS.map((s) => s.group))];
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {groups.map((g) => (
        <fieldset key={g} className="rounded-xl bg-neutral-50 p-3">
          <legend className="px-1 text-[11px] font-bold uppercase tracking-wider text-neutral-500">{g}</legend>
          {ADMIN_SECTIONS.filter((s) => s.group === g).map((s) => (
            <label key={s.key} className="flex items-center gap-2 py-1 text-sm">
              <input
                type="checkbox"
                checked={value.includes(s.key)}
                onChange={(e) => onChange(e.target.checked ? [...value, s.key] : value.filter((v) => v !== s.key))}
              />
              {s.label}
              {(s.key === 'contactos' || s.key === 'suscriptores' || s.key === 'pagos') && (
                <span className="text-[11px] text-amber-700">datos personales</span>
              )}
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  );
}

/** Formulario para agregar o editar un administrador. */
function AdminForm({ initial, onDone, isMe }: { initial?: AdminRow; onDone: () => void; isMe?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState(initial?.email || '');
  const [name, setName] = useState(initial?.full_name || '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AdminRole>(initial?.role || 'editor');
  const [sections, setSections] = useState<string[]>(initial?.sections?.length ? initial.sections : [...EDITOR_DEFAULT]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showPass, setShowPass] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await fetch(initial ? `/api/admin/admins/${initial.id}` : '/api/admin/admins', {
      method: initial ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, password: password || undefined, role, sections: role === 'editor' ? sections : undefined }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setError(data.error || 'No se pudo guardar.');
      return;
    }
    onDone();
    router.refresh();
  };

  return (
    <form onSubmit={save} className="space-y-4" autoComplete="off">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-semibold text-neutral-700">Nombre</span>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Juan Manuel" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-semibold text-neutral-700">Correo</span>
          <input className={input} type="email" required disabled={!!initial} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="correo@gmail.com" />
        </label>
        <label className="space-y-1 text-sm sm:col-span-2">
          <span className="font-semibold text-neutral-700">
            {initial ? 'Nueva contraseña (déjalo vacío para no cambiarla)' : 'Contraseña'}
          </span>
          <div className="flex gap-2">
            <input
              className={input}
              type={showPass ? 'text' : 'password'}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={initial ? '••••••' : 'Mínimo 6 caracteres'}
            />
            <button type="button" onClick={() => setShowPass(!showPass)} className="shrink-0 rounded-xl border border-black/15 px-3 text-xs font-semibold text-neutral-600">
              {showPass ? 'Ocultar' : 'Ver'}
            </button>
          </div>
          {!initial && <span className="block text-xs text-neutral-500">La cuenta queda lista para entrar con esta contraseña. No se envía ningún correo. Si la persona ya tiene cuenta, se le cambia la contraseña por esta.</span>}
        </label>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-neutral-700">Tipo</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(Object.keys(ROLE_LABEL) as AdminRole[]).map((r) => (
            <label key={r} className={`cursor-pointer rounded-xl border p-3 text-sm ${role === r ? 'border-[#133a73] bg-[#133a73]/5' : 'border-black/10'} ${isMe && r !== 'super' ? 'opacity-40' : ''}`}>
              <input type="radio" name="role" className="mr-2" checked={role === r} disabled={isMe && r !== 'super'} onChange={() => setRole(r)} />
              <span className="font-semibold">{ROLE_LABEL[r]}</span>
              <span className="mt-1 block text-xs text-neutral-500">{ROLE_HELP[r]}</span>
            </label>
          ))}
        </div>
      </div>

      {role === 'editor' && (
        <div className="space-y-2">
          <p className="text-sm font-semibold text-neutral-700">Secciones que puede usar</p>
          <SectionPicker value={sections} onChange={setSections} />
        </div>
      )}

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <div className="flex gap-2">
        <button disabled={busy} className="rounded-full bg-[#133a73] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
          {busy ? 'Guardando…' : initial ? 'Guardar cambios' : 'Agregar administrador'}
        </button>
        <button type="button" onClick={onDone} className="rounded-full border border-black/15 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50">Cancelar</button>
      </div>
    </form>
  );
}

export function AdminsManager({ rows, fixed, me }: { rows: AdminRow[]; fixed: string[]; me: string }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const remove = async (row: AdminRow) => {
    if (!confirm(`¿Quitar el acceso al panel a ${row.email}? Su cuenta sigue existiendo.`)) return;
    const res = await fetch(`/api/admin/admins/${row.id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) alert(data.error || 'No se pudo quitar.');
    router.refresh();
  };

  const sectionNames = (row: AdminRow) => {
    if (row.role !== 'editor') return row.role === 'super' ? 'Todo + Administradores e Historial' : 'Todo el panel';
    const keys = row.sections?.length ? row.sections : EDITOR_DEFAULT;
    return ADMIN_SECTIONS.filter((s) => keys.includes(s.key)).map((s) => s.label).join(', ');
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-black/10 bg-white p-5">
        {adding ? (
          <>
            <h2 className="mb-4 text-base font-bold text-neutral-900">Agregar administrador</h2>
            <AdminForm onDone={() => setAdding(false)} />
          </>
        ) : (
          <button onClick={() => setAdding(true)} className="rounded-full bg-[#133a73] px-5 py-2.5 text-sm font-semibold text-white">
            + Agregar administrador
          </button>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-black/10 bg-white">
        <ul className="divide-y divide-black/5">
          {fixed.map((email) => (
            <li key={email} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-semibold text-neutral-900">{email}</p>
                <p className="text-xs text-neutral-500">Super administrador fijo (definido en Vercel con la variable ADMIN_EMAILS, no se puede quitar desde aquí)</p>
              </div>
              <span className="rounded-full bg-[#133a73]/10 px-3 py-1 text-xs font-bold text-[#133a73]">{ROLE_LABEL.super}</span>
            </li>
          ))}
          {rows.map((row) => (
            <li key={row.id} className="p-4">
              {editing === row.id ? (
                <AdminForm initial={row} isMe={row.id === me} onDone={() => setEditing(null)} />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-neutral-900">
                      {row.full_name ? `${row.full_name} · ` : ''}
                      <span className="break-all">{row.email}</span>
                      {row.id === me && <span className="ml-2 text-xs font-normal text-neutral-500">(tú)</span>}
                    </p>
                    <p className="text-xs text-neutral-500">{sectionNames(row)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${row.role === 'editor' ? 'bg-emerald-50 text-emerald-800' : 'bg-[#133a73]/10 text-[#133a73]'}`}>
                      {ROLE_LABEL[row.role || 'admin']}
                    </span>
                    <button onClick={() => setEditing(row.id)} className="adm-btn"><span className="material-symbols-outlined">edit</span>Editar</button>
                    {row.id !== me && (
                      <button onClick={() => remove(row)} className="adm-btn adm-btn-danger"><span className="material-symbols-outlined">person_remove</span>Quitar</button>
                    )}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
