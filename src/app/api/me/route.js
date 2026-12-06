import { route } from '@/lib/http';
import { buildMe } from '@/lib/me';

export const dynamic = 'force-dynamic';
export const GET = route(({ user }) => buildMe(user), { role: 'emp' });
