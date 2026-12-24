import { getCompany } from '@/config/site';
import type { Wish } from '@/lib/types';

export const recipientLabel = (w: Pick<Wish, 'recipient_type' | 'recipient_name'>) =>
  w.recipient_type === 'person' && w.recipient_name ? `Gửi ${w.recipient_name}` : 'Gửi toàn thể mọi người';

export function Sender({ wish, className = '' }: { wish: Pick<Wish, 'sender_name' | 'company'>; className?: string }) {
  const company = getCompany(wish.company);
  return (
    <div className={className}>
      <p className="font-bold break-words">{wish.sender_name}</p>
      <p className="mt-0.5 flex items-center gap-2 text-sm text-night-900/80">
        <span className="size-2.5 shrink-0 rounded-full" style={{ background: company?.color }} aria-hidden="true" />
        {company?.name}
      </p>
    </div>
  );
}

export default function WishCard({ wish, onOpen }: { wish: Wish; onOpen: (wish: Wish) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(wish)}
      className="flex w-full animate-rise flex-col overflow-hidden rounded-2xl bg-cream text-left text-night-900 shadow-[0_10px_24px_rgb(1_9_20/0.35)] transition-transform hover:-translate-y-1"
    >
      {wish.image_url && (
        <img
          src={wish.image_url}
          alt={`Ảnh của ${wish.sender_name}`}
          loading="lazy"
          className="aspect-[4/3] w-full bg-night-800 object-cover object-top"
        />
      )}
      <div className="flex w-full flex-1 flex-col p-4 sm:p-5">
        <p className="text-sm font-semibold break-words text-noel">{recipientLabel(wish)}</p>
        <p className={`mt-2 break-words ${wish.image_url ? 'line-clamp-4 leading-relaxed' : 'line-clamp-7 text-lg leading-relaxed font-medium'}`}>{wish.message}</p>
        <Sender wish={wish} className="mt-auto pt-4" />
      </div>
    </button>
  );
}
