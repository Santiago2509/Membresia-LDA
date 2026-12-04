import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { verifyAdmin } from '@/lib/authAdmin';
import { labelOf, logAdminAction, logResult } from '@/lib/adminLog';
import { saveQuiz } from '@/lib/quizSave';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: NextRequest, { params }: Ctx) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  return logResult(await saveQuiz(await req.json(), (await params).id), auth, 'editó', 'cuestionarios');
}

/** Borra el cuestionario y sus respuestas (los contactos se conservan). */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const auth = await verifyAdmin(req);
  if (!auth) return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  const id = (await params).id;
  const label = await labelOf('quizzes', id);
  const { error } = await supabaseAdmin.from('quizzes').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await logAdminAction(auth, 'borró', 'cuestionarios', { id, label: label });
  return NextResponse.json({ success: true });
}
