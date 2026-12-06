import { createClient } from '@supabase/supabase-js';
import { HttpError } from './http';

const g = globalThis;
const BUCKET = 'receipts';
const client = () => (g.__sb ??= createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } }));
const local = () => process.env.USE_PGLITE === '1';

export async function uploadReceipt(path, buffer) {
  if (local()) { (g.__files ??= {})[path] = buffer; return; }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) throw new HttpError('Receipt upload is not set up yet. Please tell the admin.', 500);
  const { error } = await client().storage.from(BUCKET).upload(path, buffer, { contentType: 'image/jpeg', upsert: false });
  if (error) throw new HttpError('Could not save the receipt photo. Please try again.', 502);
}
export async function removeReceipt(path) {
  if (local()) { delete (g.__files ?? {})[path]; return; }
  await client().storage.from(BUCKET).remove([path]).catch(() => {});
}
export async function receiptUrl(path) {
  if (local()) return `/api/dev/file?path=${encodeURIComponent(path)}`;
  const { data, error } = await client().storage.from(BUCKET).createSignedUrl(path, 600);
  if (error) throw new HttpError('Could not open the receipt.', 502);
  return data.signedUrl;
}
