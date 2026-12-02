'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface Redirect {
  source_path: string;
  destination: string;
  note: string | null;
  hits: number;
  last_hit_at: string | null;
}
interface Missing {
  path: string;
  hits: number;
  last_seen_at: string;
}

/** Convierte líneas "origen destino" (o separadas por tab, coma o →) en redirecciones. */
function parseLines(text: string) {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const parts = l.split(/\s*(?:→|->|\t|,|;|\s)\s*/).filter(Boolean);
      return { source: parts[0] || '', destination: parts[1] || '' };
    });
}

export default function RedirectsManager({ redirects, missing }: { redirects: Redirect[]; missing: Missing[] }) {
  const router = useRouter();
  const [bulk, setBulk] = useState('');
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [targets, setTargets] = useState<Record<string, string>>({});

  const save = async (items: { source: string; destination: string }[]) => {
    setSaving(true);
    setMessage(null);
    const res = await fetch('/api/admin/redirects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items }),
    });
    const data = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return setMessage({ type: 'error', text: data.error || 'No se pudo guardar.' });
    setMessage({
      type: data.errors?.length ? 'error' : 'ok',
      text: `${data.saved} guardadas.${data.errors?.length ? ` Revisa estas líneas: ${data.errors.join(' · ')}` : ''}`,
    });
    setBulk('');
    router.refresh();
  };

  const remove = async (source: string, notFound = false) => {
    await fetch('/api/admin/redirects', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source, notFound }),
    });
    router.refresh();
  };

  const box = 'rounded-3xl border border-black/10 bg-white p-6 shadow-sm space-y-4';

  return (
    <div className="space-y-8">
      <section className={box}>
        <h2 className="font-bold text-neutral-900">Agregar redirecciones</h2>
        <p className="text-sm text-neutral-600">
          Una por línea: <code className="font-mono">dirección-vieja dirección-nueva</code>. Ejemplos:
        </p>
        <pre className="rounded-xl bg-neutral-50 p-3 text-xs text-neutral-700">{`/consultas-valoracion /contacto
https://nelsonarturopsicologo.com/curso-supera-la-ansiedad/ /catalogo
/guia-rapida-superar-ansiedad https://wa.me/573117606107`}</pre>
        <textarea
          value={bulk}
          onChange={(e) => setBulk(e.target.value)}
          rows={6}
          placeholder="Pega aquí las direcciones del documento…"
          className="w-full rounded-xl border border-black/10 bg-neutral-50 p-3 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-[#133a73]/40"
        />
        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={saving || !bulk.trim()}
            onClick={() => save(parseLines(bulk))}
            className="rounded-full bg-[#133a73] px-6 py-2.5 text-sm font-bold text-white disabled:opacity-40"
          >
            Guardar {parseLines(bulk).length || ''} redirecciones
          </button>
          {message && <span className={`text-sm ${message.type === 'ok' ? 'text-green-700' : 'text-red-700'}`}>{message.text}</span>}
        </div>
      </section>

      <section className={box}>
        <h2 className="font-bold text-neutral-900">Direcciones visitadas que no existen</h2>
        <p className="text-sm text-neutral-600">
          Enlaces viejos que la gente sigue abriendo (desde redes, YouTube, Google…). Escribe a dónde deben llevar y guarda.
        </p>
        {missing.length === 0 ? (
          <p className="text-sm text-neutral-500">Por ahora no hay. Aparecerán aquí cuando el dominio apunte a la página nueva.</p>
        ) : (
          <ul className="divide-y divide-black/5">
            {missing.map((m) => (
              <li key={m.path} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-neutral-800">{m.path}</span>
                <span className="text-xs text-neutral-500">
                  {m.hits} visitas · {format(new Date(m.last_seen_at), 'dd MMM', { locale: es })}
                </span>
                <input
                  value={targets[m.path] || ''}
                  onChange={(e) => setTargets((t) => ({ ...t, [m.path]: e.target.value }))}
                  placeholder="/blog, /contacto, /un-articulo…"
                  className="w-56 rounded-lg border border-black/10 bg-neutral-50 px-2 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={!targets[m.path]}
                  onClick={() => save([{ source: m.path, destination: targets[m.path] }])}
                  className="rounded-full bg-[#133a73] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40"
                >
                  Redirigir
                </button>
                <button type="button" onClick={() => remove(m.path, true)} className="text-xs text-neutral-500 underline">
                  Ignorar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={box}>
        <h2 className="font-bold text-neutral-900">Redirecciones activas ({redirects.length})</h2>
        {redirects.length === 0 ? (
          <p className="text-sm text-neutral-500">Todavía no hay redirecciones.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wider text-neutral-500">
                <th className="py-2">Dirección vieja</th>
                <th className="py-2">Lleva a</th>
                <th className="py-2 text-right">Visitas</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5">
              {redirects.map((r) => (
                <tr key={r.source_path}>
                  <td className="py-2.5 pr-3 font-mono text-xs">{r.source_path}</td>
                  <td className="py-2.5 pr-3 font-mono text-xs text-[#133a73] break-all">{r.destination}</td>
                  <td className="py-2.5 text-right text-xs">{r.hits}</td>
                  <td className="py-2.5 text-right">
                    <button type="button" onClick={() => remove(r.source_path)} className="text-xs text-red-700 underline">
                      Quitar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
