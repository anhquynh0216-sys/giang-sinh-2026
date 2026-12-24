'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { SITE, TV_SLIDE_MS, getCompany } from '@/config/site';
import type { Wish } from '@/lib/types';
import LogoBar from './LogoBar';
import Modal from './Modal';

const COVER = 'cover';

export default function TvMode({ wishes, logos, label, onClose }: {
  wishes: Wish[]; logos: string[]; label: (w: Wish) => string; onClose: () => void;
}) {
  // Lưu theo id thay vì số thứ tự, để danh sách đổi giữa chừng vẫn không nhảy lung tung
  const [currentId, setCurrentId] = useState(COVER);
  const [paused, setPaused] = useState(false);
  const [controls, setControls] = useState(true);
  const seen = useRef<Set<string>>(new Set());
  const list = useRef(wishes);
  list.current = wishes;

  const move = useCallback((step: 1 | -1) => {
    setCurrentId((id) => {
      const ids = [COVER, ...list.current.map((w) => w.id)];
      const fresh = step === 1 && seen.current.size > 0 ? ids.find((x) => x !== COVER && !seen.current.has(x)) : undefined;
      if (fresh) return fresh; // Lời chúc vừa được duyệt sẽ lên hình trước
      const at = ids.indexOf(id);
      return ids[(at + step + ids.length) % ids.length];
    });
  }, []);

  const wish = wishes.find((w) => w.id === currentId);

  useEffect(() => { if (currentId !== COVER) seen.current.add(currentId); }, [currentId]);

  // Bài đang chiếu bị ẩn: chuyển ngay sang bài khác
  useEffect(() => { if (currentId !== COVER && !wish) move(1); }, [currentId, wish, move]);

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => move(1), TV_SLIDE_MS);
    return () => clearTimeout(timer);
  }, [currentId, paused, move, wishes.length]);

  const close = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    onClose();
  }, [onClose]);

  useEffect(() => {
    let idle = setTimeout(() => setControls(false), 3500);
    const wake = () => {
      setControls(true);
      clearTimeout(idle);
      idle = setTimeout(() => setControls(false), 3500);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') move(1);
      else if (e.key === 'ArrowLeft') move(-1);
      else wake();
    };
    // Thoát toàn màn hình bằng Esc cũng thoát luôn trình chiếu
    const onFullscreen = () => { if (!document.fullscreenElement) onClose(); };
    addEventListener('pointermove', wake);
    addEventListener('pointerdown', wake);
    addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFullscreen);

    // Giữ màn hình TV không tự tắt (nếu trình duyệt hỗ trợ)
    let lock: WakeLockSentinel | undefined;
    let ended = false;
    const keepAwake = () => {
      if (document.hidden) return;
      navigator.wakeLock?.request('screen').then((l) => {
        if (ended) void l.release();
        else lock = l;
      }).catch(() => undefined);
    };
    keepAwake();
    document.addEventListener('visibilitychange', keepAwake);

    return () => {
      ended = true;
      clearTimeout(idle);
      removeEventListener('pointermove', wake);
      removeEventListener('pointerdown', wake);
      removeEventListener('keydown', onKey);
      document.removeEventListener('fullscreenchange', onFullscreen);
      document.removeEventListener('visibilitychange', keepAwake);
      void lock?.release();
    };
  }, [move, onClose]);

  const company = wish && getCompany(wish.company);
  const long = (wish?.message.length ?? 0) > 170;

  return (
    <Modal label="Trình chiếu TV" onClose={close}
      className={`h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-night-950 text-cream ${controls ? '' : 'cursor-none'}`}>
      <div className="flex h-full w-full items-center justify-center">
        {/* Khung 16:9, mọi cỡ chữ tính theo bề ngang khung (cqw) */}
        <div className="@container relative aspect-video w-[min(100vw,177.78dvh)] overflow-hidden bg-[linear-gradient(110deg,#0b3559,#021227_75%)]">
          {!wish ? (
            <img key={COVER} src="/bia.webp" alt={SITE.title} className="size-full animate-fade object-contain" />
          ) : (
            <div key={wish.id} className="flex size-full animate-fade items-center gap-[4cqw] px-[5cqw] pt-[4cqw] pb-[11cqw]">
              {wish.image_url && (
                <img src={wish.image_url} alt={`Ảnh của ${wish.sender_name}`}
                  className="h-full max-w-[44%] min-w-0 rounded-[1.2cqw] object-contain" />
              )}
              <div className={`min-w-0 flex-1 ${wish.image_url ? '' : 'px-[7cqw] text-center'}`}>
                <p className="text-[1.7cqw] font-semibold break-words text-gold-200">{label(wish)}</p>
                <p className={`mt-[1.2cqw] leading-[1.5] font-semibold break-words whitespace-pre-line line-clamp-9 ${
                  long || wish.image_url ? 'text-[2.05cqw]' : 'text-[3cqw]'}`}>
                  {wish.message}
                </p>
                <p className="mt-[2cqw] text-[2.1cqw] font-bold break-words text-gold-200">{wish.sender_name}</p>
                <p className="text-[1.5cqw]">{company?.name}</p>
              </div>
            </div>
          )}
          {wish && (
            <div className="absolute inset-x-0 bottom-[1.6cqw] flex justify-center">
              <LogoBar logos={logos} small />
            </div>
          )}
        </div>
      </div>
      <div className={`fixed top-4 right-4 flex gap-2 transition-opacity focus-within:opacity-100 ${controls ? 'opacity-100' : 'opacity-0'}`}>
        <button type="button" onClick={() => move(-1)} className="btn bg-cream text-night-950">Trước</button>
        <button type="button" onClick={() => setPaused((p) => !p)} className="btn bg-cream text-night-950">{paused ? 'Chạy tiếp' : 'Tạm dừng'}</button>
        <button type="button" onClick={() => move(1)} className="btn bg-cream text-night-950">Sau</button>
        <button type="button" onClick={close} className="btn bg-noel text-cream">Thoát</button>
      </div>
    </Modal>
  );
}
