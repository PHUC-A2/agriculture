-- CreateTable
CREATE TABLE `about_pages` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `title` VARCHAR(255) NOT NULL,
    `thumbnail` VARCHAR(500) NULL,
    `content` LONGTEXT NULL,
    `status` VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    `meta_title` VARCHAR(255) NULL,
    `meta_description` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
