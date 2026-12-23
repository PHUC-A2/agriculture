import type { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { requireAdmin } from "@/lib/auth";
import { getDashboardOverview } from "@/services/admin-dashboard.service";

/**
 * Tầng Controller cho Dashboard quản trị (T08.1 — UC18).
 */

/** GET /api/admin/dashboard — số liệu tổng quan, doanh thu, đơn gần đây và nhật ký. */
export async function getAdminDashboardController(): Promise<NextResponse> {
  await requireAdmin();
  return ok(await getDashboardOverview());
}
