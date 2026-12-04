import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/authAdmin';
import { logResult } from '@/lib/adminLog';
import { saveQuiz } from '@/lib/quizSave';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  return logResult(await saveQuiz(await req.json(), null), auth, 'creó', 'cuestionarios');
}
