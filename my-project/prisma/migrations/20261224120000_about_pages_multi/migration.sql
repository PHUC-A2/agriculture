-- Cho phép nhiều bài viết trang Giới thiệu: thêm cột `slug` (định danh URL, duy nhất).
-- Bảng `about_pages` chuyển từ "chỉ một bản ghi" sang nhiều bản ghi.
--
-- Cách làm an toàn khi bảng đã có dữ liệu:
--   1) thêm cột dạng NULL,
--   2) backfill dữ liệu cũ bằng slug sinh từ id (đảm bảo duy nhất),
--   3) chuyển sang NOT NULL,
--   4) tạo unique index.

ALTER TABLE `about_pages` ADD COLUMN `slug` VARCHAR(220) NULL;

UPDATE `about_pages` SET `slug` = CONCAT('gioi-thieu-', `id`) WHERE `slug` IS NULL OR `slug` = '';

ALTER TABLE `about_pages` MODIFY COLUMN `slug` VARCHAR(220) NOT NULL;

CREATE UNIQUE INDEX `about_pages_slug_key` ON `about_pages`(`slug`);
