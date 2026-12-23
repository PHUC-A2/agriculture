import { z } from "zod";
import { phoneStringSchema } from "@/validators/phone";

/**
 * Schema validate cho sổ địa chỉ giao hàng (T05.3 — UC12).
 * KHÔNG nhận `userId` từ Frontend — chủ sở hữu luôn lấy từ JWT.
 */

export const addressSchema = z.object({
  recipientName: z
    .string({ error: "Vui lòng nhập tên người nhận." })
    .trim()
    .min(1, "Vui lòng nhập tên người nhận.")
    .max(150, "Tên người nhận không được vượt quá 150 ký tự."),
  phone: phoneStringSchema(),
  province: z
    .string({ error: "Vui lòng nhập tỉnh/thành phố." })
    .trim()
    .min(1, "Vui lòng nhập tỉnh/thành phố.")
    .max(100, "Tỉnh/thành phố không được vượt quá 100 ký tự."),
  district: z
    .union([z.literal(""), z.string().trim().max(100, "Quận/huyện không được vượt quá 100 ký tự.")])
    .optional()
    .transform((value) => (value ? value : undefined)),
  ward: z
    .string({ error: "Vui lòng nhập phường/xã." })
    .trim()
    .min(1, "Vui lòng nhập phường/xã.")
    .max(100, "Phường/xã không được vượt quá 100 ký tự."),
  detailAddress: z
    .string({ error: "Vui lòng nhập địa chỉ chi tiết." })
    .trim()
    .min(1, "Vui lòng nhập địa chỉ chi tiết.")
    .max(300, "Địa chỉ chi tiết không được vượt quá 300 ký tự."),
  isDefault: z.boolean().optional().default(false),
});

export const addressIdParamSchema = z.object({
  id: z.string().trim().min(1, "Thiếu mã địa chỉ.").max(36, "Mã địa chỉ không hợp lệ."),
});

export type AddressInput = z.infer<typeof addressSchema>;
