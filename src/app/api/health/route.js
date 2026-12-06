import { NextResponse } from 'next/server';
import { q } from '@/lib/db';

export const dynamic = 'force-dynamic';
// Open /api/health after deploying: it tells you if the database is connected.
export async function GET() {
  try { const [s] = await q('select company_name from settings where id = 1'); return NextResponse.json({ ok: true, database: 'connected', company: s?.company_name ?? null, email: !!process.env.SMTP_HOST || process.env.USE_PGLITE === '1', storage: !!process.env.SUPABASE_URL || process.env.USE_PGLITE === '1' }); }
  catch (e) { return NextResponse.json({ ok: false, database: 'not connected', hint: String(e.message).slice(0, 160) }, { status: 500 }); }
}
