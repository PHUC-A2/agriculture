"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, RotateCcw, SlidersHorizontal } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import type { CategoryDto } from "@/models/catalog.model";
import { Button, Checkbox, Drawer, Input, Select } from "@/components/ui";
import type { ProductSort } from "@/validators/catalog.schema";

const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "newest", label: "Mới nhất" },
  { value: "price_asc", label: "Giá: thấp đến cao" },
  { value: "price_desc", label: "Giá: cao đến thấp" },
];

export interface ProductFilterValues {
  keyword?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  sort: ProductSort;
}

export interface ProductFiltersProps {
  categories: CategoryDto[];
  values: ProductFilterValues;
}

function buildProductsUrl(values: ProductFilterValues): string {
  const params = new URLSearchParams();
  const keyword = values.keyword?.trim();
  if (keyword) params.set("keyword", keyword);
  if (values.category) params.set("category", values.category);
  if (values.minPrice !== undefined) params.set("minPrice", String(values.minPrice));
  if (values.maxPrice !== undefined) params.set("maxPrice", String(values.maxPrice));
  if (values.inStock) params.set("inStock", "true");
  if (values.sort !== "newest") params.set("sort", values.sort);

  const query = params.toString();
  return query ? `${ROUTES.public.products}?${query}` : ROUTES.public.products;
}

function parsePrice(value: string): number | undefined {
  const trimmed = value.trim();
  if (trimmed === "") return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : undefined;
}

/**
 * Bộ lọc/tìm kiếm/sắp xếp sản phẩm (T04.2).
 * Desktop hiển thị ở cột bên; mobile mở trong Drawer. Mọi thay đổi đẩy lên URL để Server Component truy vấn.
 */
export function ProductFilters({ categories, values }: ProductFiltersProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const [keyword, setKeyword] = useState(values.keyword ?? "");
  const [category, setCategory] = useState(values.category ?? "");
  const [minPrice, setMinPrice] = useState(values.minPrice !== undefined ? String(values.minPrice) : "");
  const [maxPrice, setMaxPrice] = useState(values.maxPrice !== undefined ? String(values.maxPrice) : "");
  const [inStock, setInStock] = useState(Boolean(values.inStock));
  const [sort, setSort] = useState<ProductSort>(values.sort);

  // Đồng bộ state cục bộ khi URL đổi (điều hướng, back/forward) bằng cách so sánh
  // trong lúc render thay vì dùng useEffect — theo hướng dẫn chính thức của React.
  const valuesKey = [
    values.keyword ?? "",
    values.category ?? "",
    values.minPrice ?? "",
    values.maxPrice ?? "",
    values.inStock ? "1" : "0",
    values.sort,
  ].join("|");
  const [syncedKey, setSyncedKey] = useState(valuesKey);

  if (syncedKey !== valuesKey) {
    setSyncedKey(valuesKey);
    setKeyword(values.keyword ?? "");
    setCategory(values.category ?? "");
    setMinPrice(values.minPrice !== undefined ? String(values.minPrice) : "");
    setMaxPrice(values.maxPrice !== undefined ? String(values.maxPrice) : "");
    setInStock(Boolean(values.inStock));
    setSort(values.sort);
  }

  const navigate = (next: ProductFilterValues) => router.push(buildProductsUrl(next));

  const currentValues = (): ProductFilterValues => ({
    keyword,
    category: category || undefined,
    minPrice: parsePrice(minPrice),
    maxPrice: parsePrice(maxPrice),
    inStock,
    sort,
  });

  const handleApply = () => {
    navigate(currentValues());
    setOpen(false);
  };

  const handleReset = () => {
    setKeyword("");
    setCategory("");
    setMinPrice("");
    setMaxPrice("");
    setInStock(false);
    setSort("newest");
    router.push(ROUTES.public.products);
    setOpen(false);
  };

  const handleImmediate = (patch: Partial<ProductFilterValues>) => {
    navigate({ ...currentValues(), ...patch });
  };

  const categoryOptions = [
    { value: "", label: "Tất cả danh mục" },
    ...categories.map((item) => ({ value: item.slug, label: item.name })),
  ];

  const controls = (
    <div className="flex flex-col gap-4">
      <Input
        label="Từ khóa"
        placeholder="Tên nông sản..."
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") handleApply();
        }}
      />

      <Select
        label="Danh mục"
        options={categoryOptions}
        value={category}
        onChange={(event) => {
          setCategory(event.target.value);
          handleImmediate({ category: event.target.value || undefined });
        }}
      />

      <Select
        label="Sắp xếp"
        options={SORT_OPTIONS}
        value={sort}
        onChange={(event) => {
          const next = event.target.value as ProductSort;
          setSort(next);
          handleImmediate({ sort: next });
        }}
      />

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Giá từ"
          type="number"
          min={0}
          inputMode="numeric"
          placeholder="0"
          value={minPrice}
          onChange={(event) => setMinPrice(event.target.value)}
        />
        <Input
          label="Đến"
          type="number"
          min={0}
          inputMode="numeric"
          placeholder="Không giới hạn"
          value={maxPrice}
          onChange={(event) => setMaxPrice(event.target.value)}
        />
      </div>

      <Checkbox
        label="Chỉ hiển thị sản phẩm còn hàng"
        checked={inStock}
        onChange={(event) => {
          const checked = event.target.checked;
          setInStock(checked);
          handleImmediate({ inStock: checked });
        }}
      />

      <div className="flex gap-2">
        <Button
          type="button"
          fullWidth
          onClick={handleApply}
          leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
        >
          Áp dụng
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={handleReset}
          leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
        >
          Xóa
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-[260px] shrink-0 lg:block">
        <div className="sticky top-[86px] rounded-lg border border-border bg-surface p-4 shadow-card">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-text-primary">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
            Bộ lọc
          </h2>
          {controls}
        </div>
      </aside>

      <div className="lg:hidden">
        <Button
          type="button"
          variant="outline"
          onClick={() => setOpen(true)}
          leftIcon={<SlidersHorizontal className="h-4 w-4" aria-hidden="true" />}
        >
          Bộ lọc
        </Button>
      </div>

      <Drawer open={open} onClose={() => setOpen(false)} side="left" title="Bộ lọc sản phẩm" width="sm">
        {controls}
      </Drawer>
    </>
  );
}
