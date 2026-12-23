"use client";

import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Edit,
  Info,
  MoreVertical,
  Package,
  Palette,
  Plus,
  RotateCcw,
  Search,
  ShoppingCart,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Drawer,
  Dropdown,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Radio,
  RadioGroup,
  SearchInput,
  Select,
  Skeleton,
  SkeletonText,
  Spinner,
  StatusBadge,
  Tab,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
  TabList,
  TabPanel,
  Tabs,
  Textarea,
  Tooltip,
  useToast,
} from "@/components/ui";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-text-primary">
        <Sparkles className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
        {title}
      </h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

const SAMPLE_PRODUCTS = [
  { id: "1", name: "Gạo ST25 Hậu Giang", price: "185.000 ₫", status: "ACTIVE" as const },
  { id: "2", name: "Xoài cát Hòa Lộc", price: "92.000 ₫", status: "ACTIVE" as const },
  { id: "3", name: "Thanh long ruột đỏ", price: "45.000 ₫", status: "INACTIVE" as const },
];

export function UiKitDemo() {
  const { toast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [page, setPage] = useState(3);
  const [search, setSearch] = useState("");
  const [shipping, setShipping] = useState("standard");
  const [agree, setAgree] = useState(true);
  const [selected, setSelected] = useState("delivery");

  return (
    <div className="mx-auto max-w-page px-4 py-8">
      <header className="mb-8 space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-text-primary">
          <Palette className="h-6 w-6 shrink-0 text-primary-600" aria-hidden="true" />
          Bộ giao diện
        </h1>
        <p className="text-sm text-text-tertiary">
          Thư viện thành phần dùng chung của website nông sản địa phương.
        </p>
      </header>

      <div className="space-y-10">
        {/* Nút */}
        <Section title="Nút">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Nút chính</Button>
            <Button variant="secondary">Nút phụ</Button>
            <Button variant="outline">Nút viền</Button>
            <Button variant="ghost">Nút trong suốt</Button>
            <Button variant="danger">Nút nguy hiểm</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="xs">Cỡ xs</Button>
            <Button size="sm">Cỡ sm</Button>
            <Button size="md">Cỡ md</Button>
            <Button size="lg">Cỡ lg</Button>
            <Button size="xl">Cỡ xl</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>Thêm sản phẩm</Button>
            <Button variant="outline" rightIcon={<ShoppingCart className="h-4 w-4" aria-hidden="true" />}>
              Thêm vào giỏ
            </Button>
            <Button isLoading>Đang xử lý</Button>
            <Button disabled>Vô hiệu hóa</Button>
            <Button variant="danger" leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}>
              Xóa
            </Button>
          </div>
          <Button fullWidth className="max-w-sm">
            Nút mở rộng toàn chiều ngang
          </Button>
        </Section>

        {/* Biểu mẫu */}
        <Section title="Biểu mẫu">
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="Tên sản phẩm" placeholder="Nhập tên sản phẩm" />
            <Input label="Số điện thoại" hint="Bao gồm mã vùng, ví dụ: 0901234567" />
            <Input
              label="Email"
              placeholder="email@example.com"
              error="Email không hợp lệ"
            />
            <Input
              label="Tìm theo mã"
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              placeholder="Mã sản phẩm"
            />
            <Input label="Ô bị khóa" defaultValue="Không thể chỉnh sửa" disabled />
            <Select
              label="Phương thức vận chuyển"
              value={shipping}
              onChange={(event) => setShipping(event.target.value)}
              options={[
                { value: "standard", label: "Giao hàng tiêu chuẩn" },
                { value: "express", label: "Giao hàng hỏa tốc" },
                { value: "pickup", label: "Nhận tại cửa hàng" },
              ]}
            />
            <Select label="Danh mục (dùng children)" defaultValue="">
              <option value="" disabled>
                Chọn danh mục
              </option>
              <option value="fruit">Trái cây</option>
              <option value="rice">Gạo &amp; Ngũ cốc</option>
            </Select>
            <SearchInput
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onClear={() => setSearch("")}
            />
          </div>

          <Textarea label="Mô tả sản phẩm" placeholder=" Nhập mô tả chi tiết" />
          <Textarea
            label="Ghi chú đơn hàng"
            error="Vui lòng nhập ghi chú"
            placeholder="Ghi chú cho người bán"
          />

          <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-10">
            <div className="space-y-3">
              <Checkbox
                label="Tôi đồng ý với điều khoản dịch vụ"
                checked={agree}
                onChange={(event) => setAgree(event.target.checked)}
              />
              <Checkbox label="Nhận bản tin khuyến mãi" hint="Có thể hủy đăng ký bất cứ lúc nào" />
              <Checkbox label="Không thể thay đổi" disabled />
              <Checkbox label="Bắt buộc chọn" error="Bạn cần đồng ý để tiếp tục" />
            </div>

            <div className="space-y-3">
              <p className="text-sm font-medium text-text-secondary">Phương thức nhận hàng</p>
              <RadioGroup
                name="fulfillment"
                value={selected}
                onChange={setSelected}
                options={[
                  { value: "delivery", label: "Giao tận nơi", description: "Nhận hàng tại địa chỉ" },
                  { value: "pickup", label: "Nhận tại cửa hàng", description: "Đến lấy trực tiếp" },
                  { value: "locker", label: "Tủ khóa thông minh", disabled: true },
                ]}
              />
              <div className="pt-1">
                <Radio name="single" label="Lựa chọn đơn lẻ" defaultChecked />
              </div>
            </div>
          </div>
        </Section>

        {/* Phản hồi */}
        <Section title="Phản hồi">
          <div className="flex flex-wrap items-center gap-4">
            <Spinner size="sm" />
            <Spinner size="md" />
            <Spinner size="lg" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Thành công</Badge>
            <Badge variant="warning">Cảnh báo</Badge>
            <Badge variant="error">Lỗi</Badge>
            <Badge variant="info">Thông tin</Badge>
            <Badge variant="neutral">Trung tính</Badge>
            <Badge variant="primary">Nổi bật</Badge>
            <Badge variant="success" dot>
              Còn hàng
            </Badge>
            <Badge
              variant="info"
              icon={<Info className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Mới
            </Badge>
            <Badge size="sm" variant="warning">
              Cỡ nhỏ
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge kind="order" code="PENDING_CONFIRMATION" />
            <StatusBadge kind="order" code="SHIPPING" />
            <StatusBadge kind="order" code="DELIVERED" />
            <StatusBadge kind="order" code="CANCELLED" />
            <StatusBadge kind="payment" code="PAID" />
            <StatusBadge kind="payment" code="REFUNDED" />
            <StatusBadge kind="product" code="ACTIVE" />
            <StatusBadge kind="user" code="LOCKED" />
            <StatusBadge kind="order" code="UNKNOWN_CODE" />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              onClick={() =>
                toast({
                  title: "Đã lưu sản phẩm",
                  description: "Thay đổi đã được cập nhật thành công.",
                  variant: "success",
                })
              }
            >
              Thử thông báo thành công
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                toast({ title: "Lỗi lưu dữ liệu", description: "Vui lòng thử lại.", variant: "error" })
              }
            >
              Thử thông báo lỗi
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                toast({ title: "Cảnh báo tồn kho", description: "Sản phẩm sắp hết hàng.", variant: "warning" })
              }
            >
              Thử cảnh báo
            </Button>
            <Button
              variant="outline"
              onClick={() => toast({ title: "Thông tin hệ thống", variant: "info" })}
            >
              Thử thông tin
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <Skeleton variant="text" />
              <Skeleton variant="text" className="w-3/5" />
              <SkeletonText lines={3} />
            </div>
            <div className="flex items-center gap-4">
              <Skeleton variant="circular" />
              <Skeleton variant="rounded" className="h-20 flex-1" />
            </div>
          </div>

          <Card padding="none">
            <EmptyState
              title="Chưa có sản phẩm nào"
              description="Thêm sản phẩm đầu tiên để bắt đầu bán hàng."
              action={
                <Button leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>Thêm sản phẩm</Button>
              }
            />
          </Card>
        </Section>

        {/* Điều hướng */}
        <Section title="Điều hướng">
          <Breadcrumb
            items={[
              { label: "Trang chủ", href: "/" },
              { label: "Sản phẩm", href: "/products" },
              { label: "Gạo ST25 Hậu Giang" },
            ]}
          />

          <Tabs defaultValue="overview">
            <TabList>
              <Tab value="overview" icon={<Info className="h-4 w-4" aria-hidden="true" />}>
                Tổng quan
              </Tab>
              <Tab value="specs" icon={<Package className="h-4 w-4" aria-hidden="true" />}>
                Thông số
              </Tab>
              <Tab value="reviews">Đánh giá</Tab>
              <Tab value="disabled" disabled>
                Không khả dụng
              </Tab>
            </TabList>
            <TabPanel value="overview">
              <p className="text-sm text-text-secondary">Nội dung tổng quan của sản phẩm.</p>
            </TabPanel>
            <TabPanel value="specs">
              <p className="text-sm text-text-secondary">Bảng thông số kỹ thuật chi tiết.</p>
            </TabPanel>
            <TabPanel value="reviews">
              <p className="text-sm text-text-secondary">Danh sách đánh giá từ khách hàng.</p>
            </TabPanel>
          </Tabs>

          <Pagination page={page} totalPages={12} onPageChange={setPage} />

          <div className="flex flex-wrap items-center gap-6">
            <Dropdown
              trigger={
                <Button variant="outline" rightIcon={<MoreVertical className="h-4 w-4" aria-hidden="true" />}>
                  Thao tác
                </Button>
              }
              items={[
                {
                  key: "edit",
                  label: "Chỉnh sửa",
                  icon: <Edit className="h-4 w-4" aria-hidden="true" />,
                  onSelect: () => toast({ title: "Đã chọn chỉnh sửa", variant: "info" }),
                },
                {
                  key: "duplicate",
                  label: "Nhân bản",
                  onSelect: () => toast({ title: "Đã chọn nhân bản", variant: "info" }),
                },
                { type: "separator", key: "sep-1" },
                {
                  key: "delete",
                  label: "Xóa",
                  danger: true,
                  icon: <Trash2 className="h-4 w-4" aria-hidden="true" />,
                  onSelect: () => toast({ title: "Đã chọn xóa", variant: "error" }),
                },
                { key: "locked", label: "Không khả dụng", disabled: true },
              ]}
            />

            <Tooltip content="Thêm vào giỏ hàng">
              <Button variant="ghost" aria-label="Thêm vào giỏ hàng">
                <ShoppingCart className="h-5 w-5" aria-hidden="true" />
              </Button>
            </Tooltip>

            <Tooltip content="Cảnh báo" side="bottom">
              <span className="inline-flex items-center gap-1 text-sm text-warning">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                Di chuột để xem chú thích
              </span>
            </Tooltip>
          </div>
        </Section>

        {/* Lớp phủ */}
        <Section title="Lớp phủ">
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => setModalOpen(true)}>Mở hộp thoại</Button>
            <Button variant="outline" onClick={() => setDrawerOpen(true)}>
              Mở ngăn kéo
            </Button>
          </div>

          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title="Xác nhận xóa sản phẩm"
            description="Hành động này không thể hoàn tác."
            footer={
              <>
                <Button
                  variant="ghost"
                  onClick={() => setModalOpen(false)}
                  leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
                >
                  Hủy
                </Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    setModalOpen(false);
                    toast({ title: "Đã xóa sản phẩm", variant: "success" });
                  }}
                  leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
                >
                  Xóa sản phẩm
                </Button>
              </>
            }
          >
            <p>Bạn có chắc chắn muốn xóa sản phẩm &quot;Gạo ST25 Hậu Giang&quot; khỏi danh mục?</p>
          </Modal>

          <Drawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            title="Bộ lọc sản phẩm"
            footer={
              <>
                <Button
                  variant="ghost"
                  onClick={() => setDrawerOpen(false)}
                  leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
                >
                  Đặt lại
                </Button>
                <Button
                  onClick={() => setDrawerOpen(false)}
                  leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
                >
                  Áp dụng
                </Button>
              </>
            }
          >
            <div className="space-y-4">
              <Select
                label="Danh mục"
                options={[
                  { value: "all", label: "Tất cả" },
                  { value: "fruit", label: "Trái cây" },
                ]}
                defaultValue="all"
              />
              <Checkbox label="Chỉ hiển thị còn hàng" />
            </div>
          </Drawer>
        </Section>

        {/* Dữ liệu */}
        <Section title="Dữ liệu">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle>Thẻ tiêu chuẩn</CardTitle>
                <CardDescription>Mô tả ngắn gọn về thẻ.</CardDescription>
              </CardHeader>
              <CardContent>Nội dung chính của thẻ nội dung.</CardContent>
              <CardFooter>
                <Button size="sm" leftIcon={<Info className="h-4 w-4" aria-hidden="true" />}>
                  Chi tiết
                </Button>
              </CardFooter>
            </Card>

            <Card variant="interactive">
              <CardTitle>Thẻ tương tác</CardTitle>
              <CardContent>Rê chuột để thấy hiệu ứng nổi lên.</CardContent>
            </Card>

            <Card variant="highlighted">
              <CardTitle>Thẻ nhấn mạnh</CardTitle>
              <CardContent>Có viền trái màu thương hiệu.</CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <Card variant="statistic">
              <p className="text-sm text-text-tertiary">Tổng đơn hàng</p>
              <p className="mt-1 text-2xl font-semibold text-text-primary">1.284</p>
            </Card>
            <Card variant="statistic">
              <p className="text-sm text-text-tertiary">Doanh thu</p>
              <p className="mt-1 text-2xl font-semibold text-primary-700">482.500.000 ₫</p>
            </Card>
            <Card variant="statistic">
              <p className="text-sm text-text-tertiary">Sản phẩm</p>
              <p className="mt-1 text-2xl font-semibold text-text-primary">96</p>
            </Card>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Avatar name="Nguyễn Văn An" size="sm" />
            <Avatar name="Trần Thị Bích" size="md" status="online" />
            <Avatar name="Lê Hoàng" size="lg" status="offline" />
            <Avatar name="Phạm Minh Khoa" size="xl" />
            <Avatar src="https://i.pravatar.cc/80?img=12" name="Ảnh minh họa" size="md" />
          </div>

          <Card padding="none">
            <Table>
              <TableCaption>Danh sách sản phẩm mẫu</TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã</TableHead>
                  <TableHead>Tên sản phẩm</TableHead>
                  <TableHead>Giá</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {SAMPLE_PRODUCTS.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium text-text-primary">#{product.id}</TableCell>
                    <TableCell>{product.name}</TableCell>
                    <TableCell>{product.price}</TableCell>
                    <TableCell>
                      <StatusBadge kind="product" code={product.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <Card padding="none">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã</TableHead>
                  <TableHead>Tên sản phẩm</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableEmpty colSpan={3}>
                  <div className="flex flex-col items-center gap-2">
                    <CheckCircle2 className="h-6 w-6 text-text-tertiary" aria-hidden="true" />
                    <span>Chưa có dữ liệu để hiển thị</span>
                  </div>
                </TableEmpty>
              </TableBody>
            </Table>
          </Card>
        </Section>
      </div>
    </div>
  );
}
