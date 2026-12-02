import Link from 'next/link';
import ImageMigrator from './ImageMigrator';

export default function ImagenesBlogPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      <div className="flex items-center gap-4 border-b border-black/10 pb-6">
        <Link href="/admin/blog" aria-label="Volver" className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-black/10 shadow-sm">
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Traer imágenes de WordPress</h1>
          <p className="text-sm text-neutral-600 mt-0.5">Copia las imágenes de los artículos a Supabase, comprimidas, y redirige las direcciones viejas.</p>
        </div>
      </div>
      <ImageMigrator />
    </div>
  );
}
