import { route } from '@/lib/http';
import { adminSave } from '@/lib/attendance';

export const POST = route(({ body }) => adminSave(body), { role: 'admin' });
