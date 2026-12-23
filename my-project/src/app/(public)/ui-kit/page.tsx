import type { Metadata } from "next";
import { UiKitDemo } from "./ui-kit-demo";

export const metadata: Metadata = {
  title: "Bộ giao diện",
};

export default function UiKitPage() {
  return <UiKitDemo />;
}
