import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  loginSchema,
  passwordSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "@/validators/auth.schema";

const validRegister = {
  fullName: "Nguyễn Văn A",
  email: "user@nongsan.vn",
  password: "MatKhau123",
  confirmPassword: "MatKhau123",
};

describe("passwordSchema", () => {
  it("chấp nhận mật khẩu đủ mạnh", () => {
    expect(passwordSchema.safeParse("MatKhau123").success).toBe(true);
  });

  it("từ chối mật khẩu dưới 8 ký tự", () => {
    const result = passwordSchema.safeParse("Ab1");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("Mật khẩu phải có tối thiểu 8 ký tự.");
    }
  });

  it("từ chối mật khẩu thiếu chữ số", () => {
    const result = passwordSchema.safeParse("MatKhauKhongSo");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.message.includes("chữ số"))).toBe(true);
    }
  });

  it("từ chối mật khẩu thiếu chữ cái", () => {
    const result = passwordSchema.safeParse("12345678");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.message.includes("chữ cái"))).toBe(true);
    }
  });
});

describe("registerSchema", () => {
  it("chấp nhận dữ liệu hợp lệ", () => {
    expect(registerSchema.safeParse(validRegister).success).toBe(true);
  });

  it("chuẩn hóa phone rỗng thành undefined", () => {
    const result = registerSchema.safeParse({ ...validRegister, phone: "" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.phone).toBeUndefined();
  });

  it("chấp nhận số điện thoại Việt Nam hợp lệ", () => {
    const result = registerSchema.safeParse({ ...validRegister, phone: "0912345678" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.phone).toBe("0912345678");
  });

  it("từ chối số điện thoại sai định dạng", () => {
    const result = registerSchema.safeParse({ ...validRegister, phone: "abc" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("Số điện thoại không đúng định dạng.");
    }
  });

  it("báo lỗi khi mật khẩu xác nhận không khớp", () => {
    const result = registerSchema.safeParse({ ...validRegister, confirmPassword: "Khac1234" });
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path[0] === "confirmPassword");
      expect(issue?.message).toBe("Mật khẩu xác nhận không khớp.");
    }
  });

  it("báo lỗi khi email sai định dạng", () => {
    const result = registerSchema.safeParse({ ...validRegister, email: "khong-phai-email" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("Email không đúng định dạng.");
    }
  });

  it("báo lỗi khi họ tên để trống", () => {
    const result = registerSchema.safeParse({ ...validRegister, fullName: "   " });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toBe("Vui lòng nhập họ và tên.");
    }
  });
});

describe("loginSchema", () => {
  it("chấp nhận email + mật khẩu", () => {
    expect(loginSchema.safeParse({ email: "user@nongsan.vn", password: "abc12345" }).success).toBe(
      true,
    );
  });

  it("từ chối khi thiếu mật khẩu", () => {
    const result = loginSchema.safeParse({ email: "user@nongsan.vn", password: "" });
    expect(result.success).toBe(false);
  });
});

describe("verifyEmailSchema", () => {
  it("chấp nhận email kèm mã OTP 6 chữ số", () => {
    expect(
      verifyEmailSchema.safeParse({ email: "user@nongsan.vn", token: "123456" }).success,
    ).toBe(true);
  });

  it("báo lỗi khi thiếu email", () => {
    const result = verifyEmailSchema.safeParse({ email: "", token: "123456" });
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path[0] === "email");
      expect(issue?.message).toBe("Vui lòng nhập email.");
    }
  });

  it("báo lỗi khi mã xác minh không gồm 6 chữ số", () => {
    const result = verifyEmailSchema.safeParse({ email: "user@nongsan.vn", token: "12ab" });
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path[0] === "token");
      expect(issue?.message).toBe("Mã xác minh phải gồm 6 chữ số.");
    }
  });
});

describe("resetPasswordSchema", () => {
  it("báo lỗi khi mật khẩu xác nhận không khớp", () => {
    const result = resetPasswordSchema.safeParse({
      token: "token-hop-le",
      password: "MatKhau123",
      confirmPassword: "MatKhau456",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const issue = result.error.issues.find((i) => i.path[0] === "confirmPassword");
      expect(issue?.message).toBe("Mật khẩu xác nhận không khớp.");
    }
  });
});

describe("changePasswordSchema", () => {
  it("chấp nhận dữ liệu hợp lệ", () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "MatKhau123",
        newPassword: "MatKhau456",
        confirmPassword: "MatKhau456",
      }).success,
    ).toBe(true);
  });

  it("từ chối khi thiếu mật khẩu hiện tại", () => {
    const result = changePasswordSchema.safeParse({
      currentPassword: "",
      newPassword: "MatKhau456",
      confirmPassword: "MatKhau456",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === "currentPassword")).toBe(true);
    }
  });
});
