export type WishStatus = 'pending' | 'approved' | 'rejected' | 'hidden';

/** Phần dữ liệu khách được phép xem. */
export interface Wish {
  id: string;
  sender_name: string;
  company: string;
  recipient_type: 'all' | 'person';
  recipient_name: string | null;
  message: string;
  created_at: string;
  image_url: string | null;
}

/** Dữ liệu trong trang quản trị. */
export interface AdminWish extends Wish {
  status: WishStatus;
}
