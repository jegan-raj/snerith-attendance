// One place for every call from the browser to the server: timeout, clear errors, no hanging buttons.
export async function api(path, { method = 'GET', body, timeout = 20000 } = {}) {
  const run = async () => {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeout);
    try {
      const res = await fetch(path, { method, cache: 'no-store', signal: ctl.signal, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { const e = new Error(data.error || 'Something went wrong. Please try again.'); e.status = res.status; throw e; }
      return data;
    } catch (e) {
      if (e.status) throw e;
      throw new Error(e.name === 'AbortError' ? 'The server took too long. Please try again.' : 'No internet connection. Please try again.');
    } finally { clearTimeout(timer); }
  };
  try { return await run(); }
  catch (e) {
    if (method === 'GET' && !e.status) { await new Promise(r => setTimeout(r, 700)); return run(); }   // reading is safe to retry once; writing is never repeated automatically
    throw e;
  }
}
export const post = (path, body, timeout) => api(path, { method: 'POST', body: body ?? {}, timeout });
