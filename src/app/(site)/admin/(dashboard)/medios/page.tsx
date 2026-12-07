import { MediaManager } from '@/components/admin/MediaLibrary';

export default function MediosPage() {
  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-16">
      <div>
        <h1 className="font-headline-md text-headline-md text-primary font-bold tracking-tight">Medios</h1>
        <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
          Todas las imágenes del sitio en un solo lugar. Súbelas aquí con un nombre claro y, al crear un curso, una lección o un artículo, búscalas con «Elegir de Medios».
        </p>
      </div>
      <MediaManager />
    </div>
  );
}
