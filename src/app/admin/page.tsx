import type { Metadata } from 'next';
import AdminPanel, { AdminNotice, LoginForm } from '@/components/AdminPanel';
import { PENDING_BUCKET, getAccess, getAdminClient, isServerConfigured } from '@/lib/server';
import type { AdminWish, WishStatus } from '@/lib/types';

export const metadata: Metadata = { title: 'Quản trị', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const PAGE = 1000;

async function loadWishes(): Promise<AdminWish[]> {
  const supabase = getAdminClient();
  const rows: (Omit<AdminWish, 'image_url'> & { image_path: string | null; status: WishStatus })[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('wishes')
      .select('id, sender_name, company, recipient_type, recipient_name, message, image_path, status, created_at')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(from, from + PAGE - 1);
    if (error) throw error;
    rows.push(...data);
    if (data.length < PAGE) break;
  }

  // Ảnh luôn xem qua signed URL có hạn 1 giờ, kể cả ảnh đang ẩn
  const paths = rows.flatMap((r) => (r.image_path ? [r.image_path] : []));
  const urls = new Map<string, string>();
  for (let i = 0; i < paths.length; i += 500) {
    const { data, error } = await supabase.storage
      .from(PENDING_BUCKET)
      .createSignedUrls(paths.slice(i, i + 500), 3600);
    if (error) throw error;
    data.forEach((d) => d.path && d.signedUrl && urls.set(d.path, d.signedUrl));
  }
  return rows.map(({ image_path, ...row }) => ({ ...row, image_url: image_path ? (urls.get(image_path) ?? null) : null }));
}

export default async function AdminPage() {
  if (!isServerConfigured())
    return <AdminNotice text="Chưa có cấu hình Supabase. Hãy điền các biến môi trường theo hướng dẫn trong README.md rồi khởi động lại website." />;

  const access = await getAccess();
  if (!access.email) return <LoginForm />;
  if (!access.isAdmin)
    return <AdminNotice text={`Tài khoản ${access.email} không có quyền quản trị.`} showLogout />;

  let wishes: AdminWish[];
  try {
    wishes = await loadWishes();
  } catch (error) {
    console.error('[admin/load]', error);
    return <AdminNotice text="Không tải được dữ liệu. Hãy kiểm tra đã chạy file supabase/schema.sql chưa, rồi tải lại trang." showLogout />;
  }
  return <AdminPanel wishes={wishes} email={access.email} />;
}
