import { route, HttpError } from '@/lib/http';
import { monthData, registerWorkbook } from '@/lib/reports';
import { isYm } from '@/lib/time';

export const maxDuration = 30;
export const dynamic = 'force-dynamic';
// Admin: download the whole company's monthly register as an Excel file.
export const GET = route(async ({ url }) => {
  const month = url.searchParams.get('month');
  if (!isYm(month)) throw new HttpError('Choose a valid month.');
  const buf = await registerWorkbook(await monthData(month));
  return new Response(buf, { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="Attendance-${month}.xlsx"`, 'Cache-Control': 'no-store' } });
}, { role: 'admin' });
