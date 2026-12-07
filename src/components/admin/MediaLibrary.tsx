'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface MediaItem {
  id: string;
  name: string;
  url: string;
  width: number | null;
  height: number | null;
  size_bytes: number | null;
  created_at: string;
  created_by: string | null;
}

const input =
  'w-full px-4 py-2.5 bg-white rounded-xl border border-black/15 focus:outline-none focus:ring-2 focus:ring-[#133a73]/40 text-sm';

function sizeLabel(m: MediaItem) {
  const parts: string[] = [];
  if (m.width && m.height) parts.push(`${m.width}×${m.height}`);
  if (m.size_bytes) parts.push(m.size_bytes > 1048576 ? `${(m.size_bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(m.size_bytes / 1024))} KB`);
  return parts.join(' · ');
}

const nameFromFile = (fileName: string) =>
  fileName.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);

const UPLOAD_LIMIT = 4 * 1024 * 1024;
const SHRINK_MAX = 2000;

/**
 * Achica la foto en el navegador antes de enviarla (máximo 2000 px, WebP), para que las fotos
 * del celular de varios MB se puedan subir. GIF y SVG se envían tal cual. El servidor luego
 * la deja en 1600 px.
 */
async function shrinkImage(file: File): Promise<File> {
  if (/image\/(gif|svg\+xml)/.test(file.type)) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, SHRINK_MAX / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9));
    if (!blob || blob.size >= file.size) return file.size <= UPLOAD_LIMIT || !blob ? file : new File([blob], 'imagen.webp', { type: blob.type });
    return new File([blob], file.name.replace(/\.[a-z0-9]+$/i, '') + (blob.type === 'image/webp' ? '.webp' : '.png'), { type: blob.type });
  } catch {
    return file;
  }
}

/** Formulario para subir una o varias imágenes, cada una con su nombre. */
function Uploader({ onUploaded }: { onUploaded: (items: MediaItem[]) => void }) {
  const [files, setFiles] = useState<{ file: File; name: string; preview: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Las vistas previas se liberan al cerrar el formulario
  const previews = useRef<string[]>([]);
  useEffect(() => () => previews.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const pick = (list: FileList | null) => {
    setError(null);
    const next = Array.from(list || [])
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, 20)
      .map((file) => ({ file, name: nameFromFile(file.name), preview: URL.createObjectURL(file) }));
    previews.current.push(...next.map((f) => f.preview));
    setFiles(next);
  };

  const upload = async () => {
    if (files.some((f) => !f.name.trim())) {
      setError('Ponle un nombre a cada imagen para poder encontrarla después.');
      return;
    }
    setBusy(true);
    setError(null);
    // Una por una y achicadas antes de enviarlas: el servidor no acepta envíos de más de 4 MB
    const added: MediaItem[] = [];
    const failed: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      setProgress(files.length > 1 ? `Subiendo ${i + 1} de ${files.length}…` : 'Subiendo…');
      try {
        const small = await shrinkImage(f.file);
        if (small.size > UPLOAD_LIMIT) throw new Error('es demasiado pesada (máximo 4 MB para GIF o SVG)');
        const fd = new FormData();
        fd.append('file', small);
        fd.append('name', f.name.trim());
        const res = await fetch('/api/admin/media', { method: 'POST', body: fd });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || (res.status === 413 ? 'es demasiado pesada' : 'no se pudo subir'));
        added.push(...(data.items || []));
      } catch (e) {
        failed.push(`${f.name}: ${e instanceof Error ? e.message : 'no se pudo subir'}`);
      }
    }
    setBusy(false);
    setProgress('');
    setFiles((list) => list.filter((x) => failed.some((m) => m.startsWith(`${x.name}:`))));
    if (failed.length) setError(`No se subieron: ${failed.join(' · ')}`);
    if (fileRef.current) fileRef.current.value = '';
    if (added.length) onUploaded(added);
  };

  return (
    <div className="space-y-3 rounded-2xl border border-black/10 bg-white p-4">
      <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-black/15 bg-neutral-50 p-5 text-center hover:bg-neutral-100">
        <span className="material-symbols-outlined text-[32px] text-[#133a73]">cloud_upload</span>
        <span className="mt-1 inline-flex items-center gap-2 rounded-xl bg-[#133a73] px-5 py-2.5 text-sm font-bold text-white shadow-sm">
          <span className="material-symbols-outlined text-[18px]">add_photo_alternate</span>
          Elegir imágenes de mi computador
        </span>
        <span className="mt-1 text-xs text-neutral-500">JPG, PNG o WEBP. Se comprimen solas para que pesen poco.</span>
        <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => pick(e.target.files)} />
      </label>

      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((f, i) => (
            <div key={f.preview} className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.preview} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" />
              <input
                value={f.name}
                onChange={(e) => setFiles((list) => list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                placeholder="Nombre para encontrarla (ej: Portada curso tinnitus)"
                className={input}
                maxLength={120}
              />
              <button type="button" onClick={() => setFiles((list) => list.filter((_, j) => j !== i))} className="shrink-0 text-neutral-500 hover:text-red-700" aria-label="Quitar">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
          ))}
          <button type="button" onClick={upload} disabled={busy} className="rounded-xl bg-[#133a73] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? progress || 'Subiendo…' : files.length > 1 ? `Subir ${files.length} imágenes` : 'Subir imagen'}
          </button>
        </div>
      )}
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}

