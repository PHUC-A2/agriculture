"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, RotateCcw, Save, Trash2 } from "lucide-react";
import { API_ROUTES } from "@/constants/routes";
import { ApiClientError, apiRequest, apiUpload, getErrorMessage } from "@/lib/api-client";
import type { AdminWebsiteSettingsDto } from "@/models/admin.model";
import { ProductImage } from "@/components/products";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Skeleton,
  Textarea,
  useToast,
} from "@/components/ui";

/**
 * T10.2 — Biểu mẫu cấu hình website (UC25).
 * Đọc/ghi 9 khóa cấu hình; logo/banner gửi kèm dạng `multipart/form-data`.
 */
export function WebsiteSettingsForm() {
  const { toast } = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [siteName, setSiteName] = useState("");
  const [siteDescription, setSiteDescription] = useState("");
  const [aboutContent, setAboutContent] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactAddress, setContactAddress] = useState("");
  const [footerContent, setFooterContent] = useState("");

  const [siteLogo, setSiteLogo] = useState<string | null>(null);
  const [homeBanner, setHomeBanner] = useState<string | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [removeBanner, setRemoveBanner] = useState(false);

  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const applySettings = useCallback((data: AdminWebsiteSettingsDto) => {
    setSiteName(data.siteName);
    setSiteDescription(data.siteDescription ?? "");
    setAboutContent(data.aboutContent ?? "");
    setContactPhone(data.contactPhone ?? "");
    setContactEmail(data.contactEmail ?? "");
    setContactAddress(data.contactAddress ?? "");
    setFooterContent(data.footerContent ?? "");
    setSiteLogo(data.siteLogo);
    setHomeBanner(data.homeBanner);
    setRemoveLogo(false);
    setRemoveBanner(false);
    setLogoFile(null);
    setLogoPreview(null);
    setBannerFile(null);
    setBannerPreview(null);
  }, []);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiRequest<AdminWebsiteSettingsDto>(API_ROUTES.admin.settingsWebsite);
      applySettings(data);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải cấu hình website."));
    } finally {
      setIsLoading(false);
    }
  }, [applySettings]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleLogoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoFile(selected);
    setLogoPreview(selected ? URL.createObjectURL(selected) : null);
    if (selected) setRemoveLogo(false);
  };

  const handleBannerChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    setBannerFile(selected);
    setBannerPreview(selected ? URL.createObjectURL(selected) : null);
    if (selected) setRemoveBanner(false);
  };

  const handleRemoveLogo = () => {
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoFile(null);
    setLogoPreview(null);
    setRemoveLogo(true);
  };

  const handleRemoveBanner = () => {
    if (bannerPreview) URL.revokeObjectURL(bannerPreview);
    setBannerFile(null);
    setBannerPreview(null);
    setRemoveBanner(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setFieldErrors({});

    const formData = new FormData();
    formData.set("siteName", siteName);
    formData.set("siteDescription", siteDescription);
    formData.set("aboutContent", aboutContent);
    formData.set("contactPhone", contactPhone);
    formData.set("contactEmail", contactEmail);
    formData.set("contactAddress", contactAddress);
    formData.set("footerContent", footerContent);
    // Luôn gửi URL hiện tại để không vô tình xóa ảnh; gửi chuỗi rỗng khi người dùng muốn xóa.
    formData.set("siteLogo", removeLogo && !logoFile ? "" : (siteLogo ?? ""));
    formData.set("homeBanner", removeBanner && !bannerFile ? "" : (homeBanner ?? ""));
    if (logoFile) formData.set("logo", logoFile);
    if (bannerFile) formData.set("banner", bannerFile);

    try {
      const updated = await apiUpload<AdminWebsiteSettingsDto>(
        API_ROUTES.admin.settingsWebsite,
        formData,
        "PATCH",
      );
      applySettings(updated);
      toast({ variant: "success", title: "Đã lưu cấu hình website" });
    } catch (err) {
      if (err instanceof ApiClientError) setFieldErrors(err.fieldErrors());
      toast({
        variant: "error",
        title: "Không thể lưu cấu hình website",
        description: getErrorMessage(err),
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <Skeleton className="h-6 w-48" />
        <Skeleton variant="rounded" className="mt-4 h-10 w-full" />
        <Skeleton variant="rounded" className="mt-3 h-40 w-full" />
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <EmptyState
          title="Không thể tải cấu hình website"
          description={error}
          action={
            <Button
              variant="secondary"
              onClick={() => void load()}
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            >
              Thử lại
            </Button>
          }
        />
      </Card>
    );
  }

  const currentLogo = logoPreview ?? (removeLogo ? null : siteLogo);
  const currentBanner = bannerPreview ?? (removeBanner ? null : homeBanner);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Thông tin website</CardTitle>
          <CardDescription>
            Tên, mô tả, logo và ảnh banner hiển thị trên giao diện công khai.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input
            label="Tên website"
            value={siteName}
            onChange={(event) => setSiteName(event.target.value)}
            error={fieldErrors.siteName}
            placeholder="Ví dụ: Nông sản địa phương"
            required
          />
          <Input
            label="Mô tả website"
            value={siteDescription}
            onChange={(event) => setSiteDescription(event.target.value)}
            error={fieldErrors.siteDescription}
            hint="Tối đa 500 ký tự."
          />

          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <span className="text-sm font-medium text-text-secondary">Logo website</span>
              <div className="flex items-center gap-4">
                <ProductImage
                  src={currentLogo}
                  alt="Logo website"
                  className="h-16 w-16 rounded-md border border-border"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-text-secondary transition-colors duration-150 hover:bg-surface-secondary">
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    Chọn logo
                    <input type="file" accept="image/*" className="hidden" onChange={handleLogoChange} />
                  </label>
                  {currentLogo ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-error hover:bg-error/10 hover:text-error"
                      leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                      onClick={handleRemoveLogo}
                    >
                      Xóa logo
                    </Button>
                  ) : null}
                </div>
              </div>
              {fieldErrors.siteLogo ? <p className="text-sm text-error">{fieldErrors.siteLogo}</p> : null}
              {fieldErrors.logo ? <p className="text-sm text-error">{fieldErrors.logo}</p> : null}
            </div>

            <div className="space-y-2">
              <span className="text-sm font-medium text-text-secondary">Ảnh banner trang chủ</span>
              <div className="flex items-center gap-4">
                <ProductImage
                  src={currentBanner}
                  alt="Ảnh banner trang chủ"
                  className="h-16 w-28 rounded-md border border-border"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-text-secondary transition-colors duration-150 hover:bg-surface-secondary">
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    Chọn banner
                    <input type="file" accept="image/*" className="hidden" onChange={handleBannerChange} />
                  </label>
                  {currentBanner ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-error hover:bg-error/10 hover:text-error"
                      leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                      onClick={handleRemoveBanner}
                    >
                      Xóa banner
                    </Button>
                  ) : null}
                </div>
              </div>
              {fieldErrors.homeBanner ? <p className="text-sm text-error">{fieldErrors.homeBanner}</p> : null}
              {fieldErrors.banner ? <p className="text-sm text-error">{fieldErrors.banner}</p> : null}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Nội dung</CardTitle>
          <CardDescription>Nội dung giới thiệu và chân trang của website.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            label="Nội dung giới thiệu"
            value={aboutContent}
            onChange={(event) => setAboutContent(event.target.value)}
            error={fieldErrors.aboutContent}
            hint="Tối đa 20.000 ký tự."
            rows={6}
          />
          <Textarea
            label="Nội dung chân trang"
            value={footerContent}
            onChange={(event) => setFooterContent(event.target.value)}
            error={fieldErrors.footerContent}
            hint="Tối đa 2.000 ký tự."
            rows={3}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Thông tin liên hệ</CardTitle>
          <CardDescription>Số điện thoại, email và địa chỉ hiển thị ở chân trang.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Input
            label="Số điện thoại"
            value={contactPhone}
            onChange={(event) => setContactPhone(event.target.value)}
            error={fieldErrors.contactPhone}
            hint="Bắt đầu bằng 0 hoặc +84."
            placeholder="Ví dụ: 0912345678"
            inputMode="tel"
          />
          <Input
            label="Email liên hệ"
            type="email"
            value={contactEmail}
            onChange={(event) => setContactEmail(event.target.value)}
            error={fieldErrors.contactEmail}
            placeholder="Ví dụ: lienhe@nongsan.vn"
          />
          <Input
            label="Địa chỉ liên hệ"
            value={contactAddress}
            onChange={(event) => setContactAddress(event.target.value)}
            error={fieldErrors.contactAddress}
            containerClassName="md:col-span-2"
            placeholder="Ví dụ: 123 Nguyễn Trãi, Quận 1, TP.HCM"
          />
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          type="submit"
          isLoading={submitting}
          leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
        >
          Lưu cấu hình
        </Button>
      </div>
    </form>
  );
}
