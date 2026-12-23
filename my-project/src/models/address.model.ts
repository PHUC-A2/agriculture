/**
 * DTO nghiệp vụ cho sổ địa chỉ giao hàng (T05.3 — UC12).
 */

export type AddressDto = {
  id: string;
  recipientName: string;
  phone: string;
  province: string;
  district: string | null;
  ward: string;
  detailAddress: string;
  isDefault: boolean;
  /** Chuỗi địa chỉ đầy đủ để hiển thị nhanh trên giao diện. */
  fullAddress: string;
};
