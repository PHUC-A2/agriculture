import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Order Service (T05.4 + T06 — UC12–UC15) — mock Repository, không kết nối MySQL. */
const m = vi.hoisted(() => {
  class OrderStockError extends Error {
    constructor(public readonly productName: string) {
      super(`Sản phẩm "${productName}" không đủ tồn kho.`);
      this.name = "OrderStockError";
    }
  }
  class OrderStateError extends Error {
    constructor(message: string) {
      super(message);
      this.name = "OrderStateError";
    }
  }

  return {
    OrderStockError,
    OrderStateError,
    orderRepo: {
      OrderStockError,
      OrderStateError,
      countOrdersByCodePrefix: vi.fn(),
      createOrderWithItems: vi.fn(),
      findOrderDetailById: vi.fn(),
      listOrdersByUser: vi.fn(),
      cancelOrderTransaction: vi.fn(),
    },
    cartRepo: { findCartByUserId: vi.fn(), listCartItems: vi.fn() },
    paymentSettingRepo: { findCurrentPaymentSetting: vi.fn() },
    userRepo: { findUserById: vi.fn() },
  };
});

vi.mock("@/repositories/order.repository", () => m.orderRepo);
vi.mock("@/repositories/cart.repository", () => m.cartRepo);
vi.mock("@/repositories/payment-setting.repository", () => m.paymentSettingRepo);
vi.mock("@/repositories/user.repository", () => m.userRepo);

import {
  cancelOrder,
  createOrder,
  getOrderDetail,
  getOrderPayment,
  listOrders,
} from "@/services/order.service";

const USER_ID = "user-1";
const CART_ID = "cart-1";

const INPUT = {
  recipientName: "Nguyễn Văn A",
  recipientPhone: "0901234567",
  shippingAddress: "12 Trần Phú, Đà Lạt",
  note: undefined,
  paymentMethod: "QR" as const,
};

function cartItemRecord(overrides: Record<string, unknown> = {}) {
  const { product: productOverride, ...rest } = overrides;
  return {
    id: "ci-1",
    cartId: CART_ID,
    productId: "p-1",
    quantity: 2,
    createdAt: new Date(),
    updatedAt: new Date(),
    product: {
      id: "p-1",
      name: "Cà chua",
      slug: "ca-chua",
      thumbnailUrl: null,
      unit: "kg",
      price: BigInt(25000),
      stockQuantity: 10,
      status: "ACTIVE",
      ...((productOverride as Record<string, unknown>) ?? {}),
    },
    ...rest,
  };
}

function orderDetail(overrides: Record<string, unknown> = {}) {
  const { payment: paymentOverride, ...rest } = overrides;
  return {
    id: "order-1",
    orderCode: "NS202612230001",
    userId: USER_ID,
    recipientName: "Nguyễn Văn A",
    recipientPhone: "0901234567",
    shippingAddress: "12 Trần Phú, Đà Lạt",
    note: null,
    subtotal: BigInt(50000),
    shippingFee: BigInt(0),
    totalAmount: BigInt(50000),
    paymentMethod: "QR",
    status: "PENDING_CONFIRMATION",
    confirmedAt: null,
    deliveredAt: null,
    cancelledAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    items: [
      {
        id: "oi-1",
        orderId: "order-1",
        productId: "p-1",
        productName: "Cà chua",
        productImage: null,
        unit: "kg",
        unitPrice: BigInt(25000),
        quantity: 2,
        subtotal: BigInt(50000),
      },
    ],
    payment:
      paymentOverride === undefined
        ? {
            id: "pay-1",
            orderId: "order-1",
            paymentMethod: "QR",
            amount: BigInt(50000),
            status: "PENDING",
            bankReference: null,
            transferContent: "THANHTOAN NS202612230001",
            qrCodeUrl: "https://img.vietqr.io/image/VCB-123-compact2.png",
            paidAt: null,
            confirmedBy: null,
            note: JSON.stringify({
              bankCode: "VCB",
              bankName: "Vietcombank",
              accountNumber: "123",
              accountName: "NGUYEN A",
            }),
            createdAt: new Date(),
            updatedAt: new Date(),
          }
        : paymentOverride,
    statusHistory: [
      {
        id: "sh-1",
        orderId: "order-1",
        oldStatus: null,
        newStatus: "PENDING_CONFIRMATION",
        changedBy: USER_ID,
        note: "Khách hàng tạo đơn hàng.",
        createdAt: new Date(),
      },
    ],
    ...rest,
  };
}

