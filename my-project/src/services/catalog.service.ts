import { io } from "next/cache";
import { ServiceError } from "@/lib/service-error";
import type {
  CategoryDto,
  HomeDataDto,
  ProductCategoryDto,
  ProductDetailDto,
  ProductSummaryDto,
  WebsiteSettingsDto,
} from "@/models/catalog.model";
import type { Paginated, Pagination } from "@/types";
import {
  countActiveProductsByCategory,
  findActiveCategoryBySlug,
  listActiveCategories,
  listFeaturedCategories,
} from "@/repositories/category.repository";
import {
  findActiveProductBySlug,
  listFeaturedProducts,
  listLatestProducts,
  searchActiveProducts,
  type ProductDetailRecord,
  type ProductListItem,
} from "@/repositories/product.repository";
import { listWebsiteSettings } from "@/repositories/website-setting.repository";
import { normalizePriceRange, type ProductListQueryInput } from "@/validators/catalog.schema";

/**
 * Service nghiệp vụ nhóm Public (T04 — UC07–UC10).
 * Chỉ trả ra ngoài dữ liệu đang hoạt động (danh mục isActive, sản phẩm status = ACTIVE)
 * và chuyển bản ghi Prisma thành DTO an toàn cho giao diện.
 */

const HOME_FEATURED_CATEGORY_LIMIT = 6;
const HOME_FEATURED_PRODUCT_LIMIT = 8;
const HOME_LATEST_PRODUCT_LIMIT = 8;

/** Giá trị mặc định khi `website_settings` thiếu cấu hình (không hardcode vào component). */
const DEFAULT_SITE_NAME = "Nông sản địa phương";

const SETTING_KEYS = {
  siteName: "site_name",
  siteLogo: "site_logo",
  siteDescription: "site_description",
  homeBanner: "home_banner",
  aboutContent: "about_content",
  contactPhone: "contact_phone",
  contactEmail: "contact_email",
  contactAddress: "contact_address",
  footerContent: "footer_content",
} as const;

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
};

function toCategoryDto(category: CategoryRow, productCount: number): CategoryDto {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    imageUrl: category.imageUrl,
    productCount,
  };
}

function toProductCategoryDto(category: { id: string; name: string; slug: string } | null): ProductCategoryDto | null {
  if (!category) return null;
  return { id: category.id, name: category.name, slug: category.slug };
}

function toProductSummaryDto(product: ProductListItem): ProductSummaryDto {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    shortDescription: product.shortDescription,
    thumbnailUrl: product.thumbnailUrl,
    price: Number(product.price),
    unit: product.unit,
    origin: product.origin,
    stockQuantity: product.stockQuantity,
    inStock: product.stockQuantity > 0,
    status: product.status,
    isFeatured: product.isFeatured,
    category: toProductCategoryDto(product.category),
  };
}

function toProductDetailDto(product: ProductDetailRecord): ProductDetailDto {
  return {
    ...toProductSummaryDto(product),
    description: product.description,
    specifications: product.specifications,
    category: toProductCategoryDto(product.category),
    images: product.images.map((image) => ({ imageUrl: image.imageUrl, alt: product.name })),
  };
}

function buildPagination(page: number, pageSize: number, totalItems: number): Pagination {
  return {
    page,
    pageSize,
    totalItems,
    totalPages: Math.ceil(totalItems / pageSize),
  };
}

/** T04.4 — Thông tin website công khai (header/footer/about/contact). */
export async function getWebsiteSettings(): Promise<WebsiteSettingsDto> {
  // Driver `mariadb` đọc giá trị không ổn định (Date.now) bên trong; `io()` buộc code sau
  // chạy ở thời điểm request thay vì lúc prerender (Cache Components).
  await io();
  const rows = await listWebsiteSettings();
  const map = new Map(rows.map((row) => [row.settingKey, row.settingValue]));

  const read = (key: string): string | null => {
    const value = map.get(key);
    return value === undefined || value === null || value.trim() === "" ? null : value;
  };

  return {
    siteName: read(SETTING_KEYS.siteName) ?? DEFAULT_SITE_NAME,
    siteLogo: read(SETTING_KEYS.siteLogo),
    siteDescription: read(SETTING_KEYS.siteDescription),
    homeBanner: read(SETTING_KEYS.homeBanner),
    aboutContent: read(SETTING_KEYS.aboutContent),
    contactPhone: read(SETTING_KEYS.contactPhone),
    contactEmail: read(SETTING_KEYS.contactEmail),
    contactAddress: read(SETTING_KEYS.contactAddress),
    footerContent: read(SETTING_KEYS.footerContent),
  };
}

