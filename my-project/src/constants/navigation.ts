import {
  ClipboardList,
  CreditCard,
  FolderTree,
  LayoutDashboard,
  MapPin,
  Package,
  Settings,
  ShoppingBag,
  Sparkles,
  UserCircle,
  Users,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import { ROUTES } from "@/constants/routes";

export interface NavItem {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
}

/** Navigation chính của Public Header (nav ở giữa). */
export const PUBLIC_NAV: NavItem[] = [
  { key: "home", label: "Trang chủ", href: ROUTES.public.home, icon: Wheat },
  { key: "products", label: "Sản phẩm", href: ROUTES.public.products, icon: ShoppingBag },
  { key: "about", label: "Giới thiệu", href: ROUTES.public.about, icon: Sparkles },
  { key: "contact", label: "Liên hệ", href: ROUTES.public.contact, icon: MapPin },
];

/** Sidebar khu vực tài khoản USER. */
export const USER_NAV: NavItem[] = [
  { key: "account", label: "Tổng quan", href: ROUTES.user.account, icon: LayoutDashboard },
  { key: "profile", label: "Hồ sơ cá nhân", href: ROUTES.user.profile, icon: UserCircle },
  { key: "orders", label: "Đơn hàng của tôi", href: ROUTES.user.orders, icon: ClipboardList },
  { key: "addresses", label: "Sổ địa chỉ", href: ROUTES.user.addresses, icon: MapPin },
  { key: "settings", label: "Cài đặt tài khoản", href: ROUTES.user.settings, icon: Settings },
];

/** Sidebar khu vực quản trị ADMIN. */
export const ADMIN_NAV: NavItem[] = [
  { key: "dashboard", label: "Tổng quan", href: ROUTES.admin.dashboard, icon: LayoutDashboard },
  { key: "categories", label: "Danh mục", href: ROUTES.admin.categories, icon: FolderTree },
  { key: "products", label: "Sản phẩm", href: ROUTES.admin.products, icon: Package },
  { key: "orders", label: "Đơn hàng", href: ROUTES.admin.orders, icon: ClipboardList },
  { key: "payments", label: "Thanh toán", href: ROUTES.admin.payments, icon: CreditCard },
  { key: "users", label: "Khách hàng", href: ROUTES.admin.users, icon: Users },
  { key: "about", label: "Trang Giới thiệu", href: ROUTES.admin.about, icon: Sparkles },
  { key: "settings", label: "Cài đặt", href: ROUTES.admin.settings, icon: Settings },
];
