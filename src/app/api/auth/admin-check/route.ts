import { NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/authAdmin';

export const dynamic = 'force-dynamic';

/**
 * ¿La sesión actual es de un administrador? Lo decide el servidor, que sí conoce la variable
 * ADMIN_EMAILS de Vercel (el navegador no la ve).
 */
export async function GET() {
  const auth = await verifyAdmin();
  return NextResponse.json({ admin: !!auth });
}
