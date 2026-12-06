import { route } from '@/lib/http';
import { createVoucher } from '@/lib/vouchers';

export const maxDuration = 30;
export const POST = route(({ user, body }) => createVoucher(user, body).then(v => ({ ok: true, ...v })), { role: 'emp' });
