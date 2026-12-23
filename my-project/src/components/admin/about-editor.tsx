"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Image from "@tiptap/extension-image";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  ArrowLeft,
  Bold,
  Code2,
  Columns2,
  ExternalLink,
  Eye,
  Grid2x2Plus,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  RotateCcw,
  Rows2,
  Save,
  Send,
  Sparkles,
  Strikethrough,
  Table2,
  TableColumnsSplit,
  Trash2,
  Underline,
  Undo2,
} from "lucide-react";
import { API_ROUTES, ROUTES } from "@/constants/routes";
import { ApiClientError, apiRequest, apiUpload, getErrorMessage } from "@/lib/api-client";
import { cn, formatDateTime, slugify } from "@/lib/utils";
import type { AboutPageStatusCode, AdminAboutPageDto } from "@/models/about.model";
import { ProductImage } from "@/components/products";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dropdown,
  EmptyState,
  Input,
  Modal,
  Skeleton,
  useToast,
} from "@/components/ui";

/**
 * T11.3 — Giao diện ADMIN soạn thảo MỘT bài viết trang Giới thiệu (UC27).
 *
 * Trình soạn thảo WYSIWYG TipTap: tiêu đề, đoạn văn, danh sách, trích dẫn,
 * khối mã, liên kết, hình ảnh, bảng, đường kẻ ngang. Nội dung lưu dạng HTML
 * (đã sanitize ở server) vào bảng `about_pages`.
 */

/** Bộ extension dùng cho trình soạn thảo (StarterKit v3 đã gồm link + underline). */
const EDITOR_EXTENSIONS = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3, 4] },
    link: {
      openOnClick: false,
      autolink: true,
      HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
    },
  }),
  Image.configure({ inline: false, allowBase64: false }),
  Table.configure({ resizable: false }),
  TableRow,
  TableHeader,
  TableCell,
];

/** Lớp hiển thị cho vùng nội dung soạn thảo (định dạng dùng chung với trang khách). */
const EDITOR_CONTENT_CLASS = "rich-text min-h-[420px] px-4 py-3 focus:outline-none";

const H1 = 1 as const;
const H2 = 2 as const;
const H3 = 3 as const;
const H4 = 4 as const;

/** Tiêu đề dự phòng khi bài viết chưa nhập tiêu đề (đồng nhất với trang khách). */
const PREVIEW_FALLBACK_TITLE = "Giới thiệu";

/** Kiểm tra HTML có nội dung hiển thị (không chỉ thẻ rỗng) — dùng cho khung xem trước phía Admin. */
function hasVisibleHtml(html: string): boolean {
  return (
    html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim().length > 0
  );
}

export interface AboutEditorProps {
  /** Có giá trị khi sửa bài viết đã có; bỏ trống khi tạo mới. */
  pageId?: string;
}

/** Trang quản trị nội dung một bài viết Giới thiệu — tải dữ liệu rồi bàn giao cho biểu mẫu soạn thảo. */
export function AboutEditor({ pageId }: AboutEditorProps) {
  const isEdit = Boolean(pageId);
  const [initial, setInitial] = useState<AdminAboutPageDto | null>(null);
  const [isLoading, setIsLoading] = useState(isEdit);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!pageId) return;
    let active = true;
    apiRequest<AdminAboutPageDto>(API_ROUTES.admin.aboutItem(pageId))
      .then((result) => {
        if (active) setInitial(result);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "Không thể tải bài viết Giới thiệu."));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pageId, reloadKey]);

  /** Tải lại bài viết sau lỗi (đặt lại trạng thái rồi kích hoạt effect). */
  const retryLoad = () => {
    setIsLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  };

  if (isEdit && isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-7 w-56" />
        <Card>
          <Skeleton variant="rounded" className="h-10 w-full" />
          <Skeleton variant="rounded" className="mt-3 h-64 w-full" />
        </Card>
      </div>
    );
  }

  if (isEdit && (error || !initial)) {
    return (
      <Card>
        <EmptyState
          title="Không thể tải bài viết Giới thiệu"
          description={error ?? undefined}
          action={
            <Button
              variant="secondary"
              onClick={retryLoad}
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            >
              Thử lại
            </Button>
          }
        />
      </Card>
    );
  }

  return <AboutEditorForm key={pageId ?? "new"} pageId={pageId} initial={initial} />;
}

