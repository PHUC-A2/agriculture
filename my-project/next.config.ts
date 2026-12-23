import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Giữ trình biên dịch Sass có sẵn của Next (dùng cho *.scss) và ẩn cảnh báo
    // trùng cấu hình loader khi ta bổ sung loader Tailwind cho SCSS bên dưới.
    turbopackUseBuiltinSass: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      // Xử lý Tailwind cho file SCSS (design tokens nằm trong src/styles/globals.scss)
      "*.scss": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
