# Nông sản địa phương (Local Agriculture)

Website giới thiệu và bán nông sản địa phương: khách xem sản phẩm, đặt hàng và thanh toán QR/COD; ADMIN quản trị danh mục, sản phẩm, tồn kho, đơn hàng, thanh toán, khách hàng và cấu hình hệ thống.

## Công nghệ

- **Next.js 16** (App Router, Turbopack, Cache Components) + **TypeScript**
- **React 19**, **Tailwind CSS 4** + **SCSS**, **Framer Motion**, **Lucide React**
- **Prisma 7** + **MySQL 8** (driver adapter `@prisma/adapter-mariadb`)
- **Zod** validate, **jose** (JWT trong HttpOnly Cookie), **Argon2id** hash mật khẩu, **Nodemailer** (OTP)
- **Vitest** cho unit test
- Kiến trúc **MVC + Service Layer + Repository**

## Yêu cầu

- Node.js 20+
- MySQL 8.0 (tên database: `agriculture`)

## Cài đặt

```bash
# 1. Cài dependency
npm install

# 2. Tạo file môi trường từ mẫu và điền giá trị
copy .env.example .env        # Windows
# cp .env.example .env        # macOS/Linux

# 3. Tạo database (ví dụ bằng MySQL client)
#    CREATE DATABASE agriculture CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 4. Sinh Prisma Client + chạy migrate + tạo ADMIN + seed dữ liệu mẫu
npm run setup
```

`npm run setup` lần lượt: `prisma migrate deploy` → `bootstrap:admin` (tạo/đồng bộ ADMIN duy nhất từ `.env`) → `db:seed` (danh mục, sản phẩm, cấu hình website/thanh toán mặc định).

> Seed **không** tạo ADMIN. Nếu chạy seed khi chưa có ADMIN, phần `website_settings`/`payment_settings` sẽ được bỏ qua kèm cảnh báo — hãy chạy `npm run bootstrap:admin` trước rồi chạy lại `npm run db:seed`.

## Chạy dự án

```bash
npm run dev      # http://localhost:3000
npm run build    # build production
npm run start    # chạy bản build
npm run lint     # ESLint
npm run test     # Vitest (unit test)
```

## Script hữu ích

| Script | Mô tả |
| --- | --- |
| `npm run setup` | migrate deploy + bootstrap ADMIN + seed |
| `npm run db:migrate` | tạo migration mới (`prisma migrate dev`) |
| `npm run db:deploy` | áp dụng migration đã có |
| `npm run db:reset` | xóa & tạo lại schema (mất dữ liệu) |
| `npm run db:seed` | seed dữ liệu mẫu (idempotent) |
| `npm run bootstrap:admin` | tạo/đồng bộ ADMIN từ `.env` |
| `npm run prisma:generate` | sinh lại Prisma Client |

## Biến môi trường

Xem đầy đủ trong [.env.example](.env.example). Các nhóm chính:

- **Database**: `DATABASE_URL`
- **Application**: `APP_URL`, `NODE_ENV`
- **JWT**: `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`
- **Admin Bootstrap**: `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_BOOTSTRAP_SECRET`
- **Email (SMTP)**: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`

Không commit file `.env`.

## Lưu trữ ảnh

Ảnh sản phẩm, ảnh đại diện, logo và banner được lưu **vật lý** tại `public/uploads/<folder>/`; CSDL chỉ lưu URL (`/uploads/...`). Khi thay/xóa ảnh, tệp trên đĩa và URL trong CSDL được xử lý đồng thời (không cần dịch vụ lưu trữ ngoài).

## Cấu trúc thư mục

```
src/
├── app/            # App Router: (public), (user), /admin, /api
├── components/     # ui, common, products, cart, checkout, user, admin
├── controllers/    # nhận request/trả response, validate (Zod)
├── services/       # nghiệp vụ
├── repositories/   # truy vấn Prisma
├── models/         # DTO
├── validators/     # schema Zod
├── lib/            # prisma, auth, response, image-storage, qr-payment, ...
├── hooks/          # React hooks
├── constants/      # routes, statuses, navigation, roles
└── styles/
prisma/             # schema.prisma, migrations, seed.ts, bootstrap-admin.ts
```

## Phân quyền

- **ADMIN** (duy nhất, khởi tạo từ `.env` qua `admin_bootstrap`): quản trị toàn hệ thống.
- **USER**: xem sản phẩm (không cần đăng nhập), đặt hàng (cần đăng nhập), theo dõi đơn của mình.
- Mọi API quản trị kiểm tra JWT + quyền ADMIN phía server; thao tác quản trị quan trọng ghi `system_logs`.

## Trạng thái nghiệp vụ

- **Đơn hàng**: `PENDING_CONFIRMATION → CONFIRMED → PROCESSING → SHIPPING → DELIVERED`, kèm `CANCELLED`, `DELIVERY_FAILED`.
- **Thanh toán**: `PENDING`, `PAID`, `FAILED`, `REFUNDED`; phương thức **QR** (VietQR) và **COD** — ADMIN xác nhận thủ công.
- **Tồn kho**: tạo đơn trừ kho; hủy đơn chưa giao hoàn kho; mọi thay đổi ghi `inventory_histories`.