function activeUser(overrides: Record<string, unknown> = {}) {
  return { id: USER_ID, status: "ACTIVE", emailVerifiedAt: new Date(), ...overrides };
}

beforeEach(() => {
  // resetAllMocks (thay vì clearAllMocks) để xóa cả implementation đã set ở test trước,
  // tránh rò rỉ mockRejectedValue sang test kế tiếp.
  vi.resetAllMocks();
  m.userRepo.findUserById.mockResolvedValue(activeUser());
  m.cartRepo.findCartByUserId.mockResolvedValue({ id: CART_ID, userId: USER_ID });
  m.cartRepo.listCartItems.mockResolvedValue([cartItemRecord()]);
  m.orderRepo.countOrdersByCodePrefix.mockResolvedValue(0);
  m.orderRepo.createOrderWithItems.mockResolvedValue("order-1");
  m.orderRepo.findOrderDetailById.mockResolvedValue(orderDetail());
  m.paymentSettingRepo.findCurrentPaymentSetting.mockResolvedValue({
    bankCode: "VCB",
    bankName: "Vietcombank",
    accountNumber: "123",
    accountName: "NGUYEN A",
    transferPrefix: "THANHTOAN",
    qrEnabled: true,
  });
});

describe("createOrder", () => {
  it("chặn tài khoản bị khóa (403)", async () => {
    m.userRepo.findUserById.mockResolvedValue(activeUser({ status: "LOCKED" }));

    await expect(createOrder(USER_ID, INPUT)).rejects.toMatchObject({ status: 403 });
  });

  it("chặn tài khoản chưa xác minh email (403)", async () => {
    m.userRepo.findUserById.mockResolvedValue(activeUser({ emailVerifiedAt: null }));

    await expect(createOrder(USER_ID, INPUT)).rejects.toMatchObject({ status: 403 });
  });

  it("báo lỗi khi giỏ hàng rỗng (400)", async () => {
    m.cartRepo.listCartItems.mockResolvedValue([]);

    await expect(createOrder(USER_ID, INPUT)).rejects.toMatchObject({ status: 400 });
  });

  it("chặn sản phẩm đã ngừng kinh doanh trong giỏ (409)", async () => {
    m.cartRepo.listCartItems.mockResolvedValue([
      cartItemRecord({ product: { status: "INACTIVE" } }),
    ]);

    await expect(createOrder(USER_ID, INPUT)).rejects.toMatchObject({ status: 409 });
  });

  it("tạo đơn QR: tính tiền từ DB, sinh mã đơn và QR đúng nội dung", async () => {
    await createOrder(USER_ID, INPUT);

    const arg = m.orderRepo.createOrderWithItems.mock.calls[0][0];
    expect(arg.orderCode).toMatch(/^NS\d{8}0001$/);
    expect(arg.subtotal).toBe(BigInt(50000));
    expect(arg.shippingFee).toBe(BigInt(0));
    expect(arg.totalAmount).toBe(BigInt(50000));
    expect(arg.transferContent).toBe(`THANHTOAN ${arg.orderCode}`);
    expect(arg.qrCodeUrl).toContain("img.vietqr.io");
    expect(arg.paymentNote).toContain("Vietcombank");
    expect(arg.cartId).toBe(CART_ID);
  });

  it("tạo đơn COD: không sinh QR, ghi snapshot ngân hàng là null", async () => {
    await createOrder(USER_ID, { ...INPUT, paymentMethod: "COD" });

    const arg = m.orderRepo.createOrderWithItems.mock.calls[0][0];
    expect(arg.qrCodeUrl).toBeNull();
    expect(arg.paymentNote).toBeNull();
  });

  it("chặn đơn QR khi chưa cấu hình tài khoản nhận tiền (409)", async () => {
    m.paymentSettingRepo.findCurrentPaymentSetting.mockResolvedValue(null);

    await expect(createOrder(USER_ID, INPUT)).rejects.toMatchObject({ status: 409 });
  });

  it("chuyển lỗi tồn kho thành 409 với thông báo tiếng Việt", async () => {
    m.orderRepo.createOrderWithItems.mockRejectedValue(new m.OrderStockError("Cà chua"));

    await expect(createOrder(USER_ID, INPUT)).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining("Cà chua"),
    });
  });
});

