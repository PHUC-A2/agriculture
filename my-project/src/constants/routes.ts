/**
 * Tập trung toàn bộ route giao diện (KHÔNG có prefix /api/ trong route giao diện).
 * Public/Auth/USER không có prefix; ADMIN bắt buộc prefix /admin/.
 */
export const ROUTES = {
  public: {
    home: "/",
    products: "/products",
    productDetail: (slug: string) => `/products/${slug}`,
    category: (slug: string) => `/categories/${slug}`,
    about: "/about",
    contact: "/contact",
    cart: "/cart",
    uiKit: "/ui-kit",
  },
  auth: {
    login: "/login",
    register: "/register",
    verifyEmail: "/verify-email",
    forgotPassword: "/forgot-password",
    resetPassword: "/reset-password",
  },
  user: {
    account: "/account",
    profile: "/account/profile",
    addresses: "/account/addresses",
    orders: "/account/orders",
    orderDetail: (id: string) => `/account/orders/${id}`,
    settings: "/account/settings",
    checkout: "/checkout",
  },
  admin: {
    dashboard: "/admin/dashboard",
    categories: "/admin/categories",
    products: "/admin/products",
    orders: "/admin/orders",
    payments: "/admin/payments",
    users: "/admin/users",
    settings: "/admin/settings",
  },
} as const;

/**
 * Endpoint API (mọi API đều có prefix /api/).
 */
export const API_ROUTES = {
  health: "/api/health",
  auth: {
    register: "/api/auth/register",
    login: "/api/auth/login",
    logout: "/api/auth/logout",
    refresh: "/api/auth/refresh",
    verifyEmail: "/api/auth/verify-email",
    resendVerification: "/api/auth/resend-verification",
    forgotPassword: "/api/auth/forgot-password",
    resetPassword: "/api/auth/reset-password",
    me: "/api/auth/me",
  },
  public: {
    home: "/api/public/home",
    categories: "/api/public/categories",
    categoryDetail: (slug: string) => `/api/public/categories/${slug}`,
    products: "/api/public/products",
    productDetail: (slug: string) => `/api/public/products/${slug}`,
    settings: "/api/public/settings",
  },
  cart: "/api/cart",
  cartItems: "/api/cart/items",
  cartItem: (id: string) => `/api/cart/items/${id}`,
  cartMerge: "/api/cart/merge",
  account: "/api/account",
  accountProfile: "/api/account/profile",
  accountSessions: "/api/account/sessions",
  accountAddresses: "/api/account/addresses",
  accountAddress: (id: string) => `/api/account/addresses/${id}`,
  accountPassword: "/api/account/password",
  orders: "/api/orders",
  orderDetail: (id: string) => `/api/orders/${id}`,
  orderCancel: (id: string) => `/api/orders/${id}/cancel`,
  orderPayment: (id: string) => `/api/orders/${id}/payment`,
  admin: {
    dashboard: "/api/admin/dashboard",
    categories: "/api/admin/categories",
    category: (id: string) => `/api/admin/categories/${id}`,
    products: "/api/admin/products",
    product: (id: string) => `/api/admin/products/${id}`,
    productImages: (id: string) => `/api/admin/products/${id}/images`,
    productImage: (id: string, imageId: string) => `/api/admin/products/${id}/images/${imageId}`,
    productInventory: (id: string) => `/api/admin/products/${id}/inventory`,
    orders: "/api/admin/orders",
    payments: "/api/admin/payments",
    users: "/api/admin/users",
    settings: "/api/admin/settings",
  },
} as const;
