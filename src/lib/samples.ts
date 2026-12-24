import type { Wish } from './types';

/**
 * Bài MẪU để xem bố cục khi chạy `npm run dev` mà CHƯA nối Supabase.
 * Bản Production không bao giờ dùng file này (xem use-wishes.ts).
 */
const texts = [
  'Bài mẫu: chúc mọi người một mùa Giáng sinh ấm áp bên gia đình.',
  'Bài mẫu có ảnh: cảm ơn cả nhà vì một năm làm việc hết mình và luôn hỗ trợ nhau.',
  'Bài mẫu: chúc năm mới nhiều sức khỏe.',
  'Bài mẫu dài để kiểm tra bố cục: cảm ơn anh chị em ba công ty đã cùng nhau vượt qua những ngày bận rộn nhất. Mong mùa lễ này ai cũng có thời gian nghỉ ngơi, ăn một bữa thật ngon và kể cho nhau nghe những câu chuyện vui của năm cũ.',
];

export const SAMPLE_WISHES: Wish[] = Array.from({ length: 14 }, (_, i) => ({
  id: `mau-${i + 1}`,
  sender_name: `Người gửi mẫu ${i + 1}`,
  company: ['phuc-thien', 'phuc-thinh', '3dtv'][i % 3],
  recipient_type: i % 3 === 1 ? 'person' : 'all',
  recipient_name: i % 3 === 1 ? `Người nhận mẫu ${i + 1}` : null,
  message: texts[i % texts.length],
  created_at: new Date(Date.UTC(2026, 11, 24, 5, 0, 0) - i * 60_000).toISOString(),
  image_url: i % 4 === 1 ? '/bia-m.webp' : null,
}));
