/** Para un administrador al que todavía no se le marcó ninguna sección. */
export default function SinPermisoPage() {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-black/10 bg-white p-8 text-center">
      <h1 className="text-xl font-bold text-neutral-900">Todavía no tienes secciones asignadas</h1>
      <p className="mt-2 text-sm text-neutral-600">Pídele a un super administrador que te dé acceso desde la página de Administradores.</p>
    </div>
  );
}