/** T04.1 — Dữ liệu trang chủ: cấu hình + danh mục nổi bật + sản phẩm nổi bật/mới nhất. */
export async function getHomeData(): Promise<HomeDataDto> {
  await io();
  const [settings, featuredCategories, featuredProducts, latestProducts] = await Promise.all([
    getWebsiteSettings(),
    listFeaturedCategories(HOME_FEATURED_CATEGORY_LIMIT),
    listFeaturedProducts(HOME_FEATURED_PRODUCT_LIMIT),
    listLatestProducts(HOME_LATEST_PRODUCT_LIMIT),
  ]);

  return {
    settings,
    featuredCategories: featuredCategories.map((category) => toCategoryDto(category, category.productCount)),
    featuredProducts: featuredProducts.map(toProductSummaryDto),
    latestProducts: latestProducts.map(toProductSummaryDto),
  };
}

/** T04.2 — Danh sách danh mục đang hoạt động kèm số sản phẩm. */
export async function listPublicCategories(): Promise<CategoryDto[]> {
  await io();
  const [categories, counts] = await Promise.all([listActiveCategories(), countActiveProductsByCategory()]);
  return categories.map((category) => toCategoryDto(category, counts.get(category.id) ?? 0));
}

/** T04.2 — Tìm kiếm/lọc/sắp xếp sản phẩm công khai kèm phân trang. */
export async function listPublicProducts(
  query: ProductListQueryInput,
): Promise<Paginated<ProductSummaryDto>> {
  await io();
  const { minPrice, maxPrice } = normalizePriceRange(query);

  let categoryId: string | undefined;
  if (query.category) {
    const category = await findActiveCategoryBySlug(query.category);
    if (!category) {
      return { items: [], pagination: buildPagination(query.page, query.pageSize, 0) };
    }
    categoryId = category.id;
  }

  const { items, total } = await searchActiveProducts({
    keyword: query.keyword,
    categoryId,
    minPrice,
    maxPrice,
    inStock: query.inStock,
    sort: query.sort ?? "newest",
    page: query.page,
    pageSize: query.pageSize,
  });

  return { items: items.map(toProductSummaryDto), pagination: buildPagination(query.page, query.pageSize, total) };
}

/** T04.3 — Chi tiết danh mục + sản phẩm thuộc danh mục (404 khi không tồn tại/ngừng hoạt động). */
export async function getCategoryDetail(
  slug: string,
  page: number,
  pageSize: number,
): Promise<{ category: CategoryDto; products: Paginated<ProductSummaryDto> }> {
  await io();
  const category = await findActiveCategoryBySlug(slug);
  if (!category) {
    throw new ServiceError("Không tìm thấy danh mục yêu cầu.", 404);
  }

  const { items, total } = await searchActiveProducts({
    categoryId: category.id,
    sort: "newest",
    page,
    pageSize,
  });

  return {
    category: toCategoryDto(category, total),
    products: { items: items.map(toProductSummaryDto), pagination: buildPagination(page, pageSize, total) },
  };
}

/** T04.3 — Chi tiết sản phẩm đang kinh doanh (404 khi không tồn tại/ngừng kinh doanh). */
export async function getPublicProductDetail(slug: string): Promise<ProductDetailDto> {
  await io();
  const product = await findActiveProductBySlug(slug);
  if (!product) {
    throw new ServiceError("Không tìm thấy sản phẩm yêu cầu.", 404);
  }
  return toProductDetailDto(product);
}
