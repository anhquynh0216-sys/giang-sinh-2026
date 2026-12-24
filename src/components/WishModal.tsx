'use client';

import type { Wish } from '@/lib/types';
import Modal, { CloseButton } from './Modal';
import { Sender, recipientLabel } from './WishCard';

/** Mở lời chúc đầy đủ, hoặc chỉ phóng to một ảnh nhân viên. */
export type Viewing = { wish: Wish } | { photo: string };

export default function WishModal({ viewing, onClose }: { viewing: Viewing; onClose: () => void }) {
  const wish = 'wish' in viewing ? viewing.wish : null;
  const image = 'photo' in viewing ? viewing.photo : viewing.wish.image_url;

  return (
    <Modal
      label={wish ? `Lời chúc của ${wish.sender_name}` : 'Xem ảnh'}
      onClose={onClose}
      className="max-h-[92dvh] w-[min(94vw,56rem)] max-w-none overflow-y-auto rounded-2xl bg-cream text-night-900"
    >
      <div className="sticky top-0 z-10 flex h-0 justify-end">
        <CloseButton onClick={onClose} className="mt-3 mr-3 bg-night-950 text-cream" />
      </div>
      {image && (
        <img
          src={image}
          alt={wish ? `Ảnh của ${wish.sender_name}` : 'Ảnh nhân viên'}
          className="max-h-[66dvh] min-h-40 w-full bg-night-950 object-contain"
        />
      )}
      {wish && (
        <div className="p-6 sm:p-8">
          <p className="pr-12 font-semibold break-words text-noel">{recipientLabel(wish)}</p>
          <p className="mt-3 text-lg leading-relaxed break-words whitespace-pre-line sm:text-xl">{wish.message}</p>
          <Sender wish={wish} className="mt-6" />
        </div>
      )}
    </Modal>
  );
}
