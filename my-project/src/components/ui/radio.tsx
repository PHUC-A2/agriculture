"use client";

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: ReactNode;
}

/** Nút chọn đơn lẻ. */
export const Radio = forwardRef<HTMLInputElement, RadioProps>(function Radio(
  { label, className, id, ...props },
  ref,
) {
  const generatedId = useId();
  const radioId = id ?? generatedId;

  return (
    <span className="inline-flex items-start gap-2">
      <input
        ref={ref}
        id={radioId}
        type="radio"
        className={cn(
          "mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded-full border-border text-primary-600 accent-primary-600",
          "focus:ring-2 focus:ring-primary-500 focus:ring-offset-0",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      />
      {label && (
        <label htmlFor={radioId} className="cursor-pointer select-none text-sm text-text-primary">
          {label}
        </label>
      )}
    </span>
  );
});

export interface RadioGroupOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps {
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: RadioGroupOption[];
  className?: string;
}

/** Nhóm nút chọn một giá trị. */
export function RadioGroup({ name, value, onChange, options, className }: RadioGroupProps) {
  return (
    <div role="radiogroup" className={cn("flex flex-col gap-3", className)}>
      {options.map((option) => {
        const optionId = `${name}-${option.value}`;
        return (
          <div
            key={option.value}
            className={cn(
              "flex items-start gap-2",
              option.disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
            )}
          >
            <input
              id={optionId}
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
              className={cn(
                "mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded-full border-border text-primary-600 accent-primary-600",
                "focus:ring-2 focus:ring-primary-500 focus:ring-offset-0",
                "disabled:cursor-not-allowed",
              )}
            />
            <label
              htmlFor={optionId}
              className={cn("flex flex-col", option.disabled ? "cursor-not-allowed" : "cursor-pointer")}
            >
              <span className="text-sm text-text-primary">{option.label}</span>
              {option.description && (
                <span className="text-sm text-text-tertiary">{option.description}</span>
              )}
            </label>
          </div>
        );
      })}
    </div>
  );
}
