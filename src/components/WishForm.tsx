'use client';

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { COMPANIES } from '@/config/site';
import { IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_MESSAGE, MAX_NAME, countChars, validateWish, type FieldErrors } from '@/lib/validate';
import Modal, { CloseButton } from './Modal';
import { Sender, recipientLabel } from './WishCard';

const EMPTY = {
  sender_name: '', company: '', recipient_type: 'all', recipient_name: '',
  message: '', consent_public: false, ma_phu: '',
};
type Values = typeof EMPTY;
const MAX_ORIGINAL_BYTES = 30 * 1024 * 1024;

function Field({ id, label, error, hint, children }: {
  id: string; label: string; error?: string; hint?: ReactNode; children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-semibold">{label}</label>
        {hint}
      </div>
      {children}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm font-semibold text-noel">{error}</p>}
    </div>
  );
}

export default function WishForm({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<'edit' | 'preview' | 'done'>('edit');
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const pick = useRef(0);
  const top = useRef<HTMLDivElement>(null);

  // Thu hồi URL tạm khi đổi ảnh hoặc đóng popup
  useEffect(() => () => { if (image) URL.revokeObjectURL(image.url); }, [image]);
  useEffect(() => { top.current?.closest('dialog')?.scrollTo({ top: 0 }); }, [step]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const showErrors = (next: FieldErrors) => {
    setErrors(next);
    setStep('edit');
    requestAnimationFrame(() => {
      top.current?.closest('dialog')?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    });
  };

  async function chooseImage(file: File | undefined) {
    const ticket = ++pick.current;
    setErrors((e) => ({ ...e, image: undefined }));
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type))
      return setErrors((e) => ({ ...e, image: 'Chỉ nhận ảnh JPG, PNG hoặc WebP. Ảnh HEIC của iPhone cần đổi sang JPG trước.' }));
    if (file.size > MAX_ORIGINAL_BYTES)
      return setErrors((e) => ({ ...e, image: 'Ảnh gốc quá lớn (trên 30 MB). Bạn chọn ảnh khác nhé.' }));

    setCompressing(true);
    try {
      const { default: compress } = await import('browser-image-compression');
      // useWebWorker sẽ tải mã từ CDN bên ngoài, nên tắt để không phụ thuộc bên thứ ba
      const small = await compress(file, { maxSizeMB: 1, maxWidthOrHeight: 1600, useWebWorker: false });
      if (ticket !== pick.current) return;
      if (small.size > MAX_IMAGE_BYTES) throw new Error('too large');
      setImage({ file: small, url: URL.createObjectURL(small) });
    } catch {
      if (ticket === pick.current)
        setErrors((e) => ({ ...e, image: 'Không đọc được ảnh này. Bạn thử chọn ảnh khác nhé.' }));
    } finally {
      if (ticket === pick.current) setCompressing(false);
    }
  }

  function preview(event: FormEvent) {
    event.preventDefault();
    setNotice('');
    const result = validateWish(values);
    if (Object.keys(result.errors).length > 0) return showErrors(result.errors);
    setErrors({});
    setStep('preview');
  }

  async function send() {
    if (sending) return;
    setSending(true);
    setNotice('');
    try {
      const body = new FormData();
      Object.entries(values).forEach(([k, v]) => body.set(k, String(v)));
      if (image) body.set('image', image.file, 'anh');
      const response = await fetch('/api/wishes', { method: 'POST', body });
      const result = (await response.json().catch(() => null)) as { ok: boolean; message: string; errors?: FieldErrors } | null;
      if (response.ok && result?.ok) {
        setNotice(result.message);
        setStep('done');
      } else {
        setNotice(result?.message ?? (response.status === 413 ? 'Ảnh quá lớn. Bạn chọn ảnh nhỏ hơn nhé.' : 'Chưa gửi được lời chúc. Bạn thử lại nhé.'));
        if (result?.errors) showErrors(result.errors);
      }
    } catch {
      setNotice('Không có kết nối mạng. Nội dung của bạn vẫn còn đây, hãy thử gửi lại.');
    } finally {
      setSending(false);
    }
  }

  const invalid = (key: keyof FieldErrors, id: string) =>
    errors[key] ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {};
  const count = countChars(values.message);
  const clean = validateWish(values).data;
  const title = { edit: 'Gửi ảnh & lời chúc', preview: 'Xem trước', done: 'Cảm ơn bạn!' }[step];

  return (
    <Modal label="Gửi ảnh và lời chúc" onClose={onClose} locked={sending}
      className="h-[100dvh] max-h-none w-screen max-w-none overflow-y-auto bg-cream text-night-900 sm:h-auto sm:max-h-[92dvh] sm:w-[36rem] sm:rounded-2xl">
      <div ref={top} className="sticky top-0 z-10 flex items-center justify-between bg-cream py-3 pr-3 pl-5 sm:pl-8">
        <h2 className="text-xl font-extrabold text-night-700">{title}</h2>
        {!sending && <CloseButton onClick={onClose} className="hover:bg-night-950/10" />}
      </div>

      <div className="px-5 pb-6 sm:px-8 sm:pb-8">
        {notice && step !== 'done' && (
          <p role="alert" className="mb-5 rounded-lg bg-noel px-4 py-3 font-semibold text-white">{notice}</p>
        )}

        {step === 'edit' && (
          <form onSubmit={preview} noValidate className="flex flex-col gap-5">
            <Field id="sender" label="Tên của bạn" error={errors.sender_name}>
              <input id="sender" className="field" autoComplete="name" maxLength={MAX_NAME} value={values.sender_name}
                onChange={(e) => set('sender_name', e.target.value)} {...invalid('sender_name', 'sender')} />
            </Field>

            <Field id="company" label="Công ty" error={errors.company}>
              <select id="company" className="field" value={values.company}
                onChange={(e) => set('company', e.target.value)} {...invalid('company', 'company')}>
                <option value="" disabled>Chọn công ty</option>
                {COMPANIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>

            <fieldset>
              <legend className="mb-1.5 font-semibold">Gửi đến</legend>
              <div className="grid grid-cols-2 gap-3">
                {[['all', 'Toàn thể'], ['person', 'Một người cụ thể']].map(([value, text]) => (
                  <label key={value} className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-[0.65rem] border-[1.5px] border-[#b9c2cd] bg-white px-3 leading-tight has-checked:border-night-700 has-checked:bg-[#e3f1f9] has-checked:font-semibold">
                    <input type="radio" name="recipient_type" value={value} checked={values.recipient_type === value}
                      onChange={() => set('recipient_type', value)} className="size-5 shrink-0 accent-night-700" />
                    {text}
                  </label>
                ))}
              </div>
            </fieldset>

            {values.recipient_type === 'person' && (
              <Field id="recipient" label="Tên người nhận" error={errors.recipient_name}>
                <input id="recipient" className="field" autoComplete="off" maxLength={MAX_NAME} value={values.recipient_name}
                  onChange={(e) => set('recipient_name', e.target.value)} {...invalid('recipient_name', 'recipient')} />
              </Field>
            )}

            <Field id="message" label="Lời chúc" error={errors.message}
              hint={<span className={`text-sm tabular-nums ${count > MAX_MESSAGE ? 'font-bold text-noel' : 'text-night-900/75'}`}>{count}/{MAX_MESSAGE}</span>}>
              <textarea id="message" rows={5} className="field resize-y leading-relaxed" value={values.message}
                onChange={(e) => set('message', e.target.value)} {...invalid('message', 'message')} />
            </Field>

            <Field id="image" label="Ảnh (không bắt buộc)" error={errors.image}>
              {image && !compressing && (
                <div className="mb-3 flex items-center gap-4">
                  <img src={image.url} alt="Ảnh bạn đã chọn" className="size-24 rounded-lg object-cover object-top" />
                  <button type="button" onClick={() => setImage(null)} className="btn border-[1.5px] border-noel text-noel">Bỏ ảnh này</button>
                </div>
              )}
              <input id="image" type="file" accept={IMAGE_TYPES.join(',')} disabled={compressing}
                onChange={(e) => { void chooseImage(e.target.files?.[0]); e.target.value = ''; }}
                className="peer sr-only" {...invalid('image', 'image')} />
              <label htmlFor="image" className="btn w-full cursor-pointer border-[1.5px] border-dashed border-night-700 bg-white text-night-700 peer-focus-visible:outline-3 peer-focus-visible:outline-ice">
                {compressing ? 'Đang xử lý ảnh…' : image ? 'Đổi ảnh khác' : 'Chọn ảnh JPG, PNG hoặc WebP'}
              </label>
            </Field>

            {/* Honeypot: ẩn với người dùng và trình đọc màn hình */}
            <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
              <label>Để trống ô này<input tabIndex={-1} autoComplete="off" name="ma_phu" value={values.ma_phu} onChange={(e) => set('ma_phu', e.target.value)} /></label>
            </div>

            <div>
              <label className="flex cursor-pointer items-start gap-3 py-1 leading-relaxed">
                <input type="checkbox" checked={values.consent_public} onChange={(e) => set('consent_public', e.target.checked)}
                  className="mt-0.5 size-6 shrink-0 accent-night-700" {...invalid('consent_public', 'consent')} />
                <span>Tôi đồng ý hiển thị công khai ảnh và lời chúc này, và người trong ảnh cũng đồng ý.</span>
              </label>
              {errors.consent_public && <p id="consent-error" className="mt-1.5 text-sm font-semibold text-noel">{errors.consent_public}</p>}
            </div>

            <button type="submit" disabled={compressing} className="btn bg-night-700 text-white hover:bg-night-800">Xem trước</button>
          </form>
        )}

        {step === 'preview' && (
          <div>
            <div className="overflow-hidden rounded-xl border border-[#d9cba8] bg-white">
              {image && <img src={image.url} alt="Ảnh sẽ gửi" className="max-h-[45dvh] w-full bg-night-950 object-contain" />}
              <div className="p-5">
                <p className="text-sm font-semibold break-words text-noel">{recipientLabel(clean)}</p>
                <p className="mt-2 text-lg leading-relaxed break-words whitespace-pre-line">{clean.message}</p>
                <Sender wish={clean} className="mt-5" />
              </div>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-[auto_1fr]">
              <button type="button" onClick={send} disabled={sending} aria-busy={sending} className="btn bg-night-700 text-white hover:bg-night-800 sm:order-2">
                {sending ? 'Đang gửi…' : 'Gửi lời chúc'}
              </button>
              <button type="button" onClick={() => setStep('edit')} disabled={sending} className="btn border-[1.5px] border-night-700 text-night-700">Sửa lại</button>
            </div>
          </div>
        )}

        {step === 'done' && (
          <div className="py-6 text-center">
            <p role="status" className="text-lg leading-relaxed font-semibold">{notice}</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={onClose} className="btn bg-night-700 text-white hover:bg-night-800">Về trang chính</button>
              <button type="button" className="btn border-[1.5px] border-night-700 text-night-700"
                onClick={() => {
                  setValues({ ...EMPTY, sender_name: values.sender_name, company: values.company });
                  setImage(null);
                  setNotice('');
                  setStep('edit');
                }}>
                Gửi thêm lời chúc
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
