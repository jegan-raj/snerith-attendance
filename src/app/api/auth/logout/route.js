import { route } from '@/lib/http';
import { endEmployeeSession } from '@/lib/session';

export const POST = route(async () => { endEmployeeSession(); return { ok: true }; });
