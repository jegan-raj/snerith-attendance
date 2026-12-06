import { route } from '@/lib/http';
import { sendCode } from '@/lib/account';

export const maxDuration = 30;
export const POST = route(({ body }) => sendCode(body.email));
