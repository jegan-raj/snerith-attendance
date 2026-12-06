import { NextResponse } from 'next/server';
import { closeDay } from '@/lib/attendance';
import { sendMonthly } from '@/lib/reports';
import { parts, addDays, prevMonth } from '@/lib/time';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

/**
 * Runs every night just after midnight (India time), from Vercel Cron.
 *  1. closes yesterday: forgotten check-outs, absent, on leave (skips weekly off and holidays)
 *  2. on the 1st of a month: emails each employee their own attendance sheet for the month that just ended
 */
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'Not allowed' }, { status: 401 });
  const now = new Date(), today = parts(now).ymd;
  const out = { today, close: await closeDay(addDays(today, -1), now) };
  if (today.endsWith('-01')) out.monthly = await sendMonthly(prevMonth(today));
  return NextResponse.json(out);
}
