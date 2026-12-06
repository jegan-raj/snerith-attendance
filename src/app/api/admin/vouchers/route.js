import { route, HttpError } from '@/lib/http';
import { decideVoucher, voucherReceiptUrl } from '@/lib/vouchers';

export const POST = route(async ({ body }) => {
  if (body.action === 'decide') { await decideVoucher(body.id, body.status, body.note); return { ok: true }; }
  if (body.action === 'receipt') return { url: await voucherReceiptUrl(body.id) };
  throw new HttpError('Invalid request.');
}, { role: 'admin' });
