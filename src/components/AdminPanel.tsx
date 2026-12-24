'use client';

import { useActionState, useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { login, logout, moderate, type ActionResult, type ModerateAction } from '@/app/admin/actions';
import { COMPANIES } from '@/config/site';
import { searchKey } from '@/lib/validate';
import type { AdminWish, WishStatus } from '@/lib/types';
import Modal from './Modal';
import { Sender, recipientLabel } from './WishCard';
import WishModal from './WishModal';

const STATUS: Record<WishStatus, { text: string; className: string }> = {
  pending: { text: 'Chờ duyệt', className: 'bg-[#fbe3a6] text-[#5a3d00]' },
  approved: { text: 'Đã duyệt', className: 'bg-[#cdeedb] text-[#0b5130]' },
  hidden: { text: 'Đang ẩn', className: 'bg-[#dde3ea] text-[#2c3b4d]' },
  rejected: { text: 'Từ chối', className: 'bg-[#f7d4d6] text-[#7d141b]' },
};
const STEP = 30;
const shell = 'min-h-[100dvh] bg-[#eef2f6] text-night-900';

function LogoutButton() {
  return (
    <form action={logout}>
      <button type="submit" className="btn border-[1.5px] border-night-700 text-night-700">Đăng xuất</button>
    </form>
  );
}

export function AdminNotice({ text, showLogout = false }: { text: string; showLogout?: boolean }) {
  return (
    <main className={`${shell} flex items-center justify-center p-5`}>
      <div className="flex max-w-md flex-col items-start gap-5 rounded-2xl bg-white p-7">
        <h1 className="text-xl font-extrabold">Quản trị lời chúc</h1>
        <p className="leading-relaxed break-words">{text}</p>
        {showLogout && <LogoutButton />}
      </div>
    </main>
  );
}

export function LoginForm() {
  const [result, action, busy] = useActionState<ActionResult | null, FormData>(login, null);
  return (
    <main className={`${shell} flex items-center justify-center p-5`}>
      <form action={action} className="flex w-full max-w-sm flex-col gap-5 rounded-2xl bg-white p-7">
        <h1 className="text-xl font-extrabold">Đăng nhập quản trị</h1>
        {result && !result.ok && <p role="alert" className="rounded-lg bg-noel px-4 py-3 font-semibold text-white">{result.message}</p>}
        <label className="font-semibold">Email
          <input name="email" type="email" autoComplete="username" required className="field mt-1.5 font-normal" />
        </label>
        <label className="font-semibold">Mật khẩu
          <input name="password" type="password" autoComplete="current-password" required className="field mt-1.5 font-normal" />
        </label>
        <button type="submit" disabled={busy} className="btn bg-night-700 text-white hover:bg-night-800">{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
      </form>
    </main>
  );
}

export default function AdminPanel({ wishes, email }: { wishes: AdminWish[]; email: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<WishStatus | 'all'>('pending');
  const [company, setCompany] = useState('all');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(STEP);
  const [viewing, setViewing] = useState<AdminWish | null>(null);
  const [deleting, setDeleting] = useState<AdminWish | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();

  // Tự lấy bài mới mỗi 30 giây
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) router.refresh(); }, 30_000);
    return () => clearInterval(timer);
  }, [router]);

  useEffect(() => {
    if (!result?.ok) return;
    const timer = setTimeout(() => setResult(null), 4000);
    return () => clearTimeout(timer);
  }, [result]);

  const count = (s: WishStatus) => wishes.filter((w) => w.status === s).length;
  const stats: { key: WishStatus | 'all'; text: string; value: number }[] = [
    { key: 'all', text: 'Tổng số', value: wishes.length },
    { key: 'pending', text: 'Chờ duyệt', value: count('pending') },
    { key: 'approved', text: 'Đã duyệt', value: count('approved') },
    { key: 'hidden', text: 'Đang ẩn', value: count('hidden') },
    { key: 'rejected', text: 'Từ chối', value: count('rejected') },
  ];

  const found = useMemo(() => {
    const q = searchKey(query);
    return wishes.filter((w) =>
      (status === 'all' || w.status === status) &&
      (company === 'all' || w.company === company) &&
      (!q || searchKey(`${w.sender_name} ${w.recipient_name ?? ''}`).includes(q)));
  }, [wishes, status, company, query]);

  const run = (wish: AdminWish, action: ModerateAction) => {
    if (pending) return;
    setBusyId(wish.id);
    start(async () => {
      let next: ActionResult;
      try {
        next = await moderate(wish.id, action);
      } catch {
        next = { ok: false, message: 'Mất kết nối với server. Vui lòng thử lại.' };
      }
      setResult(next);
      setDeleting(null);
      setBusyId(null);
    });
  };

  const line = 'btn min-h-11 border-[1.5px] px-4 text-sm';

  return (
    <main className={shell}>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold">Quản trị lời chúc</h1>
            <p className="text-sm break-all">{email}</p>
          </div>
          <div className="flex gap-3">
            <a href="/" className="btn border-[1.5px] border-night-700 text-night-700">Xem trang chính</a>
            <LogoutButton />
          </div>
        </header>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5" role="group" aria-label="Lọc theo trạng thái">
          {stats.map((s) => (
            <button key={s.key} type="button" aria-pressed={status === s.key}
              onClick={() => { setStatus(s.key); setLimit(STEP); }}
              className="rounded-xl border-2 border-transparent bg-white px-4 py-3 text-left aria-pressed:border-night-700">
              <span className="block text-2xl font-extrabold tabular-nums">{s.value}</span>
              <span className="text-sm font-semibold">{s.text}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(STEP); }}
            placeholder="Tìm tên người gửi, người nhận" aria-label="Tìm theo tên" className="field sm:flex-1" />
          <select value={company} onChange={(e) => { setCompany(e.target.value); setLimit(STEP); }} aria-label="Lọc theo công ty" className="field sm:w-64">
            <option value="all">Tất cả công ty</option>
            {COMPANIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <p className="mt-5 text-sm font-semibold" aria-live="polite">{found.length} lời chúc</p>
        <ul className="mt-3 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {found.slice(0, limit).map((w) => (
            <li key={w.id} className="overflow-hidden rounded-2xl bg-white">
              {w.image_url && (
                <button type="button" onClick={() => setViewing(w)} aria-label={`Phóng to ảnh của ${w.sender_name}`} className="block w-full bg-night-950">
                  <img src={w.image_url} alt="" loading="lazy" className="h-56 w-full object-contain" />
                </button>
              )}
              <div className="p-5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className={`rounded-md px-2.5 py-1 font-bold ${STATUS[w.status].className}`}>{STATUS[w.status].text}</span>
                  <time dateTime={w.created_at} suppressHydrationWarning>
                    {new Date(w.created_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' })}
                  </time>
                </div>
                <p className="mt-4 text-sm font-semibold break-words text-noel">{recipientLabel(w)}</p>
                <p className="mt-1.5 leading-relaxed break-words whitespace-pre-line">{w.message}</p>
                <Sender wish={w} className="mt-4" />
                <div className="mt-5 flex flex-wrap gap-2">
                  {w.status !== 'approved' && (
                    <button type="button" disabled={pending} onClick={() => run(w, 'approve')} className="btn min-h-11 bg-[#0b6b3e] px-4 text-sm text-white hover:bg-[#095732]">
                      {busyId === w.id && !deleting ? 'Đang xử lý…' : 'Duyệt'}
                    </button>
                  )}
                  {w.status === 'pending' && <button type="button" disabled={pending} onClick={() => run(w, 'reject')} className={`${line} border-night-700 text-night-700`}>Từ chối</button>}
                  {w.status === 'approved' && <button type="button" disabled={pending} onClick={() => run(w, 'hide')} className={`${line} border-night-700 text-night-700`}>Ẩn</button>}
                  <button type="button" disabled={pending} onClick={() => setDeleting(w)} className={`${line} border-noel text-noel`}>Xóa</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        {found.length === 0 && <p className="mt-6 rounded-xl bg-white p-6">{status === 'pending' && !query && company === 'all' ? 'Không còn lời chúc nào chờ duyệt.' : 'Không có lời chúc nào khớp bộ lọc.'}</p>}
        {found.length > limit && <button type="button" onClick={() => setLimit((n) => n + STEP)} className="btn mx-auto mt-6 flex border-[1.5px] border-night-700 text-night-700">Xem thêm</button>}
      </div>

      {result && !deleting && (
        <p role={result.ok ? 'status' : 'alert'} className={`fixed inset-x-4 bottom-5 z-30 mx-auto max-w-md rounded-xl px-5 py-4 text-center font-semibold text-white ${result.ok ? 'bg-night-700' : 'bg-noel'}`}>
          {result.message}
        </p>
      )}

      {deleting && (
        <Modal label="Xác nhận xóa" onClose={() => setDeleting(null)} locked={pending} className="w-[min(92vw,28rem)] rounded-2xl bg-white p-7 text-night-900">
          <h2 className="text-xl font-extrabold">Xóa lời chúc này?</h2>
          <p className="mt-3 leading-relaxed break-words">Lời chúc của <b>{deleting.sender_name}</b> và ảnh kèm theo sẽ bị xóa vĩnh viễn, không khôi phục được. Nếu chỉ muốn tạm gỡ xuống, hãy dùng nút Ẩn hoặc Từ chối.</p>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" autoFocus disabled={pending} onClick={() => setDeleting(null)} className="btn border-[1.5px] border-night-700 text-night-700">Giữ lại</button>
            <button type="button" disabled={pending} onClick={() => run(deleting, 'delete')} className="btn bg-noel text-white">{pending ? 'Đang xóa…' : 'Xóa vĩnh viễn'}</button>
          </div>
        </Modal>
      )}
      {viewing && <WishModal viewing={{ wish: viewing }} onClose={() => setViewing(null)} />}
    </main>
  );
}
