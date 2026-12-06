export const dynamic = 'force-dynamic';
export async function GET(req) {
  if (process.env.USE_PGLITE !== '1') return new Response('Not found', { status: 404 });
  const buf = (globalThis.__files ?? {})[new URL(req.url).searchParams.get('path')];
  return buf ? new Response(buf, { headers: { 'Content-Type': 'image/jpeg' } }) : new Response('Not found', { status: 404 });
}
