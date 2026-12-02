import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/authAdmin';

export const dynamic = 'force-dynamic';

/** Análisis SEO y de legibilidad (motor de Yoast) para el panel de admin. Solo administradores. */
export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });

  const { text, keyphrase, title, description } = await req.json();
  try {
    // Se carga aquí para que, si el motor de Yoast falla al cargar, se informe el motivo
    const { analyzeSeo } = await import('@/lib/seoAnalysis');
    const result = analyzeSeo({
      text: String(text || '').slice(0, 200_000),
      keyphrase: String(keyphrase || '').slice(0, 200),
      title: String(title || '').slice(0, 300),
      description: String(description || '').slice(0, 600),
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error en el análisis SEO:', error);
    return NextResponse.json(
      { error: `No se pudo analizar el contenido: ${error instanceof Error ? error.message : String(error)}` },
      { status: 500 }
    );
  }
}
