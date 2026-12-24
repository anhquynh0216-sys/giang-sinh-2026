'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { searchKey } from '@/lib/validate';
import { useWishes } from '@/lib/use-wishes';
import type { Wish } from '@/lib/types';
import type { Assets } from './Home';
import HeartMosaic, { type HeartTile } from './HeartMosaic';
import Modal, { CloseButton } from './Modal';
import TvMode from './TvMode';
import WishCard, { recipientLabel } from './WishCard';
import WishModal, { type Viewing } from './WishModal';

const GRID_STEP = 24;

function AllWishes({ wishes, onOpen, onClose }: { wishes: Wish[]; onOpen: (w: Wish) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(GRID_STEP);
  const found = useMemo(() => {
    const q = searchKey(query);
    return q ? wishes.filter((w) => searchKey(`${w.sender_name} ${w.recipient_name ?? ''}`).includes(q)) : wishes;
  }, [wishes, query]);

  return (
    <Modal label="Tất cả lời chúc" onClose={onClose}
      className="h-[100dvh] max-h-none w-screen max-w-none overflow-y-auto bg-night-900 text-cream">
      <div className="sticky top-0 z-10 bg-night-900 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3">
          <h2 className="order-1 flex-1 text-xl font-bold text-gold-200">Tất cả lời chúc</h2>
          <input type="search" value={query} placeholder="Tìm theo tên người gửi, người nhận"
            aria-label="Tìm theo tên" onChange={(e) => { setQuery(e.target.value); setLimit(GRID_STEP); }}
            className="field order-3 sm:order-2 sm:w-96" />
          <CloseButton onClick={onClose} className="order-2 bg-cream text-night-950 sm:order-3" />
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 pt-3 pb-12 sm:px-8">
        <p className="mb-4 text-sm text-cream/80" aria-live="polite">
          {found.length > 0 ? `${found.length} lời chúc` : `Không tìm thấy lời chúc nào có tên “${query}”.`}
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {found.slice(0, limit).map((w) => <WishCard key={w.id} wish={w} onOpen={onOpen} />)}
        </div>
        {found.length > limit && (
          <button type="button" onClick={() => setLimit((n) => n + GRID_STEP)} className="btn btn-line mx-auto mt-8 flex">
            Xem thêm
          </button>
        )}
      </div>
    </Modal>
  );
}

export default function WishSpace({ logos, staffPhotos, hasGarland, onSend }: Assets & { onSend: () => void }) {
  const { wishes, state, refresh } = useWishes();
  const [viewing, setViewing] = useState<Viewing | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [tv, setTv] = useState(false);
  const openWish = useCallback((wish: Wish) => setViewing({ wish }), []);

  // Mở thẳng chế độ TV bằng địa chỉ /?tv=1
  useEffect(() => {
    if (new URLSearchParams(location.search).get('tv') === '1') setTv(true);
  }, []);

  const tiles = useMemo<HeartTile[]>(() => [
    ...staffPhotos.map((photo) => ({ src: photo, alt: 'Ảnh nhân viên', viewing: { photo } })),
    ...wishes.flatMap((wish) => wish.image_url
      ? [{ src: wish.image_url, alt: `Ảnh của ${wish.sender_name}`, viewing: { wish } }] : []),
  ], [staffPhotos, wishes]);

  // Bài đang mở mà bị Ban Tổ chức ẩn thì đóng lại
  const current = viewing && 'wish' in viewing && !wishes.some((w) => w.id === viewing.wish.id) ? null : viewing;

  const left = [wishes[0], wishes[2]].filter(Boolean);
  const right = [wishes[1], wishes[3]].filter(Boolean);
  const below = wishes.slice(4, 12);

  return (
    <section id="khong-gian" className="bg-[linear-gradient(#0a2c4d,#021227)] px-4 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-7xl">
        {hasGarland && <img src="/vong-thong.webp" alt="" className="mx-auto mb-6 max-h-40 w-auto max-w-full object-contain" />}
        <h2 className="text-center text-2xl leading-snug font-bold text-gold-200 sm:text-4xl">Không gian Giáng sinh chung</h2>

        <div className="mt-10 grid items-center gap-8 lg:grid-cols-[1fr_minmax(0,38rem)_1fr]">
          <div className="lg:order-2"><HeartMosaic tiles={tiles} onOpen={setViewing} /></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:order-1 lg:grid-cols-1 lg:gap-6">
            {left.map((w) => <WishCard key={w.id} wish={w} onOpen={openWish} />)}
          </div>
          <div className="-mt-4 grid gap-4 sm:grid-cols-2 lg:order-3 lg:mt-0 lg:grid-cols-1 lg:gap-6">
            {right.map((w) => <WishCard key={w.id} wish={w} onOpen={openWish} />)}
          </div>
        </div>

        {below.length > 0 && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4 lg:gap-6">
            {below.map((w) => <WishCard key={w.id} wish={w} onOpen={openWish} />)}
          </div>
        )}

        {wishes.length === 0 && (
          <div className="mx-auto max-w-md text-center" aria-live="polite">
            {state === 'loading' && <p className="text-cream/85">Đang tải lời chúc…</p>}
            {state === 'error' && (
              <>
                <p>Chưa tải được lời chúc. Bạn kiểm tra kết nối mạng rồi thử lại nhé.</p>
                <button type="button" onClick={refresh} className="btn btn-line mt-4">Tải lại</button>
              </>
            )}
            {state === 'ready' && (
              <>
                <p className="text-lg">Chưa có lời chúc nào ở đây. Bạn mở đầu nhé?</p>
                <button type="button" onClick={onSend} className="btn btn-gold mt-5">Gửi ảnh &amp; lời chúc</button>
              </>
            )}
          </div>
        )}

        {wishes.length > 0 && (
          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" onClick={onSend} className="btn btn-gold">Gửi ảnh &amp; lời chúc</button>
            <button type="button" onClick={() => setShowAll(true)} className="btn btn-line">Xem tất cả ({wishes.length})</button>
            <button type="button" className="btn btn-line"
              onClick={() => {
                // Phải gọi ngay trong thao tác bấm thì trình duyệt mới cho toàn màn hình
                document.documentElement.requestFullscreen?.().catch(() => undefined);
                setTv(true);
              }}>
              Trình chiếu TV
            </button>
          </div>
        )}
      </div>

      {showAll && <AllWishes wishes={wishes} onOpen={openWish} onClose={() => setShowAll(false)} />}
      {tv && <TvMode wishes={wishes} logos={logos} label={recipientLabel} onClose={() => setTv(false)} />}
      {current && <WishModal viewing={current} onClose={() => setViewing(null)} />}
    </section>
  );
}
