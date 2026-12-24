import 'server-only';
import { createHmac } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const PENDING_BUCKET = 'wishes-pending';
export const PUBLIC_BUCKET = 'wishes-public';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;

export const isServerConfigured = () => Boolean(url && publishableKey && secretKey);

let admin: SupabaseClient | null = null;

/** Client toàn quyền (bỏ qua RLS). Chỉ dùng ở server, sau khi đã kiểm tra quyền. */
export function getAdminClient(): SupabaseClient {
  if (!url || !secretKey) throw new Error('Thiếu NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SECRET_KEY');
  admin ??= createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return admin;
}

/** Client gắn với phiên đăng nhập của người đang truy cập. */
export async function getSessionClient() {
  if (!url || !publishableKey) throw new Error('Thiếu cấu hình Supabase');
  const store = await cookies();
  return createServerClient(url, publishableKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Component không ghi được cookie; proxy.ts lo việc làm mới phiên.
        }
      },
    },
  });
}

export function isAdminEmail(email: string | undefined): boolean {
  if (!email) return false;
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
    .includes(email.toLowerCase());
}

/** Xác thực với Supabase rồi đối chiếu ADMIN_EMAILS. */
export async function getAccess(): Promise<{ email: string | null; isAdmin: boolean }> {
  const supabase = await getSessionClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  return {
    email: user?.email ?? null,
    isAdmin: Boolean(user?.email_confirmed_at) && isAdminEmail(user?.email),
  };
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown';
}

/** Trả về true nếu còn lượt. Khóa được băm nên không lưu IP gốc. */
export async function takeRateLimit(scope: string, id: string, limit: number, windowSeconds: number) {
  const key = createHmac('sha256', secretKey ?? '').update(`${scope}:${id}`).digest('hex');
  const { data, error } = await getAdminClient().rpc('take_rate_limit', {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(`take_rate_limit: ${error.message}`);
  return data === true;
}
