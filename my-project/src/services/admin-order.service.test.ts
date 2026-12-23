import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Admin Order Service (T09.1 — UC21) — mock Repository, không kết nối MySQL. */
const m = vi.hoisted(() => {
  class OrderStateError extends Error {
    constructor(message: string) {
      super(message);
      this.name = "OrderStateError";
    }
  }

  return {
    OrderStateError,
    orderRepo: {
      OrderStateError,
      listOrdersAdmin: vi.fn(),
      findOrderAdminDetailById: vi.fn(),
      transitionOrderStatusTransaction: vi.fn(),
      cancelOrderByAdminTransaction: vi.fn(),
    },
    systemLogRepo: { createSystemLog: vi.fn() },
    orderService: { decodeBankSnapshot: vi.fn() },
  };
});

vi.mock("@/repositories/order.repository", () => m.orderRepo);
vi.mock("@/repositories/system-log.repository", () => m.systemLogRepo);
vi.mock("@/services/order.service", () => m.orderService);

import {
  cancelOrderByAdmin,
  getAdminOrderDetail,
  listAdminOrders,
  updateOrderStatus,
} from "@/services/admin-order.service";

const ADMIN_ID = "admin-1";

function paymentRecord(overrides: Record<string, unknown> = {}) {
  return {
    id: "pay-1",
    orderId: "order-1",
    paymentMethod: "QR",
    amount: BigInt(50000),
    status: "PENDING",
    bankReference: null,
    transferContent: "THANHTOAN NS202612230001",
    qrCodeUrl: "https://img.vietqr.io/image/VCB-123.png",
    paidAt: null,
    confirmedBy: null,
    note: null,
    createdAt: new Date("2026-12-23T00:00:00Z"),
    updatedAt: new Date("2026-12-23T00:00:00Z"),
    histories: [
      {
        id: "ph-1",
        paymentId: "pay-1",
        oldStatus: null,
        newStatus: "PENDING",
        action: "CREATE_PAYMENT",
        amount: BigInt(50000),
        bankReference: null,
        note: null,
        changedBy: null,
        createdAt: new Date("2026-12-23T00:00:00Z"),
        editor: { fullName: "Hệ thống" },
      },
    ],
    confirmer: null,
    ...overrides,
  };
}

function orderDetail(overrides: Record<string, unknown> = {}) {
  const { payment, statusHistory, items, user, ...rest } = overrides;
  return {
    id: "order-1",
    orderCode: "NS202612230001",
    userId: "user-1",
    status: "PENDING_CONFIRMATION",
    paymentMethod: "QR",
    recipientName: "Nguyễn Văn A",
    recipientPhone: "0901234567",
    shippingAddress: "12 Trần Phú, Đà Lạt",
    note: null,
    subtotal: BigInt(50000),
    shippingFee: BigInt(0),
    totalAmount: BigInt(50000),
    confirmedAt: null,
    deliveredAt: null,
    cancelledAt: null,
    createdAt: new Date("2026-12-23T00:00:00Z"),
    updatedAt: new Date("2026-12-23T00:00:00Z"),
    user: user ?? {
      id: "user-1",
      fullName: "Nguyễn Văn A",
      email: "a@example.com",
      phone: "0901234567",
    },
    items: items ?? [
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
    payment: payment === undefined ? paymentRecord() : payment,
    statusHistory: statusHistory ?? [
      {
        id: "sh-1",
        orderId: "order-1",
        oldStatus: null,
        newStatus: "PENDING_CONFIRMATION",
        changedBy: "user-1",
        note: "Khách hàng tạo đơn hàng.",
        createdAt: new Date("2026-12-23T00:00:00Z"),
        editor: { fullName: "Nguyễn Văn A" },
      },
    ],
    ...rest,
  };
}

function orderListItem(overrides: Record<string, unknown> = {}) {
  return {
    id: "order-1",
    orderCode: "NS202612230001",
    status: "PENDING_CONFIRMATION",
    paymentMethod: "QR",
    totalAmount: BigInt(50000),
    createdAt: new Date("2026-12-23T00:00:00Z"),
    items: [{ productName: "Cà chua", productImage: null, quantity: 2 }],
    user: { id: "user-1", fullName: "Nguyễn Văn A", email: "a@example.com", phone: "0901234567" },
    payment: { status: "PENDING" },
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  m.orderRepo.listOrdersAdmin.mockResolvedValue({ items: [orderListItem()], total: 1 });
  m.orderRepo.findOrderAdminDetailById.mockResolvedValue(orderDetail());
  m.orderRepo.transitionOrderStatusTransaction.mockResolvedValue(undefined);
  m.orderRepo.cancelOrderByAdminTransaction.mockResolvedValue(undefined);
  m.orderService.decodeBankSnapshot.mockReturnValue(null);
});

describe("listAdminOrders", () => {
  it("trả danh sách kèm phân trang và tổng số lượng", async () => {
    const result = await listAdminOrders({ page: 1, pageSize: 10 });

    expect(result.items[0]).toMatchObject({
      orderCode: "NS202612230001",
      totalAmount: 50000,
      itemCount: 1,
      totalQuantity: 2,
      paymentStatus: "PENDING",
      firstItemName: "Cà chua",
    });
    expect(result.pagination).toEqual({ page: 1, pageSize: 10, totalItems: 1, totalPages: 1 });
    expect(m.orderRepo.listOrdersAdmin).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, pageSize: 10 }),
    );
  });
});

