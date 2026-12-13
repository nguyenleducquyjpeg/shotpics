# ShotPics — Nền tảng gửi ảnh chọn lọc & Portfolio miễn phí cho Nhiếp ảnh gia

Mã nguồn mở giúp bất kỳ nhiếp ảnh gia / studio nào cũng có thể **tự tạo website gửi album cho khách chọn ảnh & trưng bày Portfolio riêng** hoàn toàn miễn phí (**0đ hosting**, **0 tốn dung lượng server** vì đồng bộ trực tiếp từ **Google Drive**).

> **Demo thực tế:** [Quy Studio Portfolio](https://album-quystudio.vercel.app)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fnguyenleducquyjpeg%2Fshotpics&env=TURSO_DATABASE_URL,TURSO_AUTH_TOKEN,OWNER_SECRET_KEY,SESSION_SECRET,STUDIO_NAME&envDescription=Nh%E1%BA%ADp%20th%C3%B4ng%20tin%20Database%20Turso%20mi%E1%BB%85n%20ph%C3%AD%20v%C3%A0%20chu%E1%BB%97i%20b%C3%AD%20m%E1%BA%ADt%20ri%C3%AAng%20c%E1%BB%A7a%20Studio%20b%E1%BA%A1n&project-name=my-photo-studio&repository-name=my-photo-studio)

---

## Tính năng nổi bật

### Dành cho Khách hàng
- **Xem & thả tim chọn ảnh siêu mượt trên điện thoại:** Giao diện tối sang trọng, phóng to toàn màn hình (Lightbox), vuốt chuyển ảnh, hiển thị tên file rõ ràng.
- **Tối ưu album lớn (900+ ảnh) không bị văng trên iPhone / Messenger:** Tự động phân trang 36 ảnh/trang, ghi nhớ vị trí trang đang xem để không phải lướt lại từ đầu.
- **Chốt danh sách & giới hạn số ảnh gói chụp:** Hỗ trợ đặt giới hạn số ảnh theo gói chụp, khách bấm **Chốt danh sách** sẽ tự khoá lựa chọn và chuyển đơn sang trạng thái **Cần retouch**.
- **Nhận ảnh đã chỉnh & tải ảnh gốc trên cùng 1 link:** Sau khi retouch xong, nhiếp ảnh gia chỉ cần gắn thêm thư mục Google Drive **Ảnh đã chỉnh** — khách mở đúng link cũ để xem và tải ảnh hoàn thiện chất lượng cao.

### Dành cho Nhiếp ảnh gia
- **Không tốn dung lượng lưu trữ & băng thông:** Chỉ dán link thư mục Google Drive công khai. Ảnh load thẳng từ Google CDN (gần như không tiêu tốn băng thông Vercel Hobby 10 GB/tháng).
- **Tách ảnh tự động 1-click cho Photoshop (`.bat`):** Tải file `.bat` bỏ vào thư mục ảnh trên Windows → nhấp đúp là tự copy toàn bộ file **JPG + file RAW** (trong thư mục `Raw/`) của các tấm khách đã thả tim vào thư mục `Da_Chon`.
- **Xuất nhanh danh sách cho Lightroom / Capture One / Windows Explorer:** 1 bấm copy chuỗi tên file bỏ đuôi, có đuôi, từng dòng hoặc cú pháp `OR`.
- **Quản lý tiến độ đơn thực tế:** Lọc nhanh theo trạng thái **`Chờ chọn` → `Cần retouch` → `Đã trả ảnh`**.
- **Thống kê show theo tháng:** Biểu đồ 12 tháng tự động nhận diện ngày chụp theo tên album (VD: `TN 08.12.2026`, `Pre IUH 31.10.2026`) hoặc chỉnh tay trong mục Tuỳ chỉnh; bấm vào cột tháng bất kỳ để lọc show của tháng đó.
- **Trang chủ Portfolio công khai tích hợp sẵn:** Chỉ cần bật **Đưa lên Portfolio** trên những album ưng ý — trang chủ sẽ tự tạo banner chạy ảnh mượt mà, danh sách bộ ảnh (tự ưu tiên hiển thị ảnh đã chỉnh) và nút đặt lịch Zalo / SĐT / Facebook / Instagram.
- **Bảo mật chủ Studio không cần nhớ mật khẩu:** Khách vãng lai gõ `/dashboard` sẽ tự bị đẩy về trang chủ Portfolio. Bạn chỉ cần mở đường link bí mật `/open/<OWNER_SECRET_KEY>` 1 lần trên máy tính hoặc điện thoại để tự mở khoá quản trị trong 1 năm.

---

## Hướng dẫn tự tạo website riêng miễn phí (5 phút — Không cần biết code)

Mỗi nhiếp ảnh gia tự deploy bằng tài khoản **Turso** và **Vercel** miễn phí của riêng mình — dữ liệu, tên miền và băng thông hoàn toàn độc lập 100%.

### Bước 1: Tạo Database miễn phí trên Turso (1 phút)
1. Truy cập **[https://app.turso.tech](https://app.turso.tech)** và đăng nhập bằng tài khoản GitHub (hoặc Google).
2. Bấm **Create Database**:
   - Đặt tên bất kỳ (VD: `my-studio`).
   - Chọn khu vực gần Việt Nam nhất: **Singapore (`aws-ap-southeast-1`)**.
3. Sau khi tạo xong, bấm **Connect** (hoặc **Create Token**):
   - Copy **Database URL** (dạng `libsql://...turso.io`) → lưu lại cho bước 2.
   - Bấm **Generate Token** (chọn quyền **Read & Write**, Expiration: **Never**) → copy chuỗi token (`eyJhbGci...`) lưu lại.

### Bước 2: Deploy lên Vercel bằng 1 cú bấm (2 phút)
1. Bấm nút **Deploy with Vercel** ở đầu trang này (đăng nhập Vercel bằng GitHub nếu chưa có tài khoản).
2. Đặt tên cho repository & dự án của bạn (tên dự án sẽ là tên miền miễn phí `https://<ten-du-an>.vercel.app`, ví dụ `album-namstudio`).
3. Tại mục **Environment Variables**, điền 5 ô sau rồi bấm **Deploy**:

| Tên biến | Cách điền |
| --- | --- |
| `TURSO_DATABASE_URL` | Dán Database URL (`libsql://...`) ở Bước 1 |
| `TURSO_AUTH_TOKEN` | Dán Auth Token (`eyJhbGci...`) ở Bước 1 |
| `OWNER_SECRET_KEY` | Tự nghĩ 1 chuỗi bí mật của riêng bạn (VD: `namstudio-9k2m8x4p`) — **không chia sẻ cho khách** |
| `SESSION_SECRET` | Gõ 1 chuỗi ký tự ngẫu nhiên bất kỳ dài ~24–32 ký tự |
| `STUDIO_NAME` | Tên Studio của bạn (VD: `Nam Studio` — đổi lại được trong Cài đặt) |

Chờ khoảng 1 phút là website của bạn chính thức chạy online!

### Bước 3: Mở khoá trang quản lý & tạo album đầu tiên
1. Truy cập link bí mật của bạn trên trình duyệt máy tính và điện thoại:
   ```text
   https://<ten-web-cua-ban>.vercel.app/open/<OWNER_SECRET_KEY>
   ```
   *(Thay `<OWNER_SECRET_KEY>` bằng chuỗi bí mật bạn đã đặt ở Bước 2).*
2. Trình duyệt sẽ tự mở khoá quyền chủ Studio trong 1 năm và chuyển thẳng vào `/dashboard`.
3. Vào mục **Cài đặt** để nhập khẩu hiệu, giới thiệu, SĐT, Zalo, Facebook, Instagram cho trang chủ Portfolio.
4. Bấm **+ Tạo album**, dán link thư mục Google Drive (nhớ bật chia sẻ *"Bất kỳ ai có đường liên kết — Người xem"*), rồi bấm **Gửi album** để copy link gửi khách chọn ảnh!

> **Mẹo trên điện thoại:** Sau khi mở link bí mật trên Safari (iPhone) hoặc Chrome (Android), chọn **Thêm vào màn hình chính (Add to Home Screen)** để dùng như một app quản lý riêng.

---

## Cấu hình nâng cao (Tuỳ chọn)

### 1. Đồng bộ album lớn trên 50 ảnh (Google Drive API Key miễn phí)
Mặc định không cần API Key, hệ thống vẫn đọc được các thư mục Google Drive công khai nhỏ (≤ 50 ảnh). Nếu bạn thường gửi album 200–1.000 ảnh, hãy lấy 1 **Google Drive API Key miễn phí** (2 phút):
1. Vào [Google Cloud Console — Google Drive API](https://console.cloud.google.com/apis/library/drive.googleapis.com) → tạo Project mới → bấm **Enable**.
2. Vào **APIs & Services → Credentials → Create Credentials → API Key**.
3. Copy mã `AIzaSy...` và dán vào mục **Cài đặt → Google Drive API Key** ngay trên website của bạn.

### 2. Theo dõi lưu lượng Vercel ngay trong trang Cài đặt
1. Vào [Vercel Account → Tokens](https://vercel.com/account/tokens) → bấm **Create Token** (Scope chọn Team của bạn hoặc Full Account).
2. Dán token vào mục **Cài đặt → Tài nguyên hệ thống (Vercel Usage)** để xem hạn mức băng thông & CPU ngay trên web.

---

## Chạy thử trên máy tính cá nhân (Dành cho Developer)

Khi chạy local trên máy tính, bạn **không cần tài khoản Turso** — hệ thống tự lưu database SQLite tại `./data/shotpics.db`.

```bash
git clone https://github.com/nguyenleducquyjpeg/shotpics.git
cd shotpics
npm install
cp .env.example .env.local
npm run dev
```

Mở terminal khi truy cập lần đầu hoặc xem biến `OWNER_SECRET_KEY` trong `.env.local`, sau đó truy cập:
```text
http://localhost:3000/open/<OWNER_SECRET_KEY>
```

---

## Câu hỏi thường gặp (FAQ)

- **Chạy có mất tiền không?**
  Hoàn toàn **miễn phí 0đ** với gói Hobby của Vercel (10 GB Fast Origin Transfer / tháng), Turso Free (9 GB SQLite), và Google Drive của bạn. Vì ảnh được tải trực tiếp từ Google CDN nên 1 album 900 ảnh chỉ tốn chưa tới vài MB băng thông Vercel.
- **Khách hàng có vào được trang quản lý hoặc Cài đặt không?**
  Không. Mọi đường dẫn `/dashboard`, `/dashboard/settings` và API quản trị đều yêu cầu cookie đã mở khoá bằng `OWNER_SECRET_KEY`, kiểm tra cùng nguồn gốc (CSRF `Origin === Host`), và trang khách `/g/[slug]` được gắn `noindex, nofollow` để không bị Google lập chỉ mục.
- **Quên link bí mật `/open/...` thì làm sao?**
  Đăng nhập vào trang quản trị **Vercel → Project của bạn → Settings → Environment Variables** để xem lại (hoặc đổi mới) giá trị `OWNER_SECRET_KEY`, sau đó Redeploy là xong.
- **Có thể gắn tên miền riêng (`album.tenstudio.com`) không?**
  Có! Vào **Vercel → Project → Settings → Domains**, thêm tên miền bạn đã mua và trỏ DNS theo hướng dẫn của Vercel (tự cấp HTTPS miễn phí).

---

## Công nghệ sử dụng

- **Framework:** Next.js 15 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4 + Lucide Icons
- **Database:** `@libsql/client` (Turso Cloud SQLite / Local SQLite)
- **Image Delivery:** Google Drive Public Listing / Google Drive API v3 + Google CDN direct loading

---

## Giấy phép

Phát hành theo giấy phép **MIT License** — xem chi tiết tại file [LICENSE](./LICENSE). Bạn hoàn toàn tự do sử dụng cho studio cá nhân, tuỳ biến giao diện hoặc đóng góp cải tiến.
