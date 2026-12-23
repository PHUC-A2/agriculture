import type { ProductStatusCode } from "@/constants/statuses";

/**
 * DTO nghiệp vụ cho nhóm Public (T04 — UC07–UC10).
 * `price` được chuyển từ BigInt sang number vì giá VND luôn nằm trong giới hạn an toàn của Number.
 */

export type CategoryDto = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  productCount: number;
};

export type ProductCategoryDto = {
  id: string;
  name: string;
  slug: string;
};

export type ProductSummaryDto = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  thumbnailUrl: string | null;
  price: number;
  unit: string;
  origin: string | null;
  stockQuantity: number;
  inStock: boolean;
  status: ProductStatusCode;
  isFeatured: boolean;
  category: ProductCategoryDto | null;
};

export type ProductImageDto = {
  imageUrl: string;
  alt: string;
};

export type ProductDetailDto = ProductSummaryDto & {
  description: string | null;
  specifications: string | null;
  category: ProductCategoryDto | null;
  images: ProductImageDto[];
};

export type WebsiteSettingsDto = {
  siteName: string;
  siteLogo: string | null;
  siteDescription: string | null;
  homeBanner: string | null;
  aboutContent: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  contactAddress: string | null;
  footerContent: string | null;
};

export type HomeDataDto = {
  settings: WebsiteSettingsDto;
  featuredCategories: CategoryDto[];
  featuredProducts: ProductSummaryDto[];
  latestProducts: ProductSummaryDto[];
};
