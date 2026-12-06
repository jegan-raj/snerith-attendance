import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
// Local testing only (never available on the real site).
export async function GET() {
  if (process.env.USE_PGLITE !== '1') return NextResponse.json({}, { status: 404 });
  return NextResponse.json((globalThis.__outbox ?? []).map(m => ({ to: m.to, subject: m.subject, text: m.text, attachments: m.attachments?.map(a => ({ filename: a.filename, size: a.size })) })));
}
