import type { Transition, Variants } from "framer-motion";

/**
 * Token thời lượng animation dùng chung (theo q-ui.md — mục XII & T01.5).
 * Micro 120ms, Hover 150–200ms, Dropdown 180ms, Modal 200ms, Drawer 200–250ms,
 * Page Transition 200–300ms; tất cả dùng ease-out.
 */
export const MOTION_DURATION = {
  micro: 0.12,
  hover: 0.18,
  dropdown: 0.18,
  modal: 0.2,
  drawer: 0.25,
  page: 0.25,
} as const;

export const MOTION_EASE = "easeOut" as const;

/** Transition chuẩn dùng ease-out và thời lượng token. */
export function motionTransition(duration: number = MOTION_DURATION.hover): Transition {
  return { duration, ease: MOTION_EASE };
}

/** Hiệu ứng mờ dần khi tải nội dung/trang. */
export const fadeInVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: motionTransition(MOTION_DURATION.page) },
};

/** Hiệu ứng trượt nhẹ lên kèm mờ dần (danh sách, khối nội dung). */
export const fadeInUpVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: motionTransition(MOTION_DURATION.page) },
};

/** Page transition: mờ + trượt nhẹ, dùng cho chuyển trang. */
export const pageTransitionVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: motionTransition(MOTION_DURATION.page) },
  exit: { opacity: 0, y: -8, transition: motionTransition(MOTION_DURATION.hover) },
};

/** Menu dropdown xổ xuống. */
export const dropdownVariants: Variants = {
  hidden: { opacity: 0, y: -4 },
  visible: { opacity: 1, y: 0, transition: motionTransition(MOTION_DURATION.dropdown) },
  exit: { opacity: 0, y: -4, transition: motionTransition(MOTION_DURATION.hover) },
};

/** Modal: mờ dần + thu nhỏ nhẹ. */
export const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  visible: { opacity: 1, scale: 1, transition: motionTransition(MOTION_DURATION.modal) },
  exit: { opacity: 0, scale: 0.96, transition: motionTransition(MOTION_DURATION.hover) },
};

/** Lớp phủ mờ dùng cho modal/drawer. */
export const overlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: motionTransition(MOTION_DURATION.modal) },
  exit: { opacity: 0, transition: motionTransition(MOTION_DURATION.hover) },
};

/** Drawer trượt từ cạnh trái/phải màn hình. */
export const drawerVariants: Variants = {
  hiddenRight: { x: "100%" },
  hiddenLeft: { x: "-100%" },
  visible: { x: 0, transition: motionTransition(MOTION_DURATION.drawer) },
  exitRight: { x: "100%", transition: motionTransition(MOTION_DURATION.drawer) },
  exitLeft: { x: "-100%", transition: motionTransition(MOTION_DURATION.drawer) },
};

/** Vùng chứa giao diện con xuất hiện lần lượt (stagger). */
export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: MOTION_DURATION.micro, delayChildren: MOTION_DURATION.micro },
  },
};

/** Trạng thái hover dùng chung cho card interactive / nút. */
export const hoverLiftAnimation = {
  whileHover: { y: -2, transition: motionTransition(MOTION_DURATION.hover) },
  whileTap: { scale: 0.98, transition: motionTransition(MOTION_DURATION.micro) },
} as const;
