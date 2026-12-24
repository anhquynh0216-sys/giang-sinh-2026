import { randomUUID } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import sharp from 'sharp';
import { PENDING_BUCKET, clientIp, getAdminClient, isServerConfigured, takeRateLimit } from '@/lib/server';
import { MAX_IMAGE_BYTES, validateWish, type FieldErrors } from '@/lib/validate';

export const runtime = 'nodejs';
export const maxDuration = 30;

const SUCCESS = 'Lời chúc đã được gửi thành công và đang chờ Ban Tổ chức duyệt.';
const DEVICE_COOKIE = 'gskn_device';
const WINDOW_SECONDS = 10 * 60;
const DEVICE_LIMIT = 3;
const IP_LIMIT = 60; // Cả văn phòng thường dùng chung một IP nên giới hạn này phải rộng

const fail = (status: number, message: string, errors?: FieldErrors) =>
  NextResponse.json({ ok: false, message, errors }, { status });

/** Kiểm tra chữ ký ở đầu file, không tin vào tên file hay Content-Type. */
function hasImageSignature(b: Buffer): boolean {
  const jpeg = b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP';
  return jpeg || png || webp;
}

export async function POST(request: NextRequest) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return fail(403, 'Yêu cầu không hợp lệ.');
  if (Number(request.headers.get('content-length') ?? 0) > MAX_IMAGE_BYTES + 100_000)
    return fail(413, 'Ảnh vượt quá 5 MB. Bạn chọn ảnh nhỏ hơn nhé.');

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(400, 'Dữ liệu gửi lên không hợp lệ. Bạn thử lại nhé.');
  }
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === 'string' ? value : '';
  };

  // Honeypot: người thật không thấy ô này. Bot điền vào thì giả vờ thành công.
  if (text('ma_phu')) return NextResponse.json({ ok: true, message: SUCCESS });

  const { data, errors } = validateWish({
    sender_name: text('sender_name'),
    company: text('company'),
    recipient_type: text('recipient_type'),
    recipient_name: text('recipient_name'),
    message: text('message'),
    consent_public: text('consent_public') === 'true',
  });

  const entry = form.get('image');
  const file = entry instanceof File && entry.size > 0 ? entry : null;
  if (file && file.size > MAX_IMAGE_BYTES) errors.image = 'Ảnh vượt quá 5 MB. Bạn chọn ảnh nhỏ hơn nhé.';
  if (Object.keys(errors).length > 0) return fail(400, 'Bạn kiểm tra lại các ô được đánh dấu nhé.', errors);

  if (!isServerConfigured()) return fail(503, 'Website chưa được kết nối dữ liệu. Vui lòng báo Ban Tổ chức.');

  const known = request.cookies.get(DEVICE_COOKIE)?.value;
  const device = known && /^[0-9a-f-]{36}$/.test(known) ? known : randomUUID();

  try {
    const allowed =
      (await takeRateLimit('ip', await clientIp(), IP_LIMIT, WINDOW_SECONDS)) &&
      (await takeRateLimit('device', device, DEVICE_LIMIT, WINDOW_SECONDS));
    if (!allowed) return fail(429, 'Bạn gửi hơi nhanh rồi. Vui lòng thử lại sau 10 phút.');

    const supabase = getAdminClient();
    let imagePath: string | null = null;

    if (file) {
      const input = Buffer.from(await file.arrayBuffer());
      const invalid = 'Ảnh không hợp lệ. Bạn chọn ảnh JPG, PNG hoặc WebP khác nhé.';
      if (!hasImageSignature(input)) return fail(400, invalid, { image: invalid });

      let output: Buffer;
      try {
        // Mã hóa lại: xoay đúng chiều, xóa EXIF/GPS và mọi dữ liệu gắn kèm
        output = await sharp(input, { limitInputPixels: 50_000_000 })
          .rotate()
          .resize(1600, 1600, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 82 })
          .toBuffer();
      } catch {
        return fail(400, invalid, { image: invalid });
      }

      imagePath = `${randomUUID()}.webp`;
      const { error } = await supabase.storage
        .from(PENDING_BUCKET)
        .upload(imagePath, output, { contentType: 'image/webp' });
      if (error) throw new Error(`upload: ${error.message}`);
    }

    const { error } = await supabase.from('wishes').insert({ ...data, image_path: imagePath, status: 'pending' });
    if (error) {
      if (imagePath) await supabase.storage.from(PENDING_BUCKET).remove([imagePath]);
      throw new Error(`insert: ${error.message}`);
    }
  } catch (error) {
    console.error('[wishes]', error);
    return fail(500, 'Chưa gửi được lời chúc do lỗi hệ thống. Bạn thử lại sau ít phút nhé.');
  }

  const response = NextResponse.json({ ok: true, message: SUCCESS }, { status: 201 });
  response.cookies.set(DEVICE_COOKIE, device, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30,
    path: '/',
  });
  return response;
}
