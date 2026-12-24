'use server';

import { revalidatePath } from 'next/cache';
import {
  PENDING_BUCKET, PUBLIC_BUCKET, clientIp, getAccess, getAdminClient,
  getSessionClient, isAdminEmail, takeRateLimit,
} from '@/lib/server';

export type ActionResult = { ok: boolean; message: string };
export type ModerateAction = 'approve' | 'reject' | 'hide' | 'delete';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function login(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const email = String(form.get('email') ?? '').trim();
  const password = String(form.get('password') ?? '');
  if (!email || !password) return { ok: false, message: 'Vui lòng nhập email và mật khẩu.' };

  try {
    if (!(await takeRateLimit('login', await clientIp(), 10, 600)))
      return { ok: false, message: 'Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 10 phút.' };

    const supabase = await getSessionClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    // Cùng một thông báo cho mọi trường hợp để không lộ email nào là admin
    if (error || !isAdminEmail(data.user?.email)) {
      if (!error) await supabase.auth.signOut({ scope: 'local' });
      return { ok: false, message: 'Email hoặc mật khẩu không đúng, hoặc tài khoản không có quyền quản trị.' };
    }
  } catch (error) {
    console.error('[admin/login]', error);
    return { ok: false, message: 'Không kết nối được hệ thống đăng nhập. Vui lòng thử lại.' };
  }
  revalidatePath('/admin');
  return { ok: true, message: 'Đăng nhập thành công.' };
}

export async function logout(): Promise<void> {
  const supabase = await getSessionClient();
  await supabase.auth.signOut({ scope: 'local' });
  revalidatePath('/admin');
}

export async function moderate(id: string, action: ModerateAction): Promise<ActionResult> {
  const denied = { ok: false, message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' };
  if (typeof id !== 'string' || !UUID.test(id)) return { ok: false, message: 'Mã lời chúc không hợp lệ.' };

  try {
    if (!(await getAccess()).isAdmin) return denied;
    const supabase = getAdminClient();
    const pending = supabase.storage.from(PENDING_BUCKET);
    const published = supabase.storage.from(PUBLIC_BUCKET);

    const { data: wish, error: readError } = await supabase
      .from('wishes').select('id, image_path').eq('id', id).maybeSingle();
    if (readError) throw readError;
    if (!wish) return { ok: false, message: 'Lời chúc này không còn tồn tại.' };
    const path = wish.image_path as string | null;

    if (action === 'approve') {
      if (path) {
        const { data: blob, error } = await pending.download(path);
        if (error) throw error;
        const upload = await published.upload(path, blob, {
          contentType: 'image/webp', cacheControl: '300', upsert: true,
        });
        if (upload.error) throw upload.error;
      }
      const { error } = await supabase.from('wishes').update({ status: 'approved' }).eq('id', id);
      if (error) {
        if (path) await published.remove([path]);
        throw error;
      }
      revalidatePath('/admin');
      return { ok: true, message: 'Đã duyệt và công bố lời chúc.' };
    }

    if (action !== 'hide' && action !== 'reject' && action !== 'delete')
      return { ok: false, message: 'Thao tác không hợp lệ.' };

    // Gỡ ảnh công khai trước. Nếu bước sau lỗi, bấm lại vẫn an toàn.
    if (path) {
      const { error } = await published.remove([path]);
      if (error) throw error;
    }

    if (action === 'delete') {
      if (path) {
        const { error } = await pending.remove([path]);
        if (error) throw error;
      }
      const { error } = await supabase.from('wishes').delete().eq('id', id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('wishes').update({ status: action === 'hide' ? 'hidden' : 'rejected' }).eq('id', id);
      if (error) throw error;
    }
    revalidatePath('/admin');
    return {
      ok: true,
      message: { hide: 'Đã ẩn lời chúc.', reject: 'Đã từ chối lời chúc.', delete: 'Đã xóa lời chúc và ảnh.' }[action],
    };
  } catch (error) {
    console.error('[admin/moderate]', action, id, error);
    return { ok: false, message: 'Thao tác chưa thành công. Vui lòng thử lại.' };
  }
}
