import { handleController } from "@/lib/controller";
import { createAddressController, listAddressesController } from "@/controllers/address.controller";

/** GET /api/account/addresses — T05.3: danh sách địa chỉ giao hàng của người dùng. */
export async function GET() {
  return handleController(() => listAddressesController());
}

/** POST /api/account/addresses — T05.3: thêm địa chỉ giao hàng mới. */
export async function POST(request: Request) {
  return handleController(() => createAddressController(request));
}
