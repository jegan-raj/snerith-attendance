import { route } from '@/lib/http';
import { endAdminSession } from '@/lib/session';

export const POST = route(async () => { endAdminSession(); return { ok: true }; });
