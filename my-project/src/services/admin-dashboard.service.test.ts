import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Admin Dashboard Service (T08.1 — UC18) — mock Repository, không kết nối MySQL. */
const m = vi.hoisted(() => ({
  dashboardRepo: {
    countProducts: vi.fn(),
    countCategories: vi.fn(),
    countCustomers: vi.fn(),
    countAllOrders: vi.fn(),
    sumPaidRevenue: vi.fn(),
    listPaidPaymentsSince: vi.fn(),
    listRecentSystemLogs: vi.fn(),
  },
  orderRepo: { countAllOrdersByStatus: vi.fn(), listRecentOrders: vi.fn() },
  orderService: {
    toOrderSummaryDto: vi.fn((order) => ({
      id: order.id,
      orderCode: order.orderCode,
      status: order.status,
      paymentMethod: order.paymentMethod,
      totalAmount: Number(order.totalAmount),
      itemCount: order.items.length,
      totalQuantity: order.items.reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0),
      createdAt: order.createdAt.toISOString(),
      firstItemName: order.items[0]?.productName ?? null,
      firstItemImage: order.items[0]?.productImage ?? null,
    })),
  },
}));

vi.mock("@/repositories/dashboard.repository", () => m.dashboardRepo);
vi.mock("@/repositories/order.repository", () => m.orderRepo);
vi.mock("@/services/order.service", () => m.orderService);

import { getDashboardOverview } from "@/services/admin-dashboard.service";

function recentOrder() {
  return {
    id: "order-1",
    orderCode: "NS202612230001",
    status: "DELIVERED",
    paymentMethod: "COD",
    totalAmount: BigInt(50000),
    createdAt: new Date("2026-12-20T08:00:00Z"),
    items: [{ productName: "Gạo ST25", productImage: null, quantity: 2 }],
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  m.dashboardRepo.countProducts.mockResolvedValue(10);
  m.dashboardRepo.countCategories.mockResolvedValue(4);
  m.dashboardRepo.countCustomers.mockResolvedValue(7);
  m.dashboardRepo.countAllOrders.mockResolvedValue(20);
  m.dashboardRepo.sumPaidRevenue.mockResolvedValue(BigInt(1_500_000));
  m.dashboardRepo.listPaidPaymentsSince.mockResolvedValue([]);
  m.dashboardRepo.listRecentSystemLogs.mockResolvedValue([]);
  m.orderRepo.countAllOrdersByStatus.mockResolvedValue(new Map());
  m.orderRepo.listRecentOrders.mockResolvedValue([]);
});

describe("getDashboardOverview", () => {
  it("trả tổng số sản phẩm, danh mục, khách hàng và đơn hàng", async () => {
    const overview = await getDashboardOverview();

    expect(overview.totals).toEqual({ products: 10, categories: 4, customers: 7, orders: 20 });
    expect(overview.revenue).toBe(1_500_000);
  });

  it("liệt kê đủ 7 trạng thái đơn, mặc định 0 cho trạng thái không có dữ liệu", async () => {
    m.orderRepo.countAllOrdersByStatus.mockResolvedValue(
      new Map([
        ["PENDING_CONFIRMATION", 3],
        ["DELIVERED", 5],
      ]),
    );

    const overview = await getDashboardOverview();

    expect(Object.keys(overview.ordersByStatus)).toHaveLength(7);
    expect(overview.ordersByStatus.PENDING_CONFIRMATION).toBe(3);
    expect(overview.ordersByStatus.DELIVERED).toBe(5);
    expect(overview.ordersByStatus.CANCELLED).toBe(0);
  });

  it("chỉ cộng doanh thu từ các khoản đã thanh toán vào biểu đồ", async () => {
    m.dashboardRepo.listPaidPaymentsSince.mockResolvedValue([
      { amount: BigInt(100000), paidAt: new Date() },
      { amount: BigInt(50000), paidAt: new Date() },
      { amount: BigInt(999999), paidAt: null },
    ]);

    const overview = await getDashboardOverview();

    expect(overview.revenueSeries).toHaveLength(14);
    const todayPoint = overview.revenueSeries[overview.revenueSeries.length - 1];
    expect(todayPoint.revenue).toBe(150000);
  });

  it("trả danh sách đơn hàng gần đây dưới dạng DTO rút gọn", async () => {
    m.orderRepo.listRecentOrders.mockResolvedValue([recentOrder()]);

    const overview = await getDashboardOverview();

    expect(overview.recentOrders).toHaveLength(1);
    expect(overview.recentOrders[0]).toMatchObject({
      orderCode: "NS202612230001",
      totalAmount: 50000,
      totalQuantity: 2,
    });
  });

  it("trả nhật ký hệ thống kèm tên người thực hiện", async () => {
    m.dashboardRepo.listRecentSystemLogs.mockResolvedValue([
      {
        id: "log-1",
        action: "CREATE_PRODUCT",
        entityType: "product",
        entityId: "p-1",
        description: 'Tạo sản phẩm "Gạo ST25".',
        ipAddress: null,
        userId: "admin-1",
        createdAt: new Date("2026-12-22T10:00:00Z"),
        user: { fullName: "Quản trị viên" },
      },
    ]);

    const overview = await getDashboardOverview();

    expect(overview.recentLogs[0]).toMatchObject({
      id: "log-1",
      action: "CREATE_PRODUCT",
      userName: "Quản trị viên",
    });
  });
});
