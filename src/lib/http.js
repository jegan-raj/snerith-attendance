import { NextResponse } from 'next/server';

export class HttpError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

/**
 * Wraps an API handler: checks sign-in, reads the JSON body, turns errors into clean messages.
 * role: 'emp' (employee signed in), 'admin' (admin signed in) or nothing (public).
 */
export function route(fn, { role } = {}) {
  return async (req, ctx) => {
    try {
      const { getEmployee, isAdmin } = await import('./session');
      if (req.method !== 'GET' && !(req.headers.get('content-type') || '').includes('application/json')) throw new HttpError('Bad request.', 415);
      let user = null;
      if (role === 'emp') { user = await getEmployee(); if (!user) throw new HttpError('Session expired. Please sign in again.', 401); }
      if (role === 'admin' && !(await isAdmin())) throw new HttpError('Admin sign-in required.', 401);
      const body = req.method === 'GET' ? {} : await req.json().catch(() => ({}));
      const out = await fn({ req, body, user, url: new URL(req.url) });
      return out instanceof Response ? out : NextResponse.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error('API error:', e);
      return NextResponse.json({ error: 'Something went wrong on the server. Please try again.' }, { status: 500 });
    }
  };
}
