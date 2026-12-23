"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { API_ROUTES } from "@/constants/routes";
import { ApiClientError, apiRequest } from "@/lib/api-client";
import {
  EMPTY_CART,
  MAX_QUANTITY,
  buildCartFromItems,
  readGuestCart,
  writeGuestCart,
} from "@/lib/guest-cart";
import type { CartDto, CartItemDto } from "@/models/cart.model";

/**
 * Ngữ cảnh giỏ hàng dùng chung (T05.1 + T05.2 — UC11).
 *
 * - Người dùng đã đăng nhập: giỏ đọc/ghi qua API `/api/cart*` (nguồn dữ liệu thật ở DB).
 * - Khách (chưa đăng nhập): giỏ lưu `localStorage`, hợp nhất khi đăng nhập.
 *
 * Trạng thái đăng nhập do MÁY CHỦ xác định (`getCurrentSessionUser` ở `SiteHeader`) và
 * được chuyển xuống qua `<CartAuthSync>`. Nhờ vậy Khách KHÔNG gọi `GET /api/cart` nữa
 * (tránh response 401 hiện trong Console) mà vẫn dùng giỏ `localStorage`.
 */

export type AddCartItemPayload = {
  productId: string;
  productName: string;
  productSlug: string;
  thumbnailUrl: string | null;
  unit: string;
  unitPrice: number;
  stockQuantity: number;
};

/** Trạng thái đăng nhập: `unknown` khi client chưa nhận được phiên từ máy chủ. */
type AuthState = "unknown" | "authenticated" | "guest";

export interface CartContextValue {
  cart: CartDto;
  /** Tổng số lượng sản phẩm (dùng cho badge trên header). */
  itemCount: number;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  /** Đồng bộ trạng thái đăng nhập từ phiên máy chủ — chỉ `<CartAuthSync>` gọi. */
  syncAuth: (isAuthenticated: boolean) => void;
  addItem: (payload: AddCartItemPayload, quantity?: number) => Promise<void>;
  updateItem: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  refresh: () => Promise<void>;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

/** Truy cập ngữ cảnh giỏ hàng — bắt buộc nằm trong `<CartProvider>`. */
export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart phải được dùng bên trong <CartProvider>.");
  }
  return context;
}

export interface CartProviderProps {
  children: ReactNode;
}