function useMedia() {
  const [q, setQ] = useState('');
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async (query: string) => {
    setLoading(true);
    const res = await fetch(`/api/admin/media?q=${encodeURIComponent(query)}`, { cache: 'no-store' });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error || 'No se pudo cargar la biblioteca.');
      setMissing(!!data.missing);
      return;
    }
    setError(null);
    setItems(data.items || []);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(q), q ? 300 : 0);
    return () => clearTimeout(t);
  }, [q, load]);

  return { q, setQ, items, setItems, loading, error, missing, reload: () => load(q) };
}

function SearchBox({ q, setQ }: { q: string; setQ: (v: string) => void }) {
  return (
    <div className="relative">
      <span className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-neutral-400">search</span>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre…" className={`${input} pl-10`} />
    </div>
  );
}

/** Página Medios: subir, buscar, renombrar, copiar enlace y borrar. */
export function MediaManager() {
  const { q, setQ, items, setItems, loading, error, missing, reload } = useMedia();
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [importing, setImporting] = useState(false);

  const rename = async () => {
    if (!editing) return;
    const res = await fetch(`/api/admin/media/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: editing.name }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setNotice({ type: 'error', text: data.error || 'No se pudo cambiar el nombre.' });
    setItems((list) => list.map((m) => (m.id === editing.id ? data.item : m)));
    setEditing(null);
  };

  const remove = async (m: MediaItem) => {
    if (!confirm(`¿Borrar "${m.name}"? Se elimina definitivamente.`)) return;
    const res = await fetch(`/api/admin/media/${m.id}`, { method: 'DELETE' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setNotice({ type: 'error', text: data.error || 'No se pudo borrar.' });
    setItems((list) => list.filter((x) => x.id !== m.id));
    setNotice({ type: 'ok', text: `"${m.name}" se borró.` });
  };

  const copy = async (m: MediaItem) => {
    try {
      await navigator.clipboard.writeText(m.url);
      setNotice({ type: 'ok', text: 'Enlace copiado.' });
    } catch {
      prompt('Copia el enlace:', m.url);
    }
  };

  const importExisting = async () => {
    setImporting(true);
    const res = await fetch('/api/admin/media', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'import' }) });
    const data = await res.json().catch(() => ({}));
    setImporting(false);
    if (!res.ok) return setNotice({ type: 'error', text: data.error || 'No se pudo traer.' });
    setNotice({ type: 'ok', text: data.added ? `Se agregaron ${data.added} imágenes que ya estaban subidas. Cámbiales el nombre para encontrarlas fácil.` : 'No había imágenes nuevas por agregar.' });
    reload();
  };

  if (missing) {
    return (
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
        <p className="font-bold">Falta preparar la base de datos.</p>
        <p>Ejecuta <code className="font-mono">supabase_medios.sql</code> en Supabase → SQL Editor y recarga esta página.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Uploader
        onUploaded={(added) => {
          setItems((list) => [...added, ...list]);
          setNotice({ type: 'ok', text: added.length > 1 ? `${added.length} imágenes subidas.` : 'Imagen subida.' });
        }}
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1"><SearchBox q={q} setQ={setQ} /></div>
        <button type="button" onClick={importExisting} disabled={importing} className="rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-60">
          {importing ? 'Buscando…' : 'Traer imágenes ya subidas'}
        </button>
      </div>
      {notice && (
        <p className={`rounded-xl px-4 py-2.5 text-sm ${notice.type === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>{notice.text}</p>
      )}
      {error && <p className="text-sm text-red-700">{error}</p>}

      {loading && items.length === 0 ? (
        <p className="text-sm text-neutral-500">Cargando…</p>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-black/10 bg-white p-8 text-center text-sm text-neutral-600">
          {q ? 'No hay imágenes con ese nombre.' : 'Todavía no hay imágenes. Sube la primera arriba.'}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((m) => (
            <li key={m.id} className="overflow-hidden rounded-2xl border border-black/10 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url} alt={m.name} loading="lazy" className="aspect-[4/3] w-full bg-neutral-100 object-cover" />
              <div className="space-y-2 p-3">
                {editing?.id === m.id ? (
                  <div className="space-y-2">
                    <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && rename()} className={input} autoFocus maxLength={120} />
                    <div className="flex gap-2 text-xs font-semibold">
                      <button type="button" onClick={rename} className="rounded-lg bg-[#133a73] px-3 py-1.5 text-white">Guardar</button>
                      <button type="button" onClick={() => setEditing(null)} className="adm-btn adm-btn-muted">Cancelar</button>
                    </div>
                  </div>
                ) : (
                  <p className="break-words text-sm font-semibold text-neutral-900 [overflow-wrap:anywhere]" title={m.name}>{m.name}</p>
                )}
                <p className="text-xs text-neutral-500">{sizeLabel(m)}</p>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => setEditing({ id: m.id, name: m.name })} className="adm-btn"><span className="material-symbols-outlined">edit</span>Renombrar</button>
                  <button type="button" onClick={() => copy(m)} className="adm-btn"><span className="material-symbols-outlined">link</span>Copiar enlace</button>
                  <button type="button" onClick={() => remove(m)} className="adm-btn adm-btn-danger"><span className="material-symbols-outlined">delete</span>Borrar</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {items.length === 300 && <p className="text-xs text-neutral-500">Se muestran las 300 más recientes. Usa el buscador para encontrar las demás.</p>}
    </div>
  );
}

/**
 * Botón "Elegir de Medios" para los formularios: abre la biblioteca con buscador y devuelve
 * el enlace de la imagen elegida. También deja subir una nueva sin salir del formulario.
 */
export function MediaPicker({ onPick, label = 'Elegir de Medios' }: { onPick: (url: string) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#133a73] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0f2f5f]">
        <span className="material-symbols-outlined text-[18px]">photo_library</span>
        {label}
      </button>
      {open &&
        createPortal(
          <PickerDialog
          onClose={() => setOpen(false)}
            onPick={(url) => {
              onPick(url);
              setOpen(false);
            }}
          />,
          // Fuera del formulario: así Enter en el buscador no guarda el curso o el artículo
          document.body
        )}
    </>
  );
}

function PickerDialog({ onClose, onPick }: { onClose: () => void; onPick: (url: string) => void }) {
  const { q, setQ, items, setItems, loading, error, missing } = useMedia();
  const [showUpload, setShowUpload] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Elegir imagen" className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-t-3xl bg-neutral-50 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b border-black/10 px-5 py-4">
          <h2 className="text-lg font-bold text-neutral-900">Elegir imagen</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="space-y-4 overflow-y-auto p-5">
          {missing ? (
            <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Falta preparar la biblioteca: ejecuta <code>supabase_medios.sql</code> en Supabase.</p>
          ) : (
            <>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="flex-1"><SearchBox q={q} setQ={setQ} /></div>
                <button type="button" onClick={() => setShowUpload((v) => !v)} className="rounded-xl border border-black/15 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700">
                  {showUpload ? 'Cerrar subida' : '+ Subir nueva'}
                </button>
              </div>
              {showUpload && (
                <Uploader
                  onUploaded={(added) => {
                    setItems((list) => [...added, ...list]);
                    setShowUpload(false);
                    if (added.length === 1) onPick(added[0].url);
                  }}
                />
              )}
              {error && <p className="text-sm text-red-700">{error}</p>}
              {loading && items.length === 0 ? (
                <p className="text-sm text-neutral-500">Cargando…</p>
              ) : items.length === 0 ? (
                <p className="py-6 text-center text-sm text-neutral-600">{q ? 'No hay imágenes con ese nombre.' : 'La biblioteca está vacía. Sube una imagen.'}</p>
              ) : (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {items.map((m) => (
                    <li key={m.id}>
                      <button type="button" onClick={() => onPick(m.url)} className="group block w-full overflow-hidden rounded-xl border border-black/10 bg-white text-left hover:ring-2 hover:ring-[#133a73]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.url} alt={m.name} loading="lazy" className="aspect-[4/3] w-full bg-neutral-100 object-cover" />
                        <span className="block truncate px-2.5 py-2 text-xs font-semibold text-neutral-800" title={m.name}>{m.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Campo de imagen para los formularios: muestra la imagen elegida, el botón «Elegir de Medios»
 * y «Quitar». Es la única forma de poner imágenes, para no confundir.
 */
export function MediaField({
  value,
  onChange,
  hint,
  fallback,
}: {
  value: string;
  onChange: (url: string) => void;
  hint?: string;
  /** Imagen que se usa si no se elige ninguna (por ejemplo, la del video). */
  fallback?: string | null;
}) {
  const shown = value || fallback || '';
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-black/10 bg-neutral-50 p-3 sm:flex-row sm:items-center">
      {shown ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shown} alt="Imagen elegida" className="aspect-[16/10] w-full shrink-0 rounded-lg bg-white object-cover sm:w-40" />
      ) : (
        <div className="flex aspect-[16/10] w-full shrink-0 items-center justify-center rounded-lg border-2 border-dashed border-black/15 bg-white text-neutral-400 sm:w-40">
          <span className="material-symbols-outlined text-[32px]">image</span>
        </div>
      )}
      <div className="flex flex-col items-start gap-2">
        <div className="flex flex-wrap gap-2">
          <MediaPicker onPick={onChange} label={value ? 'Cambiar imagen' : 'Elegir de Medios'} />
          {value && (
            <button type="button" onClick={() => onChange('')} className="adm-btn adm-btn-danger">
              <span className="material-symbols-outlined">close</span>Quitar
            </button>
          )}
        </div>
        {hint && <p className="text-xs text-neutral-500">{hint}</p>}
      </div>
    </div>
  );
}
