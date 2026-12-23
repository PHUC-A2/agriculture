import {
  adjustProductInventoryController,
  listProductInventoryController,
} from "@/controllers/admin-inventory.controller";
import { handleController } from "@/lib/controller";

/** GET /api/admin/products/[id]/inventory — T08.4: lịch sử thay đổi tồn kho. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => listProductInventoryController(request, id));
}

/** POST /api/admin/products/[id]/inventory — T08.4: nhập kho/điều chỉnh tồn kho. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return handleController(() => adjustProductInventoryController(request, id));
}
