import { NextResponse } from 'next/server';
import { getTrackingSettings } from '@/lib/siteSettings';

export const dynamic = 'force-dynamic';

/** IDs públicos de seguimiento (los mismos que se ven en el código de cualquier página). */
export async function GET() {
  const settings = await getTrackingSettings();
  return NextResponse.json(settings, {
    headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
  });
}