interface AboutEditorFormProps {
  pageId?: string;
  initial: AdminAboutPageDto | null;
}

function AboutEditorForm({ pageId, initial }: AboutEditorFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const isEdit = Boolean(pageId);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  /** Đánh dấu người dùng đã tự sửa slug ⇒ ngừng sinh tự động từ tiêu đề. */
  const [slugEdited, setSlugEdited] = useState(Boolean(initial?.slug));
  const [metaTitle, setMetaTitle] = useState(initial?.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(initial?.metaDescription ?? "");
  const [thumbnail, setThumbnail] = useState<string | null>(initial?.thumbnail ?? null);
  const [status, setStatus] = useState<AboutPageStatusCode>(initial?.status ?? "DRAFT");
  const [updatedAt, setUpdatedAt] = useState(initial?.updatedAt ?? "");

  const [dirty, setDirty] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false);

  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState("");

  const thumbnailInputRef = useRef<HTMLInputElement | null>(null);
  const contentImageInputRef = useRef<HTMLInputElement | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: EDITOR_EXTENSIONS,
    content: initial?.content || "",
    editorProps: {
      attributes: {
        class: EDITOR_CONTENT_CLASS,
        "aria-label": "Nội dung bài viết Giới thiệu",
      },
    },
    onUpdate: () => setDirty(true),
  });

  // Cảnh báo khi rời trang mà còn thay đổi chưa lưu.
  useEffect(() => {
    if (!dirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    if (!slugEdited) setSlug(slugify(value));
    setDirty(true);
  };

  const handleSlugChange = (value: string) => {
    setSlug(value);
    setSlugEdited(value.trim().length > 0);
    setDirty(true);
  };

  const handleThumbnailChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploadingThumbnail(true);
    try {
      const formData = new FormData();
      formData.set("image", file);
      const result = await apiUpload<{ url: string }>(API_ROUTES.admin.aboutImages, formData);
      setThumbnail(result.url);
      setDirty(true);
      toast({ variant: "success", title: "Đã tải ảnh đại diện" });
    } catch (err) {
      toast({
        variant: "error",
        title: "Không thể tải ảnh đại diện",
        description: getErrorMessage(err),
      });
    } finally {
      setUploadingThumbnail(false);
    }
  };

  const handleContentImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !editor) return;
    try {
      const formData = new FormData();
      formData.set("image", file);
      const result = await apiUpload<{ url: string }>(API_ROUTES.admin.aboutImages, formData);
      editor.chain().focus().setImage({ src: result.url, alt: file.name }).run();
      setDirty(true);
    } catch (err) {
      toast({
        variant: "error",
        title: "Không thể chèn ảnh",
        description: getErrorMessage(err),
      });
    }
  };

  const openLinkDialog = () => {
    if (!editor) return;
    setLinkUrl((editor.getAttributes("link").href as string | undefined) ?? "");
    setLinkOpen(true);
  };

  const applyLink = () => {
    if (!editor) return;
    const url = linkUrl.trim();
    if (!url) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      editor.chain().focus().setLink({ href: url }).run();
    }
    setLinkOpen(false);
    setDirty(true);
  };

  const removeLink = () => {
    if (!editor) return;
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkOpen(false);
    setDirty(true);
  };

  const persist = async (nextStatus: "draft" | "publish") => {
    if (!editor) return;
    setSaving(nextStatus);
    setFieldErrors({});
    const body = {
      title,
      slug,
      thumbnail: thumbnail ?? "",
      content: editor.getHTML(),
      metaTitle,
      metaDescription,
      status: nextStatus === "publish" ? "PUBLISHED" : "DRAFT",
    };
    try {
      const saved = await apiRequest<AdminAboutPageDto>(
        isEdit && pageId ? API_ROUTES.admin.aboutItem(pageId) : API_ROUTES.admin.about,
        { method: isEdit ? "PUT" : "POST", body },
      );
      setDirty(false);
      toast({
        variant: "success",
        title: nextStatus === "publish" ? "Đã xuất bản bài viết" : "Đã lưu bản nháp",
      });
      if (isEdit) {
        setStatus(saved.status);
        setSlug(saved.slug);
        setUpdatedAt(saved.updatedAt);
      } else {
        router.push(ROUTES.admin.about);
      }
    } catch (err) {
      if (err instanceof ApiClientError) setFieldErrors(err.fieldErrors());
      toast({
        variant: "error",
        title: nextStatus === "publish" ? "Không thể xuất bản" : "Không thể lưu bản nháp",
        description: getErrorMessage(err),
      });
    } finally {
      setSaving(null);
    }
  };

  const busy = saving !== null;

  /** Mở khung xem trước nội dung đang soạn (đồng nhất định dạng với trang khách). */
  const openPreview = () => {
    setPreviewHtml(editor?.getHTML() ?? initial?.content ?? "");
    setPreviewOpen(true);
  };

  /** Mở bài viết phía khách trong tab mới để đối chiếu bản đã xuất bản. */
  const openPublicPage = () => {
    window.open(ROUTES.public.aboutDetail(slug), "_blank", "noopener,noreferrer");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => router.push(ROUTES.admin.about)}
            className="mb-1 inline-flex items-center gap-1 text-sm text-text-tertiary transition-colors duration-150 hover:text-primary-600"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay lại danh sách
          </button>
          <h1 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
            <Sparkles className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
            {isEdit ? "Sửa bài viết Giới thiệu" : "Thêm bài viết Giới thiệu"}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="ghost"
            disabled={busy}
            leftIcon={<Eye className="h-4 w-4" aria-hidden="true" />}
            onClick={openPreview}
          >
            Xem trước
          </Button>
          {isEdit && status === "PUBLISHED" ? (
            <Button
              variant="ghost"
              disabled={busy}
              leftIcon={<ExternalLink className="h-4 w-4" aria-hidden="true" />}
              onClick={openPublicPage}
            >
              Xem trang
            </Button>
          ) : null}
          <Button
            variant="secondary"
            isLoading={saving === "draft"}
            disabled={busy || uploadingThumbnail || !editor}
            leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
            onClick={() => void persist("draft")}
          >
            Lưu bản nháp
          </Button>
          <Button
            isLoading={saving === "publish"}
            disabled={busy || uploadingThumbnail || !editor}
            leftIcon={<Send className="h-4 w-4" aria-hidden="true" />}
            onClick={() => void persist("publish")}
          >
            Xuất bản
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Badge variant={status === "PUBLISHED" ? "success" : "warning"} dot>
          {status === "PUBLISHED" ? "Đã xuất bản" : "Bản nháp"}
        </Badge>
        {updatedAt ? (
          <span className="text-sm text-text-tertiary">Cập nhật: {formatDateTime(updatedAt)}</span>
        ) : null}
        {dirty ? <span className="text-sm font-medium text-warning">Có thay đổi chưa lưu</span> : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Thông tin bài viết</CardTitle>
          <CardDescription>Tiêu đề, đường dẫn, ảnh đại diện và thông tin SEO của bài viết.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Tiêu đề bài viết"
              value={title}
              onChange={(event) => handleTitleChange(event.target.value)}
              error={fieldErrors.title}
              placeholder="Ví dụ: Về chúng tôi"
              maxLength={255}
              required
            />
            <Input
              label="Đường dẫn (slug)"
              value={slug}
              onChange={(event) => handleSlugChange(event.target.value)}
              error={fieldErrors.slug}
              hint="Tự động sinh từ tiêu đề; có thể chỉnh lại nếu cần."
              placeholder="ve-chung-toi"
              maxLength={220}
            />
          </div>

          <div className="space-y-2">
            <span className="text-sm font-medium text-text-secondary">Ảnh đại diện</span>
            <div className="flex items-center gap-4">
              <ProductImage
                src={thumbnail}
                alt="Ảnh đại diện bài viết"
                className="h-20 w-32 rounded-md border border-border"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  isLoading={uploadingThumbnail}
                  disabled={busy}
                  leftIcon={<ImagePlus className="h-4 w-4" aria-hidden="true" />}
                  onClick={() => thumbnailInputRef.current?.click()}
                >
                  Chọn ảnh
                </Button>
                {thumbnail ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-error hover:bg-error/10 hover:text-error"
                    disabled={busy || uploadingThumbnail}
                    leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                    onClick={() => {
                      setThumbnail(null);
                      setDirty(true);
                    }}
                  >
                    Xóa ảnh
                  </Button>
                ) : null}
              </div>
            </div>
            <p className="text-xs text-text-tertiary">
              Định dạng PNG, JPG, WEBP hoặc GIF; dung lượng tối đa 5MB.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="SEO Title"
              value={metaTitle}
              onChange={(event) => {
                setMetaTitle(event.target.value);
                setDirty(true);
              }}
              error={fieldErrors.metaTitle}
              hint="Tiêu đề hiển thị trên công cụ tìm kiếm."
              maxLength={255}
            />
            <Input
              label="SEO Description"
              value={metaDescription}
              onChange={(event) => {
                setMetaDescription(event.target.value);
                setDirty(true);
              }}
              error={fieldErrors.metaDescription}
              hint="Mô tả ngắn hiển thị trên công cụ tìm kiếm và trong danh sách."
              maxLength={500}
            />
          </div>
        </CardContent>
      </Card>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-card">
        <EditorToolbar
          editor={editor}
          onInsertImage={() => contentImageInputRef.current?.click()}
          onEditLink={openLinkDialog}
        />
        <EditorContent editor={editor} />
      </div>

      <input
        ref={thumbnailInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleThumbnailChange}
      />
      <input
        ref={contentImageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleContentImageChange}
      />

      <Modal
        open={linkOpen}
        onClose={() => setLinkOpen(false)}
        title="Chèn liên kết"
        description="Nhập địa chỉ liên kết hoặc để trống để gỡ liên kết khỏi vùng đang chọn."
        footer={
          <>
            <Button variant="ghost" onClick={removeLink}>
              Gỡ liên kết
            </Button>
            <Button variant="secondary" onClick={() => setLinkOpen(false)}>
              Hủy
            </Button>
            <Button onClick={applyLink}>Áp dụng</Button>
          </>
        }
      >
        <Input
          label="Địa chỉ liên kết"
          value={linkUrl}
          onChange={(event) => setLinkUrl(event.target.value)}
          placeholder="https://vi-du.com"
          inputMode="url"
        />
      </Modal>

      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Xem trước bài viết Giới thiệu"
        description="Định dạng hiển thị đồng nhất với trang khách /about/[slug] khi bài viết ở trạng thái “Đã xuất bản”."
        size="lg"
        footer={
          <>
            {status === "PUBLISHED" ? (
              <Button
                variant="ghost"
                leftIcon={<ExternalLink className="h-4 w-4" aria-hidden="true" />}
                onClick={openPublicPage}
              >
                Mở trang khách
              </Button>
            ) : null}
            <Button onClick={() => setPreviewOpen(false)}>Đóng</Button>
          </>
        }
      >
        <div className="max-h-[60vh] overflow-y-auto">
          <AboutPreview title={title} thumbnail={thumbnail} html={previewHtml} status={status} />
        </div>
      </Modal>
    </div>
  );
}