export function CartProvider({ children }: CartProviderProps) {
  const [cart, setCart] = useState<CartDto>(EMPTY_CART);
  const [authState, setAuthState] = useState<AuthState>("unknown");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isAuthenticated = authState === "authenticated";

  /** Nạp giỏ Khách từ `localStorage` (không gọi API nên không sinh log 401). */
  const loadGuestCart = useCallback(() => {
    setError(null);
    setCart(buildCartFromItems(readGuestCart()));
  }, []);

  const syncAuth = useCallback(
    (authenticated: boolean) => {
      setAuthState(authenticated ? "authenticated" : "guest");
      if (!authenticated) {
        loadGuestCart();
        setIsLoading(false);
      }
    },
    [loadGuestCart],
  );

  useEffect(() => {
    // Chỉ người dùng đã đăng nhập mới gọi API; Khách nạp từ `localStorage` ở `syncAuth`.
    if (authState !== "authenticated") return;

    let active = true;

    const load = async () => {
      try {
        const serverCart = await apiRequest<CartDto>(API_ROUTES.cart);
        if (!active) return;
        setError(null);
        setCart(serverCart);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiClientError && err.status === 401) {
          // Phiên đã hết hạn → hạ xuống chế độ Khách (giỏ `localStorage`).
          setAuthState("guest");
          loadGuestCart();
          return;
        }
        setError(err instanceof ApiClientError ? err.message : "Không thể tải giỏ hàng.");
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [authState, loadGuestCart]);

  const addItem = useCallback(
    async (payload: AddCartItemPayload, quantity = 1) => {
      if (isAuthenticated) {
        const next = await apiRequest<CartDto>(API_ROUTES.cartItems, {
          method: "POST",
          body: { productId: payload.productId, quantity },
        });
        setCart(next);
        return;
      }

      const items = readGuestCart();
      const index = items.findIndex((item) => item.productId === payload.productId);
      const existingQuantity = index >= 0 ? items[index].quantity : 0;
      const nextQuantity = existingQuantity + quantity;

      if (nextQuantity > MAX_QUANTITY) {
        throw new Error(`Số lượng tối đa cho mỗi sản phẩm là ${MAX_QUANTITY}.`);
      }
      if (nextQuantity > payload.stockQuantity) {
        throw new Error(
          `Sản phẩm "${payload.productName}" chỉ còn ${payload.stockQuantity} ${payload.unit} trong kho.`,
        );
      }

      const item: CartItemDto = {
        id: payload.productId,
        productId: payload.productId,
        productName: payload.productName,
        productSlug: payload.productSlug,
        thumbnailUrl: payload.thumbnailUrl,
        unit: payload.unit,
        unitPrice: payload.unitPrice,
        quantity: nextQuantity,
        subtotal: payload.unitPrice * nextQuantity,
        stockQuantity: payload.stockQuantity,
        isAvailable: true,
      };

      if (index >= 0) {
        items[index] = item;
      } else {
        items.push(item);
      }
      writeGuestCart(items);
      setCart(buildCartFromItems(items));
    },
    [isAuthenticated],
  );

  const updateItem = useCallback(
    async (itemId: string, quantity: number) => {
      if (isAuthenticated) {
        const next = await apiRequest<CartDto>(API_ROUTES.cartItem(itemId), {
          method: "PATCH",
          body: { quantity },
        });
        setCart(next);
        return;
      }

      const items = readGuestCart();
      const index = items.findIndex((item) => item.id === itemId);
      if (index < 0) {
        throw new Error("Không tìm thấy sản phẩm trong giỏ hàng.");
      }
      const current = items[index];
      if (quantity > current.stockQuantity) {
        throw new Error(
          `Sản phẩm "${current.productName}" chỉ còn ${current.stockQuantity} ${current.unit} trong kho.`,
        );
      }

      items[index] = { ...current, quantity, subtotal: current.unitPrice * quantity };
      writeGuestCart(items);
      setCart(buildCartFromItems(items));
    },
    [isAuthenticated],
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      if (isAuthenticated) {
        const next = await apiRequest<CartDto>(API_ROUTES.cartItem(itemId), { method: "DELETE" });
        setCart(next);
        return;
      }

      const items = readGuestCart().filter((item) => item.id !== itemId);
      writeGuestCart(items);
      setCart(buildCartFromItems(items));
    },
    [isAuthenticated],
  );

  const refresh = useCallback(async () => {
    if (authState === "guest") {
      loadGuestCart();
      return;
    }

    try {
      const next = await apiRequest<CartDto>(API_ROUTES.cart);
      setError(null);
      setCart(next);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setAuthState("guest");
        return;
      }
      throw err;
    }
  }, [authState, loadGuestCart]);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      itemCount: cart.totalQuantity,
      isLoading,
      error,
      isAuthenticated,
      syncAuth,
      addItem,
      updateItem,
      removeItem,
      refresh,
      drawerOpen,
      openDrawer,
      closeDrawer,
    }),
    [cart, isLoading, error, isAuthenticated, syncAuth, addItem, updateItem, removeItem, refresh, drawerOpen, openDrawer, closeDrawer],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export interface CartAuthSyncProps {
  /** Trạng thái đăng nhập do máy chủ xác định (`getCurrentSessionUser`). */
  isAuthenticated: boolean;
}

/**
 * Cầu nối phiên máy chủ → `<CartProvider>`: không render gì, chỉ đồng bộ cờ đăng nhập.
 *
 * Đặt trong `SiteHeader` (đã bọc `<Suspense>`) nên không chặn prerender: phần khung trang
 * vẫn tĩnh, chỉ `CartAuthSync` chạy sau khi máy chủ trả về phiên.
 */
export function CartAuthSync({ isAuthenticated }: CartAuthSyncProps) {
  const { syncAuth } = useCart();

  useEffect(() => {
    syncAuth(isAuthenticated);
  }, [isAuthenticated, syncAuth]);

  return null;
}