describe("getAdminOrderDetail", () => {
  it("báo 404 khi đơn hàng không tồn tại", async () => {
    m.orderRepo.findOrderAdminDetailById.mockResolvedValue(null);

    await expect(getAdminOrderDetail("order-x")).rejects.toMatchObject({ status: 404 });
  });

  it("trả chi tiết kèm trạng thái được phép chuyển tới và cờ hủy đơn", async () => {
    const detail = await getAdminOrderDetail("order-1");

    expect(detail.allowedTransitions).toEqual(["CONFIRMED"]);
    expect(detail.canCancel).toBe(true);
    expect(detail.totalAmount).toBe(50000);
    expect(detail.statusHistory).toHaveLength(1);
  });
});

describe("updateOrderStatus", () => {
  it("chặn chuyển trạng thái sai quy trình (409) và không gọi giao dịch", async () => {
    await expect(
      updateOrderStatus(ADMIN_ID, "order-1", { status: "SHIPPING" }),
    ).rejects.toMatchObject({ status: 409 });
    expect(m.orderRepo.transitionOrderStatusTransaction).not.toHaveBeenCalled();
  });

  it("chuyển hợp lệ PENDING_CONFIRMATION → CONFIRMED và ghi nhật ký", async () => {
    m.orderRepo.findOrderAdminDetailById
      .mockResolvedValueOnce(orderDetail({ status: "PENDING_CONFIRMATION" }))
      .mockResolvedValueOnce(orderDetail({ status: "CONFIRMED", confirmedAt: new Date() }));

    const detail = await updateOrderStatus(ADMIN_ID, "order-1", { status: "CONFIRMED" });

    expect(m.orderRepo.transitionOrderStatusTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        orderId: "order-1",
        fromStatus: "PENDING_CONFIRMATION",
        toStatus: "CONFIRMED",
        adminId: ADMIN_ID,
        note: null,
      }),
    );
    expect(detail.status).toBe("CONFIRMED");
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "UPDATE_ORDER_STATUS" }),
    );
  });

  it("chuyển lỗi sai trạng thái từ Repository thành 409", async () => {
    m.orderRepo.transitionOrderStatusTransaction.mockRejectedValue(
      new m.OrderStateError("Đơn hàng đã thay đổi trạng thái."),
    );

    await expect(
      updateOrderStatus(ADMIN_ID, "order-1", { status: "CONFIRMED" }),
    ).rejects.toMatchObject({ status: 409 });
  });
});

describe("cancelOrderByAdmin", () => {
  it("chặn hủy đơn đã giao (409) và không hoàn kho", async () => {
    m.orderRepo.findOrderAdminDetailById.mockResolvedValue(orderDetail({ status: "SHIPPING" }));

    await expect(cancelOrderByAdmin(ADMIN_ID, "order-1", {})).rejects.toMatchObject({ status: 409 });
    expect(m.orderRepo.cancelOrderByAdminTransaction).not.toHaveBeenCalled();
  });

  it("hủy đơn khi chưa giao, hoàn kho và ghi nhật ký", async () => {
    m.orderRepo.findOrderAdminDetailById
      .mockResolvedValueOnce(orderDetail({ status: "CONFIRMED" }))
      .mockResolvedValueOnce(orderDetail({ status: "CANCELLED", cancelledAt: new Date() }));

    const detail = await cancelOrderByAdmin(ADMIN_ID, "order-1", {});

    expect(m.orderRepo.cancelOrderByAdminTransaction).toHaveBeenCalledWith(
      "order-1",
      "CONFIRMED",
      ADMIN_ID,
      expect.any(Date),
      "Quản trị viên hủy đơn hàng.",
    );
    expect(detail.status).toBe("CANCELLED");
    expect(detail.canCancel).toBe(false);
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "CANCEL_ORDER" }),
    );
  });
});