interface AboutPreviewProps {
  title: string;
  thumbnail: string | null;
  html: string;
  status: AboutPageStatusCode;
}

/**
 * T11.4 — Bản xem trước ở Admin, render giống trang khách
 * (tiêu đề + ảnh đại diện + nội dung rich-text) để ADMIN đối chiếu bản nháp/đã xuất bản.
 */
function AboutPreview({ title: rawTitle, thumbnail, html, status }: AboutPreviewProps) {
  const title = rawTitle.trim() || PREVIEW_FALLBACK_TITLE;
  const hasContent = hasVisibleHtml(html);
  const hasAnything = Boolean(rawTitle.trim() || thumbnail || hasContent);

  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge variant={status === "PUBLISHED" ? "success" : "warning"} dot>
          {status === "PUBLISHED" ? "Đã xuất bản" : "Bản nháp"}
        </Badge>
        <span className="text-xs text-text-tertiary">
          {status === "PUBLISHED"
            ? "Khách đang xem nội dung này trên trang Giới thiệu."
            : "Bản nháp — khách chưa xem nội dung này."}
        </span>
      </div>

      <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary">
        <Sparkles className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
        {title}
      </h1>

      {hasAnything ? (
        <>
          {thumbnail && (
            <div className="mt-4 overflow-hidden rounded-lg border border-border bg-surface shadow-card">
              <ProductImage src={thumbnail} alt={title} className="aspect-[16/9] w-full object-cover" />
            </div>
          )}
          {hasContent && (
            <div className="rich-text mt-4" dangerouslySetInnerHTML={{ __html: html }} />
          )}
        </>
      ) : (
        <div className="mt-4 rounded-lg border border-border bg-surface-secondary">
          <EmptyState
            title="Nội dung đang được cập nhật"
            description="Thông tin giới thiệu sẽ sớm được bổ sung."
          />
        </div>
      )}
    </div>
  );
}

