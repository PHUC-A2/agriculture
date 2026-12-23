import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Admin Payment Service (T09.2 — UC22) — mock Repository, không kết nối MySQL. */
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
      listPaymentsAdmin: vi.fn(),
      findOrderAdminDetailById: vi.fn(),
      recordPaymentTransaction: vi.fn(),
    },
    systemLogRepo: { createSystemLog: vi.fn() },
    orderService: { toOrderDetailDto: vi.fn() },
  };
});

vi.mock("@/repositories/order.repository", () => m.orderRepo);
vi.mock("@/repositories/system-log.repository", () => m.systemLogRepo);
vi.mock("@/services/admin-order.service", () => m.orderService);

import { confirmQrPayment, listAdminPayments, updatePayment } from "@/services/admin-payment.service";

const ADMIN_ID = "admin-1";

function paymentRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "pay-1",
    paymentMethod: "QR",
    amount: BigInt(50000),
    status: "PENDING",
    transferContent: "THANHTOAN NS202612230001",
    bankReference: null,
    paidAt: null,
    createdAt: new Date("2026-12-23T00:00:00Z"),
    order: {
      id: "order-1",
      orderCode: "NS202612230001",
      status: "PENDING_CONFIRMATION",
      user: { fullName: "Nguyễn Văn A" },
    },
    ...overrides,
  };
}

function orderDetail(overrides: Record<string, unknown> = {}) {
  const { payment, ...rest } = overrides;
  return {
    id: "order-1",
    orderCode: "NS202612230001",
    status: "PENDING_CONFIRMATION",
    payment:
      payment === undefined
        ? {
            id: "pay-1",
            paymentMethod: "QR",
            amount: BigInt(50000),
            status: "PENDING",
          }
        : payment,
    ...rest,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  m.orderRepo.listPaymentsAdmin.mockResolvedValue({ items: [paymentRow()], total: 1 });
  m.orderRepo.findOrderAdminDetailById.mockResolvedValue(orderDetail());
  m.orderRepo.recordPaymentTransaction.mockResolvedValue({
    orderCode: "NS202612230001",
    paymentId: "pay-1",
    oldStatus: "PENDING",
    newStatus: "PAID",
    orderConfirmed: true,
  });
  m.orderService.toOrderDetailDto.mockImplementation((order: { id: string; status: string }) => ({
    id: order.id,
    status: order.status,
  }));
});

describe("listAdminPayments", () => {
  it("trả danh sách kèm phân trang và tên khách hàng", async () => {
    const result = await listAdminPayments({ page: 1, pageSize: 10 });

    expect(result.items[0]).toMatchObject({
      orderCode: "NS202612230001",
      customerName: "Nguyễn Văn A",
      amount: 50000,
      status: "PENDING",
    });
    expect(result.pagination).toEqual({ page: 1, pageSize: 10, totalItems: 1, totalPages: 1 });
  });
});

