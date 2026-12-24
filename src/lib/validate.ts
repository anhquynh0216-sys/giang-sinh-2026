import { getCompany } from '@/config/site';

export const MAX_NAME = 80;
export const MAX_MESSAGE = 300;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export interface WishInput {
  sender_name: string;
  company: string;
  recipient_type: 'all' | 'person';
  recipient_name: string | null;
  message: string;
  consent_public: boolean;
}

export type FieldErrors = Partial<Record<keyof WishInput | 'image', string>>;

const clean = (value: string) =>
  value
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    // Bỏ ký tự điều khiển và ký tự đảo chiều chữ, giữ lại xuống dòng
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, ' ')
    .trim();

const cleanName = (value: string) => clean(value).replace(/\s+/g, ' ');

/** Đếm theo ký tự thật, giống char_length của Postgres (emoji tính 1). */
export const countChars = (value: string) => [...clean(value)].length;

/** Dùng chung cho cả trình duyệt và server để hai bên luôn cùng một luật. */
export function validateWish(raw: {
  sender_name: string;
  company: string;
  recipient_type: string;
  recipient_name: string;
  message: string;
  consent_public: boolean;
}): { data: WishInput; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const recipient_type = raw.recipient_type === 'person' ? 'person' : 'all';
  const data: WishInput = {
    sender_name: cleanName(raw.sender_name),
    company: raw.company,
    recipient_type,
    recipient_name: recipient_type === 'person' ? cleanName(raw.recipient_name) : null,
    message: clean(raw.message),
    consent_public: raw.consent_public,
  };

  if (!data.sender_name) errors.sender_name = 'Bạn cho biết tên của mình nhé.';
  else if (countChars(data.sender_name) > MAX_NAME) errors.sender_name = `Tên tối đa ${MAX_NAME} ký tự.`;

  if (!getCompany(data.company)) errors.company = 'Bạn chọn công ty của mình nhé.';

  if (raw.recipient_type !== 'all' && raw.recipient_type !== 'person')
    errors.recipient_type = 'Bạn chọn nơi gửi đến nhé.';
  if (data.recipient_type === 'person') {
    if (!data.recipient_name) errors.recipient_name = 'Bạn nhập tên người nhận nhé.';
    else if (countChars(data.recipient_name) > MAX_NAME)
      errors.recipient_name = `Tên tối đa ${MAX_NAME} ký tự.`;
  }

  if (!data.message) errors.message = 'Bạn viết vài dòng lời chúc nhé.';
  else if (countChars(data.message) > MAX_MESSAGE)
    errors.message = `Lời chúc tối đa ${MAX_MESSAGE} ký tự.`;

  if (!data.consent_public) errors.consent_public = 'Bạn cần đồng ý hiển thị công khai trước khi gửi.';

  return { data, errors };
}

/** Tìm kiếm không phân biệt hoa thường và dấu tiếng Việt. */
export const searchKey = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim();
