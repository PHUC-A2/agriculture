import { describe, expect, it } from "vitest";
import { buildTransferContent, buildVietQrUrl, TRANSFER_CONTENT_PREFIX } from "@/lib/qr-payment";

describe("buildTransferContent", () => {
  it("ghép tiền tố THANHTOAN với mã đơn", () => {
    expect(buildTransferContent("NS202612230001")).toBe("THANHTOAN NS202612230001");
  });

  it("tiền tố đúng hằng số quy ước", () => {
    expect(TRANSFER_CONTENT_PREFIX).toBe("THANHTOAN");
  });

  it("không sinh khoảng trắng thừa khi mã đơn rỗng", () => {
    expect(buildTransferContent("")).toBe("THANHTOAN");
  });
});

describe("buildVietQrUrl", () => {
  it("tạo URL VietQR đúng cấu trúc với đầy đủ tham số", () => {
    const url = new URL(
      buildVietQrUrl({
        bankCode: "970436",
        accountNumber: "123456789",
        accountName: "Nguyen Van A",
        amount: 100_000,
        transferContent: "THANHTOAN NS001",
      }),
    );
    expect(`${url.origin}${url.pathname}`).toBe(
      "https://img.vietqr.io/image/970436-123456789-compact2.png",
    );
    expect(url.searchParams.get("amount")).toBe("100000");
    expect(url.searchParams.get("addInfo")).toBe("THANHTOAN NS001");
    expect(url.searchParams.get("accountName")).toBe("Nguyen Van A");
  });

  it("bỏ qua amount khi không truyền", () => {
    const url = new URL(
      buildVietQrUrl({
        bankCode: "970436",
        accountNumber: "123456789",
        transferContent: "THANHTOAN NS002",
      }),
    );
    expect(url.searchParams.has("amount")).toBe(false);
    expect(url.searchParams.get("addInfo")).toBe("THANHTOAN NS002");
  });

  it("hỗ trợ template tùy chỉnh", () => {
    const url = new URL(
      buildVietQrUrl({
        bankCode: "970436",
        accountNumber: "123456789",
        transferContent: "THANHTOAN NS003",
        template: "qr_only",
      }),
    );
    expect(url.pathname).toBe("/image/970436-123456789-qr_only.png");
  });
});