describe("confirmQrPayment", () => {
  it("báo 404 khi đơn hàng không tồn tại", async () => {
    m.orderRepo.findOrderAdminDetailById.mockResolvedValue(null);

    await expect(
      confirmQrPayment(ADMIN_ID, "order-x", { received: true }),
    ).rejects.toMatchObject({ status: 404 });
    expect(m.orderRepo.recordPaymentTransaction).not.toHaveBeenCalled();
  });

  it("báo 404 khi đơn hàng chưa có thông tin thanh toán", async () => {
    m.orderRepo.findOrderAdminDetailById.mockResolvedValue(orderDetail({ payment: null }));

    await expect(
      confirmQrPayment(ADMIN_ID, "order-1", { received: true }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("chặn xác nhận QR cho đơn không dùng phương thức QR (409)", async () => {
    m.orderRepo.findOrderAdminDetailById.mockResolvedValue(
      orderDetail({ payment: { id: "pay-1", paymentMethod: "COD", amount: BigInt(50000), status: "PENDING" } }),
    );

    await expect(
      confirmQrPayment(ADMIN_ID, "order-1", { received: true }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("chặn xác nhận khi đơn đã PAID (409)", async () => {
    m.orderRepo.findOrderAdminDetailById.mockResolvedValue(
      orderDetail({ payment: { id: "pay-1", paymentMethod: "QR", amount: BigInt(50000), status: "PAID" } }),
    );

    await expect(
      confirmQrPayment(ADMIN_ID, "order-1", { received: true }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("chặn khi số tiền xác nhận không khớp đơn (409)", async () => {
    await expect(
      confirmQrPayment(ADMIN_ID, "order-1", { received: true, amount: 40000 }),
    ).rejects.toMatchObject({ status: 409 });
    expect(m.orderRepo.recordPaymentTransaction).not.toHaveBeenCalled();
  });

  it("xác nhận đã nhận tiền: ghi PAID, tự xác nhận đơn và ghi nhật ký", async () => {
    await confirmQrPayment(ADMIN_ID, "order-1", { received: true, amount: 50000, bankReference: "FT123" });

    expect(m.orderRepo.recordPaymentTransaction).toHaveBeenCalledWith(
      expect.objectContaining({
        orderId: "order-1",
        adminId: ADMIN_ID,
        newStatus: "PAID",
        action: "CONFIRM_PAID",
        bankReference: "FT123",
        confirmOrder: true,
      }),
    );
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "CONFIRM_PAYMENT" }),
    );
  });

  it("xác nhận chưa nhận tiền: giữ PENDING và ghi nhật ký từ chối", async () => {
    await confirmQrPayment(ADMIN_ID, "order-1", { received: false });

    expect(m.orderRepo.recordPaymentTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ newStatus: "PENDING", action: "CONFIRM_NOT_RECEIVED", confirmOrder: false }),
    );
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "REJECT_PAYMENT" }),
    );
  });

  it("chuyển lỗi sai trạng thái từ Repository thành 409", async () => {
    m.orderRepo.recordPaymentTransaction.mockRejectedValue(
      new m.OrderStateError("Đơn hàng chưa có thông tin thanh toán."),
    );

    await expect(
      confirmQrPayment(ADMIN_ID, "order-1", { received: true }),
    ).rejects.toMatchObject({ status: 409 });
  });
});

describe("updatePayment", () => {
  it("chặn xác nhận lại khi đã PAID (409)", async () => {
    m.orderRepo.findOrderAdminDetailById.mockResolvedValue(
      orderDetail({ payment: { id: "pay-1", paymentMethod: "COD", amount: BigInt(50000), status: "PAID" } }),
    );

    await expect(
      updatePayment(ADMIN_ID, "order-1", { status: "PAID" }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("xác nhận thu tiền COD: chuyển PAID, tự xác nhận đơn và ghi nhật ký", async () => {
    m.orderRepo.findOrderAdminDetailById.mockResolvedValue(
      orderDetail({ payment: { id: "pay-1", paymentMethod: "COD", amount: BigInt(50000), status: "PENDING" } }),
    );

    await updatePayment(ADMIN_ID, "order-1", { status: "PAID" });

    expect(m.orderRepo.recordPaymentTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ newStatus: "PAID", action: "CONFIRM_PAID", confirmOrder: true }),
    );
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "CONFIRM_COD_PAYMENT" }),
    );
  });

  it("đánh dấu hoàn tiền: dùng action MARK_REFUNDED và không xác nhận đơn", async () => {
    await updatePayment(ADMIN_ID, "order-1", { status: "REFUNDED" });

    expect(m.orderRepo.recordPaymentTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ newStatus: "REFUNDED", action: "MARK_REFUNDED", confirmOrder: false }),
    );
    expect(m.systemLogRepo.createSystemLog).toHaveBeenCalledWith(
      expect.objectContaining({ action: "UPDATE_PAYMENT_STATUS" }),
    );
  });

  it("đánh dấu thất bại: dùng action MARK_FAILED", async () => {
    await updatePayment(ADMIN_ID, "order-1", { status: "FAILED" });

    expect(m.orderRepo.recordPaymentTransaction).toHaveBeenCalledWith(
      expect.objectContaining({ newStatus: "FAILED", action: "MARK_FAILED", confirmOrder: false }),
    );
  });
});
