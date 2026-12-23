import { describe, expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api-client";
import { PRODUCT_SUGGESTION_LIMIT, fetchProductSuggestions } from "./product-suggestions";

vi.mock("@/lib/api-client", () => ({
  apiRequest: vi.fn(),
}));

const mockedRequest = vi.mocked(apiRequest);

const SAMPLE = {
  items: [
    {
      id: "p1",
      name: "Cải ngọt hữu cơ",
      slug: "cai-ngot-huu-co",
      shortDescription: null,
      thumbnailUrl: null,
      price: 25000,
      unit: "kg",
      origin: null,
      stockQuantity: 10,
      inStock: true,
      status: "ACTIVE" as const,
      isFeatured: false,
      category: null,
    },
  ],
  pagination: { page: 1, pageSize: PRODUCT_SUGGESTION_LIMIT, totalItems: 1, totalPages: 1 },
};

describe("fetchProductSuggestions", () => {
  it("trả mảng rỗng và không gọi API khi từ khóa trống", async () => {
    await expect(fetchProductSuggestions("   ")).resolves.toEqual([]);
    expect(mockedRequest).not.toHaveBeenCalled();
  });

  it("gọi API tìm kiếm công khai kèm keyword và giới hạn số gợi ý", async () => {
    mockedRequest.mockResolvedValueOnce(SAMPLE);

    const result = await fetchProductSuggestions("  cải ngọt  ");

    expect(mockedRequest).toHaveBeenCalledTimes(1);
    const url = mockedRequest.mock.calls[0]?.[0] as string;
    expect(url.startsWith("/api/public/products?")).toBe(true);
    const query = new URLSearchParams(url.split("?")[1]);
    expect(query.get("keyword")).toBe("cải ngọt");
    expect(query.get("pageSize")).toBe(String(PRODUCT_SUGGESTION_LIMIT));
    expect(result).toEqual(SAMPLE.items);
  });
});
