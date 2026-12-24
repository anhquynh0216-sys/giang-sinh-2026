-- =====================================================================
-- GIÁNG SINH KẾT NỐI 2026 - Supabase schema
-- Cách dùng: Supabase > SQL Editor > New query > dán toàn bộ file > Run.
-- Chạy lại nhiều lần vẫn an toàn, không xóa dữ liệu đã có.
-- =====================================================================

-- 1. BẢNG LỜI CHÚC -----------------------------------------------------
create table if not exists public.wishes (
  id             uuid primary key default gen_random_uuid(),
  sender_name    text not null
                 check (char_length(btrim(sender_name)) between 1 and 80),
  company        text not null
                 check (company in ('phuc-thien', 'phuc-thinh', '3dtv')),
  recipient_type text not null default 'all'
                 check (recipient_type in ('all', 'person')),
  recipient_name text,
  message        text not null
                 check (char_length(btrim(message)) >= 1 and char_length(message) <= 300),
  image_path     text
                 check (image_path is null or image_path ~ '^[0-9a-f-]{36}\.webp$'),
  status         text not null default 'pending'
                 check (status in ('pending', 'approved', 'rejected', 'hidden')),
  consent_public boolean not null check (consent_public),
  created_at     timestamptz not null default now(),
  constraint wishes_recipient_check check (
    (recipient_type = 'all' and recipient_name is null)
    or
    (recipient_type = 'person' and recipient_name is not null
     and char_length(btrim(recipient_name)) between 1 and 80)
  )
);

create index if not exists wishes_status_created_idx
  on public.wishes (status, created_at desc, id desc);

-- 2. PHÂN QUYỀN + ROW LEVEL SECURITY -----------------------------------
alter table public.wishes enable row level security;

revoke all on table public.wishes from public, anon, authenticated;
grant select on table public.wishes to anon, authenticated;
grant all    on table public.wishes to service_role;

-- Khách chỉ đọc được bài đã duyệt. Không có policy ghi/sửa/xóa,
-- nên mọi thay đổi bắt buộc phải đi qua server của website.
drop policy if exists "Khach xem bai da duyet" on public.wishes;
create policy "Khach xem bai da duyet"
  on public.wishes for select
  to anon, authenticated
  using (status = 'approved');

-- 3. GIỚI HẠN TẦN SUẤT GỬI ----------------------------------------------
-- "key" là mã băm HMAC, không lưu địa chỉ IP gốc.
create table if not exists public.rate_limits (
  key          text primary key,
  window_start timestamptz not null default now(),
  hits         integer not null default 1
);

alter table public.rate_limits enable row level security;
revoke all on table public.rate_limits from public, anon, authenticated;
grant all  on table public.rate_limits to service_role;

create or replace function public.take_rate_limit(
  p_key text, p_limit integer, p_window_seconds integer
) returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_hits integer;
begin
  -- Thỉnh thoảng dọn các dòng cũ hơn 1 ngày
  if random() < 0.02 then
    delete from public.rate_limits
    where key in (
      select r.key from public.rate_limits r
      where r.window_start < now() - interval '1 day'
      for update skip locked
    );
  end if;

  insert into public.rate_limits as r (key) values (p_key)
  on conflict (key) do update set
    hits = case
      when r.window_start < now() - make_interval(secs => p_window_seconds) then 1
      else r.hits + 1 end,
    window_start = case
      when r.window_start < now() - make_interval(secs => p_window_seconds) then now()
      else r.window_start end
  returning hits into v_hits;

  return v_hits <= p_limit;
end;
$$;

revoke all on function public.take_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.take_rate_limit(text, integer, integer) to service_role;

-- 4. KHO ẢNH -----------------------------------------------------------
-- wishes-pending: riêng tư, chứa bản gốc của mọi ảnh được gửi lên.
-- wishes-public : công khai, chỉ chứa ảnh của bài đang được duyệt.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('wishes-pending', 'wishes-pending', false, 5242880, array['image/webp']),
  ('wishes-public',  'wishes-public',  true,  5242880, array['image/webp'])
on conflict (id) do update set
  public             = excluded.public,
  file_size_limit    = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
-- Không tạo policy nào trên storage.objects: khách không thể liệt kê,
-- tải lên hay xóa file. Chỉ server (khóa bí mật) làm được.

-- 5. REALTIME ----------------------------------------------------------
-- Chỉ phát tín hiệu "có thay đổi" kèm id, không kèm nội dung.
-- Trình duyệt nhận tín hiệu rồi tự đọc lại dữ liệu qua RLS.
create or replace function public.notify_wishes_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (tg_op <> 'INSERT' and old.status = 'approved')
     or (tg_op <> 'DELETE' and new.status = 'approved') then
    perform realtime.send(
      jsonb_build_object('id', coalesce(new.id, old.id)),
      'changed',
      'wishes:public',
      true
    );
  end if;
  return null;
end;
$$;

revoke all on function public.notify_wishes_changed() from public, anon, authenticated;

drop trigger if exists wishes_notify on public.wishes;
create trigger wishes_notify
  after insert or update or delete on public.wishes
  for each row execute function public.notify_wishes_changed();

-- Khách được NGHE đúng một kênh này. Không có policy INSERT
-- nên khách không thể phát tín hiệu giả.
drop policy if exists "Khach nghe kenh loi chuc" on realtime.messages;
create policy "Khach nghe kenh loi chuc"
  on realtime.messages for select
  to anon, authenticated
  using (realtime.topic() = 'wishes:public' and extension = 'broadcast');