interface EditorToolbarProps {
  editor: Editor | null;
  onInsertImage: () => void;
  onEditLink: () => void;
}

type ToolbarState = {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  h1: boolean;
  h2: boolean;
  h3: boolean;
  h4: boolean;
  bulletList: boolean;
  orderedList: boolean;
  blockquote: boolean;
  codeBlock: boolean;
  link: boolean;
  inTable: boolean;
  canUndo: boolean;
  canRedo: boolean;
};

const EMPTY_TOOLBAR_STATE: ToolbarState = {
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  h1: false,
  h2: false,
  h3: false,
  h4: false,
  bulletList: false,
  orderedList: false,
  blockquote: false,
  codeBlock: false,
  link: false,
  inTable: false,
  canUndo: false,
  canRedo: false,
};

const HEADING_LABELS = [
  { key: "paragraph", label: "Đoạn văn", level: null },
  { key: "h1", label: "Tiêu đề 1", level: H1 },
  { key: "h2", label: "Tiêu đề 2", level: H2 },
  { key: "h3", label: "Tiêu đề 3", level: H3 },
  { key: "h4", label: "Tiêu đề 4", level: H4 },
] as const;

function EditorToolbar({ editor, onInsertImage, onEditLink }: EditorToolbarProps) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }): ToolbarState => {
      if (!current) return EMPTY_TOOLBAR_STATE;
      return {
        bold: current.isActive("bold"),
        italic: current.isActive("italic"),
        underline: current.isActive("underline"),
        strike: current.isActive("strike"),
        h1: current.isActive("heading", { level: H1 }),
        h2: current.isActive("heading", { level: H2 }),
        h3: current.isActive("heading", { level: H3 }),
        h4: current.isActive("heading", { level: H4 }),
        bulletList: current.isActive("bulletList"),
        orderedList: current.isActive("orderedList"),
        blockquote: current.isActive("blockquote"),
        codeBlock: current.isActive("codeBlock"),
        link: current.isActive("link"),
        inTable: current.isActive("table"),
        canUndo: current.can().undo(),
        canRedo: current.can().redo(),
      };
    },
  });

  const active = state ?? EMPTY_TOOLBAR_STATE;
  const disabled = !editor;

  const headingLabel = active.h1
    ? "Tiêu đề 1"
    : active.h2
      ? "Tiêu đề 2"
      : active.h3
        ? "Tiêu đề 3"
        : active.h4
          ? "Tiêu đề 4"
          : "Đoạn văn";

  const setHeading = (level: (typeof HEADING_LABELS)[number]["level"]) => {
    if (!editor) return;
    const chain = editor.chain().focus();
    if (level === null) {
      chain.setParagraph().run();
    } else {
      chain.toggleHeading({ level }).run();
    }
  };

  const tableItems = [
    {
      key: "insert",
      label: "Chèn bảng 3×3",
      icon: <Grid2x2Plus className="h-4 w-4" aria-hidden="true" />,
      onSelect: () =>
        editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
    },
    { key: "sep-1", type: "separator" as const },
    {
      key: "add-row",
      label: "Thêm hàng dưới",
      icon: <Rows2 className="h-4 w-4" aria-hidden="true" />,
      disabled: !active.inTable,
      onSelect: () => editor?.chain().focus().addRowAfter().run(),
    },
    {
      key: "delete-row",
      label: "Xóa hàng hiện tại",
      icon: <Minus className="h-4 w-4" aria-hidden="true" />,
      disabled: !active.inTable,
      onSelect: () => editor?.chain().focus().deleteRow().run(),
    },
    {
      key: "add-col",
      label: "Thêm cột bên phải",
      icon: <Columns2 className="h-4 w-4" aria-hidden="true" />,
      disabled: !active.inTable,
      onSelect: () => editor?.chain().focus().addColumnAfter().run(),
    },
    {
      key: "delete-col",
      label: "Xóa cột hiện tại",
      icon: <TableColumnsSplit className="h-4 w-4" aria-hidden="true" />,
      disabled: !active.inTable,
      onSelect: () => editor?.chain().focus().deleteColumn().run(),
    },
    { key: "sep-2", type: "separator" as const },
    {
      key: "delete-table",
      label: "Xóa bảng",
      icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
      danger: true,
      disabled: !active.inTable,
      onSelect: () => editor?.chain().focus().deleteTable().run(),
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-border bg-surface-secondary p-2">
      <ToolbarButton
        label="Hoàn tác"
        disabled={disabled || !active.canUndo}
        onClick={() => editor?.chain().focus().undo().run()}
      >
        <Undo2 className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Làm lại"
        disabled={disabled || !active.canRedo}
        onClick={() => editor?.chain().focus().redo().run()}
      >
        <Redo2 className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarSeparator />

      <ToolbarButton
        label="Đậm"
        active={active.bold}
        disabled={disabled}
        onClick={() => editor?.chain().focus().toggleBold().run()}
      >
        <Bold className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Nghiêng"
        active={active.italic}
        disabled={disabled}
        onClick={() => editor?.chain().focus().toggleItalic().run()}
      >
        <Italic className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Gạch chân"
        active={active.underline}
        disabled={disabled}
        onClick={() => editor?.chain().focus().toggleUnderline().run()}
      >
        <Underline className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Gạch ngang"
        active={active.strike}
        disabled={disabled}
        onClick={() => editor?.chain().focus().toggleStrike().run()}
      >
        <Strikethrough className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarSeparator />

      <Dropdown
        align="left"
        trigger={
          <span className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-sm text-text-secondary transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary">
            <Pilcrow className="h-4 w-4" aria-hidden="true" />
            {headingLabel}
          </span>
        }
        items={HEADING_LABELS.map((item) => ({
          key: item.key,
          label: item.label,
          icon:
            item.level === null ? (
              <Pilcrow className="h-4 w-4" aria-hidden="true" />
            ) : item.level === H1 ? (
              <Heading1 className="h-4 w-4" aria-hidden="true" />
            ) : item.level === H2 ? (
              <Heading2 className="h-4 w-4" aria-hidden="true" />
            ) : item.level === H3 ? (
              <Heading3 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Heading4 className="h-4 w-4" aria-hidden="true" />
            ),
          onSelect: () => setHeading(item.level),
        }))}
      />

      <ToolbarButton
        label="Danh sách dấu đầu dòng"
        active={active.bulletList}
        disabled={disabled}
        onClick={() => editor?.chain().focus().toggleBulletList().run()}
      >
        <List className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Danh sách đánh số"
        active={active.orderedList}
        disabled={disabled}
        onClick={() => editor?.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarSeparator />

      <ToolbarButton
        label="Trích dẫn"
        active={active.blockquote}
        disabled={disabled}
        onClick={() => editor?.chain().focus().toggleBlockquote().run()}
      >
        <Quote className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Khối mã"
        active={active.codeBlock}
        disabled={disabled}
        onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
      >
        <Code2 className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Đường kẻ ngang"
        disabled={disabled}
        onClick={() => editor?.chain().focus().setHorizontalRule().run()}
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarSeparator />

      <ToolbarButton label="Chèn liên kết" active={active.link} disabled={disabled} onClick={onEditLink}>
        <Link2 className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton label="Chèn hình ảnh" disabled={disabled} onClick={onInsertImage}>
        <ImagePlus className="h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      <Dropdown
        align="left"
        trigger={
          <span className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-sm text-text-secondary transition-colors duration-150 hover:bg-surface-secondary hover:text-text-primary">
            <Table2 className="h-4 w-4" aria-hidden="true" />
            Bảng
          </span>
        }
        items={tableItems}
      />
    </div>
  );
}

interface ToolbarButtonProps {
  label: string;
  onClick: () => void;
  children: ReactNode;
  active?: boolean;
  disabled?: boolean;
}

function ToolbarButton({ label, onClick, children, active = false, disabled = false }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-md text-text-secondary transition-colors duration-150",
        "hover:bg-surface hover:text-text-primary",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500",
        "disabled:cursor-not-allowed disabled:opacity-40",
        active && "bg-primary-50 text-primary-700",
      )}
    >
      {children}
    </button>
  );
}

function ToolbarSeparator() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />;
}