describe("listOrders", () => {
  it("trả danh sách kèm phân trang", async () => {
    m.orderRepo.listOrdersByUser.mockResolvedValue({
      items: [
        {
          id: "order-1",
          orderCode: "NS202612230001",
          userId: USER_ID,
          status: "PENDING_CONFIRMATION",
          paymentMethod: "QR",
          totalAmount: BigInt(50000),
          createdAt: new Date(),
          items: [{ productName: "Cà chua", productImage: null, quantity: 2 }],
        },
      ],
      total: 1,
    });

    const result = await listOrders(USER_ID, { page: 1, pageSize: 10 });

    expect(result.items[0]).toMatchObject({ orderCode: "NS202612230001", totalAmount: 50000, totalQuantity: 2 });
    expect(result.pagination).toEqual({ page: 1, pageSize: 10, totalItems: 1, totalPages: 1 });
    expect(m.orderRepo.listOrdersByUser).toHaveBeenCalledWith(
      expect.objectContaining({ userId: USER_ID, page: 1, pageSize: 10 }),
    );
  });
});

describe("getOrderDetail", () => {
  it("chặn truy cập đơn của người khác (404)", async () => {
    m.orderRepo.findOrderDetailById.mockResolvedValue(orderDetail({ userId: "other-user" }));

    await expect(getOrderDetail(USER_ID, "order-1")).rejects.toMatchObject({ status: 404 });
  });

  it("trả chi tiết kèm canCancel và lịch sử trạng thái", async () => {
    const detail = await getOrderDetail(USER_ID, "order-1");

    expect(detail.canCancel).toBe(true);
    expect(detail.statusHistory).toHaveLength(1);
    expect(detail.payment?.bankName).toBe("Vietcombank");
  });
});

describe("getOrderPayment", () => {
  it("chặn xem thanh toán đơn của người khác (404)", async () => {
    m.orderRepo.findOrderDetailById.mockResolvedValue(orderDetail({ userId: "other-user" }));

    await expect(getOrderPayment(USER_ID, "order-1")).rejects.toMatchObject({ status: 404 });
  });

  it("trả thông tin thanh toán kèm snapshot ngân hàng", async () => {
    const payment = await getOrderPayment(USER_ID, "order-1");

    expect(payment.orderCode).toBe("NS202612230001");
    expect(payment.amount).toBe(50000);
    expect(payment.bankCode).toBe("VCB");
    expect(payment.transferContent).toBe("THANHTOAN NS202612230001");
  });
});

describe("cancelOrder", () => {
  it("chặn hủy đơn của người khác (404)", async () => {
    m.orderRepo.findOrderDetailById.mockResolvedValue(orderDetail({ userId: "other-user" }));

    await expect(cancelOrder(USER_ID, "order-1")).rejects.toMatchObject({ status: 404 });
    expect(m.orderRepo.cancelOrderTransaction).not.toHaveBeenCalled();
  });

  it("chuyển lỗi sai trạng thái thành 409", async () => {
    m.orderRepo.cancelOrderTransaction.mockRejectedValue(
      new m.OrderStateError("Chỉ có thể hủy đơn hàng đang chờ xác nhận."),
    );

    await expect(cancelOrder(USER_ID, "order-1")).rejects.toMatchObject({ status: 409 });
  });

  it("hủy đơn thành công và trả chi tiết đã cập nhật", async () => {
    m.orderRepo.findOrderDetailById.mockResolvedValueOnce(orderDetail()).mockResolvedValueOnce(
      orderDetail({ status: "CANCELLED", cancelledAt: new Date() }),
    );

    const detail = await cancelOrder(USER_ID, "order-1");

    expect(m.orderRepo.cancelOrderTransaction).toHaveBeenCalledWith("order-1", USER_ID, expect.any(Date));
    expect(detail.status).toBe("CANCELLED");
    expect(detail.canCancel).toBe(false);
  });
});
