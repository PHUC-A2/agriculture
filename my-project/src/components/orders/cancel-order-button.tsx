"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, XCircle } from "lucide-react";
import { API_ROUTES } from "@/constants/routes";
import { apiRequest, getErrorMessage } from "@/lib/api-client";
import { Button, Modal, useToast } from "@/components/ui";

export interface CancelOrderButtonProps {
  orderId: string;
}

/** Nút hủy đơn hàng có xác nhận (T06.3 — UC15). Chỉ hiển thị khi đơn ở trạng thái cho phép hủy. */
export function CancelOrderButton({ orderId }: CancelOrderButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleCancel = async () => {
    setSubmitting(true);
    try {
      await apiRequest(API_ROUTES.orderCancel(orderId), { method: "POST" });
      toast({
        variant: "success",
        title: "Đã hủy đơn hàng",
        description: "Đơn hàng của bạn đã được hủy và tồn kho đã được hoàn lại.",
      });
      setOpen(false);
      router.refresh();
    } catch (error) {
      toast({
        variant: "error",
        title: "Không thể hủy đơn hàng",
        description: getErrorMessage(error),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button
        variant="danger"
        leftIcon={<XCircle className="h-4 w-4" aria-hidden="true" />}
        onClick={() => setOpen(true)}
      >
        Hủy đơn hàng
      </Button>
      <Modal
        open={open}
        onClose={() => (submitting ? undefined : setOpen(false))}
        title="Hủy đơn hàng"
        description="Bạn có chắc chắn muốn hủy đơn hàng này không? Tồn kho sẽ được hoàn lại."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setOpen(false)}
              disabled={submitting}
              leftIcon={<X className="h-4 w-4" aria-hidden="true" />}
            >
              Không, giữ đơn
            </Button>
            <Button
              variant="danger"
              isLoading={submitting}
              onClick={() => void handleCancel()}
              leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
            >
              Xác nhận hủy
            </Button>
          </>
        }
      />
    </>
  );
}
