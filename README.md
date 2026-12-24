# Giáng Sinh Kết Nối 2026

Website gửi ảnh và lời chúc Giáng sinh của Phúc Thiện Pharma, Phúc Thịnh Vaccine và 3D Tech Vision.

- `/`: trang chính, gửi và xem lời chúc
- `/?tv=1`: mở thẳng chế độ trình chiếu TV
- `/admin`: Ban Tổ chức duyệt bài

Công nghệ: Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Supabase. Cần Node.js 20.9 trở lên.

## 1. Tạo dữ liệu trên Supabase

Dự án tham khảo: `https://beceeurotyfenusohlrb.supabase.co`

1. Mở **SQL Editor > New query**, dán toàn bộ `supabase/schema.sql`, bấm **Run**. File này tạo bảng, RLS, 2 kho ảnh và kênh Realtime. Chạy lại nhiều lần vẫn an toàn.
2. Vào phần **Authentication**, mở cài đặt đăng nhập và **tắt cho phép người dùng mới tự đăng ký** ("Allow new users to sign up").
3. Vào **Authentication > Users**, thêm người dùng cho từng thành viên Ban Tổ chức. Chọn tự động xác nhận email ("Auto Confirm User").

> Nếu dự án Supabase đã có bảng `wishes` từ bản website cũ với cấu trúc khác, hãy sao lưu và đổi tên bảng cũ trước khi chạy file SQL. Lệnh `create table if not exists` không sửa bảng đã tồn tại.

## 2. Chạy trên máy tính

```bash
npm install
cp .env.example .env.local
npm run dev
```

Trên Windows (Command Prompt), thay dòng thứ hai bằng `copy .env.example .env.local`.

Mở `.env.local` và điền:

| Biến | Lấy ở đâu |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL dự án Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Phần API Keys, khóa `sb_publishable_...` (hoặc `anon`) |
| `SUPABASE_SECRET_KEY` | Phần API Keys, khóa `sb_secret_...` (hoặc `service_role`) |
| `ADMIN_EMAILS` | Email Ban Tổ chức, cách nhau bằng dấu phẩy |
| `SITE_URL` | Địa chỉ website thật, ví dụ `https://ten-mien.vn` |

`SUPABASE_SECRET_KEY` có toàn quyền trên dữ liệu. Không gửi qua chat, không đưa lên GitHub, không thêm tiền tố `NEXT_PUBLIC_`. Nếu lỡ để lộ, hãy tạo khóa mới và hủy khóa cũ trong Supabase.

Mở <http://localhost:3000>. Muốn xem bố cục với bài mẫu khi chưa nối Supabase, hãy chạy `npm run dev` mà không có file `.env.local`. Bản Production không bao giờ hiện bài mẫu.

## 3. Đưa lên mạng bằng Vercel

1. Đưa thư mục này lên một kho GitHub **riêng tư (Private)**.
2. Vào Vercel, chọn **Add New > Project** và chọn kho vừa tạo.
3. Mở **Environment Variables**, điền 5 biến ở bảng trên rồi bấm **Deploy**.
4. Nếu chưa biết địa chỉ website, có thể bỏ trống `SITE_URL`, điền sau rồi **Redeploy**.

Các biến `NEXT_PUBLIC_...` được ghi vào website lúc build, nên mỗi lần đổi biến phải Redeploy.

Nếu dùng máy chủ riêng: `npm ci && npm run build && npm start`, đặt sau Nginx có HTTPS. Nginx phải **ghi đè** header `X-Forwarded-For` bằng `$remote_addr`, nếu không người gửi có thể giả IP để vượt giới hạn tần suất.

## 4. Kiểm tra trước khi gửi link cho mọi người

1. Mở trang chính trên điện thoại từ Zalo, gửi một lời chúc có ảnh.
2. Vào `/admin`, thấy bài ở mục **Chờ duyệt**, bấm **Duyệt**.
3. Trang chính đang mở phải tự hiện lời chúc sau vài giây. Nếu phải chờ khoảng 1 phút thì Realtime chưa hoạt động, xem mục 6.
4. Bấm **Ẩn**: lời chúc phải biến mất khỏi trang chính.
5. Xóa bài thử.

## 5. Thay ảnh và nội dung

Mọi ảnh đặt trực tiếp trong `public/`, không tạo thư mục con.

- **Ảnh nhân viên:** thả ảnh vào `public/`, điền tên vào `STAFF_PHOTOS` trong `src/config/site.ts`:
  ```ts
  export const STAFF_PHOTOS: string[] = ['nhan-vien-01.jpg', 'nhan-vien-02.jpg'];
  ```
  Trái tim hiện tối đa 21 ảnh trên máy tính, 16 ảnh trên điện thoại. Nên thu nhỏ mỗi ảnh còn khoảng 800 px. Ô còn trống dùng ảnh của lời chúc đã duyệt, sau đó đến họa tiết.
- **Vòng thông:** thả `vong-thong.webp` vào `public/`.
- **Logo:** thay file cùng tên `phuc-thien.png`, `phuc-thinh.png`, `3dtv.png`. Nếu tỷ lệ ảnh thay đổi, sửa `width`, `height` trong `site.ts`.
- **Lời chúc ngẫu nhiên, thời gian mỗi slide TV:** cũng trong `src/config/site.ts`.

Sau khi thêm ảnh hoặc sửa file, phải build/deploy lại.

## 6. Xử lý sự cố

| Hiện tượng | Nguyên nhân và cách xử lý |
|---|---|
| "Website chưa được kết nối dữ liệu" | Thiếu biến môi trường. Điền đủ rồi khởi động lại hoặc Redeploy |
| "Chưa tải được lời chúc" | Chưa chạy `schema.sql`, sai URL hoặc sai khóa công khai |
| Không đăng nhập được `/admin` | Email chưa có trong `ADMIN_EMAILS`, hoặc người dùng chưa được xác nhận |
| Bài duyệt sau khoảng 1 phút mới hiện | Realtime chưa thông. Chạy lại `schema.sql` và kiểm tra Realtime đang bật |
| "Bạn gửi hơi nhanh rồi" | Mỗi thiết bị gửi 3 lời/10 phút, mỗi địa chỉ mạng 60 lời/10 phút. Chỉnh `DEVICE_LIMIT`, `IP_LIMIT` trong `src/app/api/wishes/route.ts` |
| Ảnh iPhone không nhận | Ảnh HEIC. Đổi sang JPG, hoặc chụp màn hình ảnh đó rồi gửi |

## 7. Giới hạn cần biết

- Website không yêu cầu mật khẩu: ai có link đều xem được bài đã duyệt. Công cụ tìm kiếm được yêu cầu không lập chỉ mục.
- Khi ẩn bài, ảnh bị gỡ khỏi kho công khai nhưng bản lưu tạm có thể còn vài phút. Ảnh người khác đã tải về thì không thu hồi được.
- Giới hạn tần suất và ô bẫy bot chỉ chặn spam cơ bản. Duyệt bài vẫn là lớp bảo vệ chính.
