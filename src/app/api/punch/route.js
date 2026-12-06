import { route } from '@/lib/http';
import { punch } from '@/lib/attendance';

export const POST = route(({ user, body }) => punch(user, { nightShift: typeof body.nightShift === 'boolean' ? body.nightShift : undefined }), { role: 'emp' });
