import { beforeEach, describe, expect, it, vi } from "vitest";

/** Unit test cho Address Service (T05.3 — UC12) — mock Repository, không kết nối MySQL. */
const m = vi.hoisted(() => ({
  addressRepo: {
    listAddressesByUser: vi.fn(),
    countAddressesByUser: vi.fn(),
    findAddressById: vi.fn(),
    createAddressWithDefault: vi.fn(),
    updateAddressWithDefault: vi.fn(),
    deleteAddressAndPromote: vi.fn(),
  },
}));

vi.mock("@/repositories/address.repository", () => m.addressRepo);

import { createAddress, deleteAddress, listAddresses, updateAddress } from "@/services/address.service";

const USER_ID = "user-1";

function address(overrides: Record<string, unknown> = {}) {
  return {
    id: "addr-1",
    userId: USER_ID,
    recipientName: "Nguyễn Văn A",
    phone: "0901234567",
    province: "Lâm Đồng",
    district: "Đà Lạt",
    ward: "Phường 1",
    detailAddress: "12 Trần Phú",
    isDefault: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

const INPUT = {
  recipientName: "Nguyễn Văn A",
  phone: "0901234567",
  province: "Lâm Đồng",
  district: "Đà Lạt",
  ward: "Phường 1",
  detailAddress: "12 Trần Phú",
  isDefault: false,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("listAddresses", () => {
  it("trả về DTO kèm chuỗi địa chỉ đầy đủ", async () => {
    m.addressRepo.listAddressesByUser.mockResolvedValue([address()]);

    const result = await listAddresses(USER_ID);

    expect(result[0].fullAddress).toBe("12 Trần Phú, Phường 1, Đà Lạt, Lâm Đồng");
  });
});

describe("createAddress", () => {
  it("địa chỉ đầu tiên tự động là mặc định", async () => {
    m.addressRepo.countAddressesByUser.mockResolvedValue(0);
    m.addressRepo.createAddressWithDefault.mockResolvedValue(address({ isDefault: true }));

    await createAddress(USER_ID, INPUT);

    expect(m.addressRepo.createAddressWithDefault).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ detailAddress: "12 Trần Phú" }),
      true,
    );
  });
});

describe("updateAddress", () => {
  it("báo 404 khi địa chỉ thuộc người khác", async () => {
    m.addressRepo.findAddressById.mockResolvedValue(address({ userId: "other-user" }));

    await expect(updateAddress(USER_ID, "addr-1", INPUT)).rejects.toMatchObject({ status: 404 });
    expect(m.addressRepo.updateAddressWithDefault).not.toHaveBeenCalled();
  });

  it("giữ địa chỉ mặc định khi người dùng không đổi", async () => {
    m.addressRepo.findAddressById.mockResolvedValue(address({ isDefault: true }));
    m.addressRepo.updateAddressWithDefault.mockResolvedValue(address({ isDefault: true }));

    await updateAddress(USER_ID, "addr-1", INPUT);

    expect(m.addressRepo.updateAddressWithDefault).toHaveBeenCalledWith(
      USER_ID,
      "addr-1",
      expect.any(Object),
      true,
    );
  });
});

describe("deleteAddress", () => {
  it("báo 404 khi địa chỉ không thuộc người dùng", async () => {
    m.addressRepo.findAddressById.mockResolvedValue(address({ userId: "other-user" }));

    await expect(deleteAddress(USER_ID, "addr-1")).rejects.toMatchObject({ status: 404 });
  });

  it("xóa địa chỉ và đề cử địa chỉ mặc định mới khi cần", async () => {
    m.addressRepo.findAddressById.mockResolvedValue(address({ isDefault: true }));
    m.addressRepo.deleteAddressAndPromote.mockResolvedValue(undefined);

    const result = await deleteAddress(USER_ID, "addr-1");

    expect(result).toEqual({ id: "addr-1" });
    expect(m.addressRepo.deleteAddressAndPromote).toHaveBeenCalledWith(USER_ID, "addr-1", true);
  });
});
